const sharp = require('sharp');
const path = require('path');

const input = path.join(__dirname, '..', 'assets', 'icon.png');
const output = path.join(__dirname, '..', 'assets', 'icon-play-store-512.png');

sharp(input)
  .resize(512, 512)
  .png()
  .toFile(output)
  .then(() => console.log('Ícone 512x512 criado:', output))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
