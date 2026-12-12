// Deployment helper: builds the static site into dist/.
// Source files are copied from this repo when present; otherwise they are fetched
// from the public repository. The three hero images are downloaded and optimised.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const RAW = 'https://raw.githubusercontent.com/Saif-Ur-Rehman456/ict-deck-presentation/main/';

const FILES = ['index.html', 'css/style.css', 'js/main.js'];

const IMAGES = {
  'img/fibre-web.jpg': 'https://www.codebuff.com/api/v1/generate-image/5cae2bc7-2675-433b-b0d4-8a2aa20861bf.jpg',
  'img/globe-web.jpg': 'https://www.codebuff.com/api/v1/generate-image/be25f8e8-438b-4753-8d79-426c20b54259.jpg',
  'img/sphere-web.jpg': 'https://www.codebuff.com/api/v1/generate-image/252b0e25-d909-435d-8d97-3887f4c7f63f.jpg'
};

function write(rel, buf) {
  const dest = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
}

async function get(rel) {
  const local = path.join(ROOT, rel);
  if (fs.existsSync(local)) return fs.readFileSync(local);
  const res = await fetch(RAW + rel);
  if (!res.ok) throw new Error('Download failed: ' + rel + ' ' + res.status);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });

  for (const rel of FILES) {
    write(rel, await get(rel));
    console.log('copied', rel);
  }

  for (const rel of Object.keys(IMAGES)) {
    const res = await fetch(IMAGES[rel]);
    if (!res.ok) throw new Error('Image download failed: ' + rel + ' ' + res.status);
    const src = Buffer.from(await res.arrayBuffer());
    const buf = await sharp(src)
      .resize({ width: 1400, withoutEnlargement: true })
      .jpeg({ quality: 74, mozjpeg: true, progressive: true })
      .toBuffer();
    write(rel, buf);
    console.log(rel, buf.length, 'bytes');
  }
  console.log('Built static site into dist/');
}

main().catch(function (err) {
  console.error(err);
  process.exit(1);
});
