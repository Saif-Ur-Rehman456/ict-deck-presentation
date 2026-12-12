// Deployment helper: builds the static site into dist/ and downloads the three
// hero images from their source URLs. The output in dist/ is plain static files.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');

const IMAGES = {
  'img/fibre-web.jpg': 'https://www.codebuff.com/api/v1/generate-image/5cae2bc7-2675-433b-b0d4-8a2aa20861bf.jpg',
  'img/globe-web.jpg': 'https://www.codebuff.com/api/v1/generate-image/be25f8e8-438b-4753-8d79-426c20b54259.jpg',
  'img/sphere-web.jpg': 'https://www.codebuff.com/api/v1/generate-image/252b0e25-d909-435d-8d97-3887f4c7f63f.jpg'
};

function copy(rel) {
  const dest = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(ROOT, rel), dest);
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });

  ['index.html', 'css/style.css', 'js/main.js'].forEach(copy);

  for (const rel of Object.keys(IMAGES)) {
    const res = await fetch(IMAGES[rel]);
    if (!res.ok) throw new Error('Image download failed: ' + rel + ' ' + res.status);
    const src = Buffer.from(await res.arrayBuffer());
    const buf = await sharp(src)
      .resize({ width: 1400, withoutEnlargement: true })
      .jpeg({ quality: 74, mozjpeg: true, progressive: true })
      .toBuffer();
    fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true });
    fs.writeFileSync(path.join(OUT, rel), buf);
    console.log(rel, buf.length, 'bytes');
  }
  console.log('Built static site into dist/');
}

main().catch(function (err) {
  console.error(err);
  process.exit(1);
});
