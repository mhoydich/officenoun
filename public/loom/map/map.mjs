import { loomApiUrl, loomRoomUrl, readDirectory, readThread } from './data.mjs';

const byId = (id) => document.getElementById(id);
const canvas = byId('constellation');
const context = canvas.getContext('2d');
const status = byId('feed-status');
const refresh = byId('refresh');
const search = byId('room-search');
const filter = byId('room-filter');
const roomList = byId('room-list');
const roomCount = byId('room-count');
const empty = byId('room-empty');
const details = byId('room-details');
const title = byId('room-title');
const messages = byId('messages');
const connections = byId('connections');
const threadStatus = byId('thread-status');
const connectionsStatus = byId('connections-status');
const currentLocation = new URL(location.href);
const requestedRoom = currentLocation.searchParams.get('room');

const initialView = { yaw: -0.55, pitch: 0.32, zoom: 1 };
const view = { ...initialView };
const palette = { human: '#ffd18b', agent: '#86bff6', other: '#9cabb5' };
const integer = new Intl.NumberFormat();
const time = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const dotType = (room) => room.lastKind === 'human' || room.lastKind === 'agent' ? room.lastKind : 'other';

let rooms = [];
let plotted = [];
let visible = new Set();
let roomButtons = new Map();
let selection = null;
let neighbors = [];
let hover = null;
let projected = [];
let threadController = null;
let feedState = 'loading';
let size = { width: 0, height: 0, ratio: 1 };
let frame = 0;

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function setStatus(state, text) {
  feedState = state;
  status.dataset.feed = state;
  status.lastElementChild.textContent = text;
}

