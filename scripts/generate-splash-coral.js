const sharp = require('sharp');
const path = require('path');

// #ee4c58 em RGB
const CORAL = { r: 238, g: 76, b: 88 };
const SIZE = 1024;
const output = path.join(__dirname, '..', 'assets', 'splash.png');

sharp({
  create: {
    width: SIZE,
    height: SIZE,
    channels: 3,
    background: CORAL,
  },
})
  .png()
  .toFile(output)
  .then(() => console.log('Splash coral gerada:', output))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
