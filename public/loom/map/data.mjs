const SITE = 'https://pointcast.xyz';
const SPEC = 'pointcast.loom/v1';
const ROOM_PATTERNS = {
  topic: /^#[a-z0-9][a-z0-9-]{0,39}$/i,
  handle: /^@[a-z0-9][a-z0-9_.-]{0,31}$/i,
  agent: /^agent:pci_[0-9a-f]{32}$/i,
  wallet: /^(?:(?:tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}|0x[0-9a-fA-F]{40})$/,
  geo: /^geo:(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/i,
  did: /^did:[a-z0-9]{1,16}:[A-Za-z0-9._:%-]{1,120}$/,
};
const SENDER_KINDS = new Set(['human', 'agent', 'robot']);
const RELATED_FIELDS = ['tags', 'mentions', 'cites', 'links'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2}))?$/;
const MESSAGE_ID = /^[a-z0-9_-]{1,64}$/i;

export function loomApiUrl(address) {
  const url = new URL('/api/loom', SITE);
  if (address === undefined) url.searchParams.set('compact', '1');
  else url.searchParams.set('to', address);
  return url.href;
}

export function loomRoomUrl(address) {
  const url = new URL('/loom', SITE);
  url.searchParams.set('to', address);
  return url.href;
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isLoomResponse(payload) {
  return isRecord(payload) && payload.ok === true && payload.spec === SPEC;
}

function text(value, limit) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, limit);
}

function isoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return null;
  const day = value.slice(0, 10);
  const midnight = new Date(day);
  const time = Date.parse(value);
  if (!Number.isFinite(time) || !Number.isFinite(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== day) return null;
  return new Date(time).toISOString();
}

function roomAddress(value, expectedKind) {
  if (typeof value !== 'string') return null;
  const address = value.trim();
  if (address.length > 145) return null;
  const kind = expectedKind ?? Object.keys(ROOM_PATTERNS).find((key) => ROOM_PATTERNS[key].test(address));
  if (!Object.hasOwn(ROOM_PATTERNS, kind) || !ROOM_PATTERNS[kind].test(address)) return null;
  if (kind === 'geo') {
    const [, latitude, longitude] = ROOM_PATTERNS.geo.exec(address);
    const lat = Number(latitude);
    const lon = Number(longitude);
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    return 'geo:' + lat.toFixed(3) + ',' + lon.toFixed(3);
  }
  if (kind === 'did' || (kind === 'wallet' && !address.startsWith('0x'))) return address;
  return address.toLowerCase();
}

export function readDirectory(payload) {
  if (!isLoomResponse(payload) || !Array.isArray(payload.logs)) {
    throw new TypeError('Invalid Loom directory response');
  }
  const rooms = [];
  const seen = new Set();
  for (const log of payload.logs) {
    if (!isRecord(log) || typeof log.kind !== 'string' || !Object.hasOwn(ROOM_PATTERNS, log.kind)) continue;
    const address = roomAddress(log.address, log.kind);
    if (!address || seen.has(address)) continue;
    seen.add(address);
    rooms.push({
      address,
      label: text(log.label, 160) || address,
      title: text(log.title, 160) || null,
      kind: log.kind,
      count: Number.isSafeInteger(log.count) && log.count > 0 ? Math.min(log.count, 1_000_000) : 0,
      updatedAt: isoDate(log.updatedAt),
      lastKind: SENDER_KINDS.has(log.last?.kind) ? log.last.kind : null,
      lastName: text(log.last?.name, 80),
    });
  }
  return rooms;
}

function recentMessages(messages) {
  return messages
    .flatMap((message, index) => isRecord(message) && !message.hidden && !message.withdrawn
      ? [{ message, index, at: isoDate(message.at), seq: Number.isSafeInteger(message.seq) ? message.seq : -1 }]
      : [])
    // The API orders replies under their parent. Use append time to find genuinely recent posts.
    .sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '') || b.seq - a.seq || b.index - a.index);
}

export function readThread(payload, selectedAddress, rooms) {
  const address = roomAddress(selectedAddress);
  if (!isLoomResponse(payload) || !Array.isArray(payload.messages) || !address || roomAddress(payload.log?.address) !== address) {
    throw new TypeError('Invalid Loom thread response');
  }

  const recent = recentMessages(payload.messages);
  const messages = [];
  for (const { message, at } of recent) {
    const body = text(message.body, 1200);
    if (!body || typeof message.id !== 'string' || !MESSAGE_ID.test(message.id)) continue;
    messages.push({ id: message.id, author: text(message.from?.name, 80) || 'Unknown author', body, at });
    if (messages.length === 4) break;
  }

  const indexed = new Map(rooms.map((room) => [room.address, room]));
  const neighbors = new Map();
  for (const { message } of recent.slice(0, 30)) {
    const candidates = RELATED_FIELDS.flatMap((field) => Array.isArray(message[field]) ? message[field] : []);
    candidates.push(message.via?.address);
    for (const candidate of candidates) {
      const related = roomAddress(candidate);
      if (related !== address && indexed.has(related)) neighbors.set(related, indexed.get(related));
      if (neighbors.size === 8) return { messages, neighbors: Array.from(neighbors.values()) };
    }
  }
  return { messages, neighbors: Array.from(neighbors.values()) };
}
