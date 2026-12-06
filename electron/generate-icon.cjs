const fs = require('fs');
const path = require('path');

/**
 * Generates a valid 64x64 32-bit BGRA Windows .ico icon styled after
 * Hoa Hon Luc's Mineral Ink-Wash imperial cinnabar seal on Xuan paper.
 * Pure Node.js — zero native image dependencies.
 */
function generateSealIconIco(outPath) {
  const size = 256;
  const headerSize = 40;
  const xorSize = size * size * 4;
  const andRowBytes = Math.ceil(size / 32) * 4;
  const andSize = andRowBytes * size;
  const imageSize = headerSize + xorSize + andSize;

  const totalSize = 6 + 16 + imageSize;
  const buf = Buffer.alloc(totalSize);

  // ICONDIR header (6 bytes)
  buf.writeUInt16LE(0, 0); // Reserved
  buf.writeUInt16LE(1, 2); // Type: 1 = ICO
  buf.writeUInt16LE(1, 4); // Image count: 1

  // ICONDIRENTRY (16 bytes) — 0 encodes 256px in Windows ICO specification
  const dirDim = size >= 256 ? 0 : size;
  buf.writeUInt8(dirDim, 6);      // Width
  buf.writeUInt8(dirDim, 7);      // Height
  buf.writeUInt8(0, 8);           // ColorCount
  buf.writeUInt8(0, 9);           // Reserved
  buf.writeUInt16LE(1, 10);       // Planes
  buf.writeUInt16LE(32, 12);      // BitCount (32-bit BGRA)
  buf.writeUInt32LE(imageSize, 14);
  buf.writeUInt32LE(22, 18);      // Offset = 6 + 16

  // BITMAPINFOHEADER (40 bytes)
  const dibOffset = 22;
  buf.writeUInt32LE(40, dibOffset + 0);        // biSize
  buf.writeInt32LE(size, dibOffset + 4);       // biWidth
  buf.writeInt32LE(size * 2, dibOffset + 8);   // biHeight (XOR + AND)
  buf.writeUInt16LE(1, dibOffset + 12);        // biPlanes
  buf.writeUInt16LE(32, dibOffset + 14);       // biBitCount
  buf.writeUInt32LE(0, dibOffset + 16);        // biCompression = BI_RGB
  buf.writeUInt32LE(xorSize + andSize, dibOffset + 20);

  const pixelOffset = dibOffset + headerSize;

  const setPixel = (x, yTopDown, r, g, b, a = 255) => {
    const yBottomUp = size - 1 - yTopDown;
    const idx = pixelOffset + (yBottomUp * size + x) * 4;
    buf[idx + 0] = b;
    buf[idx + 1] = g;
    buf[idx + 2] = r;
    buf[idx + 3] = a;
  };

  // Helper for rounded-rectangle distance
  const roundedDist = (px, py, cx, cy, halfW, halfH, rad) => {
    const dx = Math.max(Math.abs(px - cx) - (halfW - rad), 0);
    const dy = Math.max(Math.abs(py - cy) - (halfH - rad), 0);
    return Math.hypot(dx, dy) - rad;
  };

  const scale = size / 64;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized 64x64 design coordinates
      const ux = x / scale;
      const uy = y / scale;
      const cx = 31.5;
      const cy = 31.5;
      const dOuter = roundedDist(ux, uy, cx, cy, 29, 29, 9);

      if (dOuter > 0.5) {
        setPixel(x, y, 0, 0, 0, 0);
        continue;
      }

      // Smooth outer anti-aliased edge
      const alpha = dOuter > 0 ? Math.round((1.0 - dOuter * 2.0) * 255) : 255;

      // Dark pine-soot ink outer frame (#1d1a16)
      if (dOuter > -2.5) {
        setPixel(x, y, 29, 26, 22, alpha);
        continue;
      }

      // Warm Xuan paper inner border (#efe6d2)
      const dPaper = roundedDist(ux, uy, cx, cy, 24.5, 24.5, 6);
      if (dPaper > -2.0) {
        setPixel(x, y, 239, 230, 210, 255);
        continue;
      }

      // Imperial Cinnabar Seal center (#91241c with subtle warm texture)
      const grain = Math.sin(ux * 0.65) * Math.cos(uy * 0.65) * 6;
      let r = Math.min(255, Math.max(0, 145 + grain));
      let g = Math.min(255, Math.max(0, 36 + grain * 0.3));
      let b = Math.min(255, Math.max(0, 28 + grain * 0.3));

      // Stylized calligraphic seal emblem in warm ivory-gold (#f4e6c8)
      const nx = ux - cx;
      const ny = uy - cy;
      const isHorizontalTop = ny >= -12 && ny <= -9 && Math.abs(nx) <= 12;
      const isHorizontalMid = ny >= -1.5 && ny <= 1.5 && Math.abs(nx) <= 9.5;
      const isHorizontalBot = ny >= 9 && ny <= 12 && Math.abs(nx) <= 13;
      const isCenterSpine = Math.abs(nx) <= 1.6 && ny >= -13 && ny <= 13;
      const isLeftStroke = Math.abs(nx + 7.5) <= 1.5 && ny >= -7 && ny <= 7;
      const isRightStroke = Math.abs(nx - 7.5) <= 1.5 && ny >= -7 && ny <= 7;
      const isInnerBorder =
        (Math.abs(Math.abs(nx) - 16.5) <= 1.1 && Math.abs(ny) <= 16.5) ||
        (Math.abs(Math.abs(ny) - 16.5) <= 1.1 && Math.abs(nx) <= 16.5);

      if (
        isHorizontalTop ||
        isHorizontalMid ||
        isHorizontalBot ||
        isCenterSpine ||
        isLeftStroke ||
        isRightStroke ||
        isInnerBorder
      ) {
        r = 244;
        g = 230;
        b = 200;
      }

      setPixel(x, y, Math.round(r), Math.round(g), Math.round(b), 255);
    }
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
  console.log(`Generated Windows icon: ${outPath} (${totalSize} bytes)`);
}

if (require.main === module) {
  generateSealIconIco(path.join(__dirname, 'icon.ico'));
}

module.exports = { generateSealIconIco };
