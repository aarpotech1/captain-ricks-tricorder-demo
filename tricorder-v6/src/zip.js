/* Tiny ZIP writer/reader (store method, no compression, no library).
   Enough to keep the NASA links and the data core's cookies in one .zip
   file on the device for quick reference and to load them back later. */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

/* files: [{ name, text }] -> Uint8Array of a .zip file (store method). */
export function makeZip(files) {
  const chunks = [];
  const central = [];
  let offset = 0;
  const push = (u8) => { chunks.push(u8); offset += u8.length; };
  const u16 = (v) => new Uint8Array([v & 255, (v >> 8) & 255]);
  const u32 = (v) => new Uint8Array([v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255]);

  files.forEach((f) => {
    const name = enc.encode(f.name);
    const data = enc.encode(String(f.text == null ? '' : f.text));
    const crc = crc32(data);
    const localHeader = new Uint8Array([
      0x50, 0x4b, 0x03, 0x04, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
    ]);
    const lh = new Uint8Array(30 + name.length);
    lh.set(localHeader.subarray(0, 30), 0);
    lh.set(name, 30);
    lh.set(u32(crc), 14);
    lh.set(u32(data.length), 18);
    lh.set(u32(data.length), 22);
    lh.set(u16(name.length), 26);
    push(lh); push(data);

    const ch = new Uint8Array(46 + name.length);
    ch.set([0x50, 0x4b, 0x01, 0x02], 0);
    ch.set([20, 0], 4);             // version made by
    ch.set([20, 0], 6);             // version needed
    ch.set(u32(crc), 16);
    ch.set(u32(data.length), 20);
    ch.set(u32(data.length), 24);
    ch.set(u16(name.length), 28);
    ch.set(u32(0), 42);             // local header offset
    ch.set(u32(offset - data.length - lh.length), 42);
    ch.set(name, 46);
    central.push(ch);
  });

  const cdStart = offset;
  let cdSize = 0;
  central.forEach((c) => { push(c); cdSize += c.length; });
  const end = new Uint8Array(22);
  end.set([0x50, 0x4b, 0x05, 0x06], 0);
  end.set([0, 0, 0, 0], 4);
  end.set([0, 0], 8);  // entries on disk
  end.set([0, 0], 10); // entries total
  // patch counts (files.length low 16)
  end.set([files.length & 255, (files.length >> 8) & 255], 8);
  end.set([files.length & 255, (files.length >> 8) & 255], 10);
  end.set([cdSize & 255, (cdSize >> 8) & 255, (cdSize >> 16) & 255, (cdSize >> 24) & 255], 12);
  end.set([cdStart & 255, (cdStart >> 8) & 255, (cdStart >> 16) & 255, (cdStart >> 24) & 255], 16);
  push(end);

  const out = new Uint8Array(offset);
  let p = 0;
  chunks.forEach((c) => { out.set(c, p); p += c.length; });
  return out;
}

/* readZip(bytes) -> [{ name, text }] for stored entries. */
export function readZip(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const out = [];
  // walk local file headers
  let p = 0;
  while (p + 30 <= u8.length) {
    if (dv.getUint32(p, true) !== 0x04034b50) break;
    const method = dv.getUint16(p + 8, true);
    const size = dv.getUint32(p + 18, true);
    const nameLen = dv.getUint16(p + 26, true);
    const extraLen = dv.getUint16(p + 28, true);
    const name = dec.decode(u8.subarray(p + 30, p + 30 + nameLen));
    const start = p + 30 + nameLen + extraLen;
    if (method === 0 && start + size <= u8.length) {
      out.push({ name: name, text: dec.decode(u8.subarray(start, start + size)) });
    }
    p = start + size;
  }
  return out;
}