async function fetchJson(url, controller) {
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('Loom returned ' + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function renderDirectory() {
  const query = search.value.trim().toLowerCase();
  const mode = filter.value;
  const matched = rooms.filter((room) => {
    const inFilter = mode === 'all' || (mode === 'human' ? room.lastKind === 'human' : room.kind === mode);
    return inFilter && (!query || [room.address, room.label, room.title, room.lastName].some((value) => value?.toLowerCase().includes(query)));
  });
  visible = new Set(matched.map((room) => room.address));
  roomButtons = new Map();
  roomCount.value = rooms.length ? integer.format(matched.length) + ' of ' + integer.format(rooms.length) : '';
  empty.hidden = matched.length > 0;
  empty.textContent = rooms.length ? 'No rooms match.' : feedState === 'error' ? 'The room directory is unavailable.' : 'Loading rooms…';
  const fragment = document.createDocumentFragment();

  for (const room of matched) {
    const item = element('li');
    const button = element('button', undefined, 'room-button');
    button.type = 'button';
    button.setAttribute('aria-current', String(room.address === selection?.address));
    const text = element('span');
    text.append(element('span', room.label, 'room-label'));
    if (room.title && room.title !== room.label) text.append(element('span', room.title, 'room-title'));
    const count = element('span', integer.format(room.count), 'post-count');
    count.setAttribute('aria-label', integer.format(room.count) + ' posts');
    button.append(element('span', undefined, 'dot ' + dotType(room)), text, count);
    button.addEventListener('click', () => selectRoom(room));
    item.append(button);
    fragment.append(item);
    roomButtons.set(room.address, button);
  }
  roomList.replaceChildren(fragment);
  requestDraw();
}

function showThread(room, thread) {
  neighbors = thread.neighbors;
  threadStatus.textContent = thread.messages.length ? '' : 'No public posts yet.';
  connectionsStatus.textContent = neighbors.length
    ? 'References from recent posts.'
    : 'No indexed room references in recent posts.';
  const posts = thread.messages.map((post) => {
    const item = element('li');
    const author = post.author || 'Unknown author';
    const link = element('a', author);
    const permalink = new URL(loomRoomUrl(room.address));
    if (post.id) permalink.hash = post.id;
    link.href = permalink.href;
    link.setAttribute('aria-label', 'Open Loom post by ' + author);
    item.append(link);
    if (post.at) {
      const stamp = element('time', time.format(new Date(post.at)));
      stamp.dateTime = post.at;
      item.append(stamp);
    }
    const preview = post.body.length > 360 ? post.body.slice(0, 359).trimEnd() + '…' : post.body;
    item.append(element('p', preview));
    return item;
  });
  messages.replaceChildren(...posts);
  connections.replaceChildren(...neighbors.map((neighbor) => {
    const li = element('li');
    const button = element('button', neighbor.label);
    button.type = 'button';
    button.addEventListener('click', () => {
      if (!visible.has(neighbor.address)) {
        search.value = '';
        filter.value = 'all';
        renderDirectory();
      }
      selectRoom(neighbor);
      title.focus({ preventScroll: true });
    });
    li.append(button);
    return li;
  }));
  requestDraw();
}

async function selectRoom(room, remember = true) {
  threadController?.abort();
  const controller = new AbortController();
  threadController = controller;
  roomButtons.get(selection?.address)?.setAttribute('aria-current', 'false');
  selection = room;
  neighbors = [];
  roomButtons.get(room.address)?.setAttribute('aria-current', 'true');
  details.hidden = false;
  title.tabIndex = -1;
  title.textContent = room.title || room.label;
  const count = integer.format(room.count) + (room.count === 1 ? ' post' : ' posts');
  const meta = [room.address, count, room.lastName && 'Latest by ' + room.lastName].filter(Boolean);
  byId('room-meta').textContent = meta.join(' · ');
  byId('open-room').href = loomRoomUrl(room.address);
  messages.replaceChildren();
  connections.replaceChildren();
  threadStatus.textContent = 'Loading recent posts…';
  connectionsStatus.textContent = 'Finding references in recent posts…';
  if (remember && currentLocation.protocol !== 'file:') {
    currentLocation.searchParams.set('room', room.address);
    history.replaceState(null, '', currentLocation);
  }
  requestDraw();

  try {
    const payload = await fetchJson(loomApiUrl(room.address), controller);
    if (threadController === controller) showThread(room, readThread(payload, room.address, rooms));
  } catch {
    if (threadController !== controller) return;
    threadStatus.textContent = 'Recent posts are unavailable. Open the room on the Loom to read the thread.';
    connectionsStatus.textContent = 'Room references are unavailable.';
  }
}

function hashAddress(address) {
  let hash = 2166136261;
  for (const char of address) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return hash >>> 0;
}

function mapPositions(entries) {
  const sorted = [...entries].sort((a, b) => hashAddress(a.address) - hashAddress(b.address));
  return sorted.map((room, index) => {
    const vertical = 1 - 2 * (index + 0.5) / sorted.length;
    const radius = Math.sqrt(1 - vertical ** 2);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const distance = 0.82 + (hashAddress(room.address) % 19) / 100;
    return {
      room,
      x: Math.cos(angle) * radius * distance,
      y: vertical * distance,
      z: Math.sin(angle) * radius * distance,
    };
  });
}

async function loadRooms() {
  refresh.disabled = true;
  const controller = new AbortController();
  setStatus('loading', rooms.length ? 'Refreshing rooms' : 'Connecting to the Loom');
  renderDirectory();
  try {
    rooms = readDirectory(await fetchJson(loomApiUrl(), controller));
    plotted = mapPositions(rooms);
    setStatus('ready', integer.format(rooms.length) + ' indexed rooms');
    const room = rooms.find((entry) => entry.address === (selection?.address || requestedRoom))
      || rooms.find((entry) => entry.address === '#officenoun')
      || rooms[0];
    renderDirectory();
    if (room) {
      void selectRoom(room, false);
    } else {
      threadController?.abort();
      threadController = null;
      selection = null;
      details.hidden = true;
      empty.textContent = 'There are no indexed rooms yet.';
    }
  } catch {
    setStatus('error', rooms.length ? 'Refresh failed · last loaded rooms' : 'Loom unavailable');
    renderDirectory();
  } finally {
    refresh.disabled = false;
  }
}

function project(point) {
  const cosYaw = Math.cos(view.yaw);
  const sinYaw = Math.sin(view.yaw);
  const cosPitch = Math.cos(view.pitch);
  const sinPitch = Math.sin(view.pitch);
  const x = point.x * cosYaw - point.z * sinYaw;
  const z = point.x * sinYaw + point.z * cosYaw;
  const y = point.y * cosPitch - z * sinPitch;
  const depth = point.y * sinPitch + z * cosPitch;
  const scale = 3.7 / (3.7 - depth);
  const radius = Math.min(size.width * 0.42, size.height * 0.34) * view.zoom;
  return {
    x: size.width / 2 + x * radius * scale,
    y: size.height / 2 - y * radius * scale,
    depth,
    scale,
  };
}

function drawGuide(axis) {
  context.beginPath();
  for (let step = 0; step <= 72; step += 1) {
    const angle = step * Math.PI / 36;
    const a = Math.cos(angle) * 1.06;
    const b = Math.sin(angle) * 1.06;
    const point = project(axis === 'xy' ? { x: a, y: b, z: 0 } : axis === 'xz'
      ? { x: a, y: 0, z: b }
      : { x: 0, y: a, z: b });
    if (step === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }
  context.stroke();
}

function drawLabel(node) {
  const { width, height } = size;
  if (node.x < 0 || node.y < 0 || node.x > width || node.y > height) return;
  context.font = '600 12px system-ui';
  const text = node.room.label.length > 34 ? node.room.label.slice(0, 33) + '…' : node.room.label;
  const w = context.measureText(text).width + 16;
  const x = Math.max(6, Math.min(width - w - 6, node.x + 12));
  const y = Math.max(40, Math.min(height - 52, node.y - 25));
  context.fillStyle = '#14212a';
  context.strokeStyle = '#517081';
  context.beginPath();
  context.roundRect(x, y, w, 24, 5);
  context.fill();
  context.stroke();
  context.fillStyle = '#f4f1e9';
  context.fillText(text, x + 8, y + 16);
}

function draw() {
  frame = 0;
  if (!context || !size.width || !size.height) return;
  const { width, height, ratio } = size;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.lineWidth = 1;
  context.strokeStyle = '#7d9eb539';
  for (const axis of ['xy', 'xz', 'yz']) drawGuide(axis);

  projected = plotted.filter(({ room }) => visible.has(room.address)).map(({ room, ...point }) => ({
    ...project(point), room,
  })).sort((a, b) => a.depth - b.depth);

  const selected = projected.find((node) => node.room.address === selection?.address);
  if (selected) {
    const related = new Set(neighbors.map((room) => room.address));
    context.beginPath();
    context.strokeStyle = '#ffd18b85';
    for (const node of projected.filter((point) => related.has(point.room.address))) {
      context.moveTo(selected.x, selected.y);
      context.lineTo(node.x, node.y);
    }
    context.stroke();
  }

  for (const node of projected) {
    const type = dotType(node.room);
    const active = node.room.address === selection?.address;
    const radius = (1.25 + Math.min(1.8, Math.log1p(node.room.count) * 0.24)) * node.scale;
    context.fillStyle = palette[type];
    context.globalAlpha = active || type === 'human' ? 1 : 0.47 + (node.depth + 1) * 0.25;
    context.beginPath();
    context.arc(node.x, node.y, active ? 4.5 : radius, 0, Math.PI * 2);
    context.fill();
    if (active) {
      context.beginPath();
      context.strokeStyle = '#ffd18bd0';
      context.arc(node.x, node.y, 9, 0, Math.PI * 2);
      context.stroke();
    }
  }
  context.globalAlpha = 1;
  const label = projected.find((node) => node.room.address === hover) || selected;
  if (label) drawLabel(label);
}

function requestDraw() {
  if (context && !frame) frame = requestAnimationFrame(draw);
}

function measure() {
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  size = { width, height, ratio };
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  requestDraw();
}

function zoom(factor) {
  view.zoom = Math.max(0.55, Math.min(2.6, view.zoom * factor));
  requestDraw();
}

function rotate(dx, dy) {
  view.yaw += dx;
  view.pitch = Math.max(-1.48, Math.min(1.48, view.pitch + dy));
  requestDraw();
}

function resetView() {
  Object.assign(view, initialView);
  requestDraw();
}

function hitRoom(x, y) {
  const padding = y < 45 || y > size.height - 47;
  if (padding) return null;
  let best = null;
  let nearest = 13;
  for (const node of projected) {
    const distance = Math.hypot(node.x - x, node.y - y);
    if (distance <= nearest) {
      best = node.room;
      nearest = distance;
    }
  }
  return best;
}

function canvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

const pointers = new Map();
let dragged = false;
let movement = 0;

function pinchDistance() {
  const [first, second] = pointers.values();
  return Math.hypot(first.x - second.x, first.y - second.y);
}

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || pointers.size >= 2) return;
  if (!pointers.size) {
    dragged = false;
    movement = 0;
  } else {
    dragged = true;
  }
  pointers.set(event.pointerId, canvasPoint(event));
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  const point = canvasPoint(event);
  const previous = pointers.get(event.pointerId);
  if (!previous) {
    hover = hitRoom(point.x, point.y)?.address ?? null;
    requestDraw();
    return;
  }
  if (pointers.size === 2) {
    const oldDistance = pinchDistance();
    pointers.set(event.pointerId, point);
    if (oldDistance > 0) zoom(pinchDistance() / oldDistance);
    return;
  }
  pointers.set(event.pointerId, point);
  const dx = point.x - previous.x;
  const dy = point.y - previous.y;
  movement += Math.hypot(dx, dy);
  if (movement > 4) {
    dragged = true;
    hover = null;
    rotate(dx * 0.008, dy * 0.008);
  }
});

