// Node only. Usage: node scripts/hum-wav.mjs [output.wav]
import { writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, sampleRate } from '../public/hum/score.mjs';
export function wav(samples, rate = sampleRate) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF'); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  return b;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = resolve(process.argv[2] || 'building-hums.wav');
  const rel = relative(process.cwd(), target);
  if (rel.startsWith('..') || rel === '') throw new Error('Choose an output file inside this folder.');
  writeFileSync(target, wav(render()));
  console.log(`Wrote ${target}: 64 seconds, mono PCM, ${sampleRate} Hz.`);
}
