import sharp from "sharp";
import fs from "node:fs";
fs.mkdirSync("content/assets/speedy/icons", { recursive: true });
const names = ["restaurants","supermarkets","pharmacy","car-hire","tickets","pickup","electronics","hotel"];
const w = 231, h = 168;
for (const n of names) {
  const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="16" ry="16" fill="#fff"/></svg>`);
  await sharp(`content/assets/speedy/cards/${n}.png`).extract({ left: 61, top: 0, width: w, height: h })
    .composite([{ input: mask, blend: "dest-in" }]).png().toFile(`content/assets/speedy/icons/${n}.png`);
}
const tiles = await Promise.all(names.map((n) => sharp(`content/assets/speedy/icons/${n}.png`).resize(220).png().toBuffer()));
await sharp({ create: { width: 220*4+30, height: 160*2+10, channels: 4, background: "#d6381f" } }).composite(tiles.map((b, i) => ({ input: b, left: (i%4)*230, top: Math.floor(i/4)*170 }))).png().toFile(process.argv[2] + "/shots/icons-sheet.png");
