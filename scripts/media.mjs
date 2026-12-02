// Turns content/assets and content/gallery into web-sized files in public/media
// and records their dimensions. Runs before `dev` and `build`.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const manifest = {};
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );

for (const file of [...walk("content/assets"), ...walk("content/gallery")]) {
  if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
  const key = path.relative("content", file).split(path.sep).join("/");
  const out = path.join("public/media", key.replace(/\.[a-z]+$/i, ".webp"));
  if (!fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(file).mtimeMs) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const study = /content\/(assets\/(posthub|maketmasta|speedy|chopbetter)|gallery)\//.test(file.split(path.sep).join("/"));
    await sharp(file).rotate().resize({ width: study ? 3200 : 2000, height: study ? 3600 : 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: study ? 90 : 84 }).toFile(out);
  }
  const { width, height } = await sharp(out).metadata();
  manifest[key] = { src: "/" + path.relative("public", out).split(path.sep).join("/"), width, height };
}
fs.mkdirSync("lib", { recursive: true });
fs.writeFileSync("lib/media.json", JSON.stringify(manifest, null, 1) + "\n");
console.log(`media: ${Object.keys(manifest).length} images`);