canvas.addEventListener('pointerup', (event) => {
  if (!pointers.delete(event.pointerId) || dragged) return;
  const { x, y } = canvasPoint(event);
  const room = hitRoom(x, y);
  if (room) selectRoom(room);
});
canvas.addEventListener('pointercancel', (event) => pointers.delete(event.pointerId));
canvas.addEventListener('lostpointercapture', (event) => pointers.delete(event.pointerId));
canvas.addEventListener('pointerleave', () => {
  hover = null;
  requestDraw();
});

const cameraKeys = {
  ArrowLeft: () => rotate(-0.12, 0),
  ArrowRight: () => rotate(0.12, 0),
  ArrowUp: () => rotate(0, -0.12),
  ArrowDown: () => rotate(0, 0.12),
  '+': () => zoom(1.2),
  '-': () => zoom(1 / 1.2),
  Home: resetView,
};

canvas.addEventListener('keydown', (event) => {
  const action = cameraKeys[event.key];
  if (!action) return;
  event.preventDefault();
  action();
});

byId('zoom-out').addEventListener('click', () => zoom(1 / 1.2));
byId('zoom-in').addEventListener('click', () => zoom(1.2));
byId('reset-view').addEventListener('click', resetView);
refresh.addEventListener('click', loadRooms);
search.addEventListener('input', renderDirectory);
filter.addEventListener('change', renderDirectory);

if (context) new ResizeObserver(measure).observe(canvas);
void loadRooms();
