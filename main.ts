import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const ASSET_PATH = join(HERE, 'guilty-dog.jpg');

function assertValidJpeg1024(buf: Buffer): void {
  if (
    buf[0] !== 0xff ||
    buf[1] !== 0xd8 ||
    buf[buf.length - 2] !== 0xff ||
    buf[buf.length - 1] !== 0xd9
  ) {
    throw new Error('Incomplete JPEG SOI..EOI stream');
  }
  let pos = 2;
  while (pos + 9 < buf.length) {
    if (buf[pos] !== 0xff) throw new Error(`Bad JPEG marker at ${pos}`);
    const marker = buf[pos + 1]!;
    if (marker === 0xc0 || marker === 0xc2) {
      const height = buf.readUInt16BE(pos + 5);
      const width = buf.readUInt16BE(pos + 7);
      if (width !== 1024 || height !== 1024) {
        throw new Error(`Expected 1024x1024 JPEG, got ${width}x${height}`);
      }
      return;
    }
    pos += 2 + buf.readUInt16BE(pos + 2);
  }
  throw new Error('JPEG SOF header not found');
}

function writeGuiltyDogScene(): void {
  const bytes = readFileSync(ASSET_PATH);
  if (bytes.byteLength < 1024 || bytes.byteLength > 1048576) {
    throw new Error(`Image size out of gate bounds: ${bytes.byteLength}`);
  }
  assertValidJpeg1024(bytes);
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyFileSync(ASSET_PATH, join(OUTPUT_DIR, 'entry.png'));
}

writeGuiltyDogScene();
