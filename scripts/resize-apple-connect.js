/**
 * Redimensiona uma imagem para 1284x2778 (App Store Connect).
 * Encapsula a imagem sem distorcer nem cortar: escala para caber e preenche
 * o resto com fundo sólido (branco) se a proporção for diferente.
 */
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const WIDTH = 1284;
const HEIGHT = 2778;
const OUTPUT_NAME = 'affiliate-promo-apple-1284x2778.png';

const inputPath = process.argv[2] || path.join(__dirname, '..', 'assets', 'affiliate-promo-original.png');
const outputPath = path.join(__dirname, '..', 'assets', OUTPUT_NAME);

if (!fs.existsSync(inputPath)) {
  console.error('Arquivo não encontrado:', inputPath);
  console.error('Uso: node scripts/resize-apple-connect.js [caminho-da-imagem.png]');
  process.exit(1);
}

sharp(inputPath)
  .resize(WIDTH, HEIGHT, {
    fit: 'contain',
    position: 'center',
    background: { r: 255, g: 255, b: 255, alpha: 1 },
  })
  .png()
  .toFile(outputPath)
  .then(() => {
    console.log('Imagem gerada:', outputPath);
    console.log('Dimensões: 1284 x 2778 px (App Store Connect)');
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
