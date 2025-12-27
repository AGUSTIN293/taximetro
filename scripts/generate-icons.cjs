const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

function generateIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  // Fondo negro
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);
  
  // Círculo amarillo (taxi)
  ctx.fillStyle = '#ffcc00';
  ctx.beginPath();
  ctx.arc(size/2, size/2.5, size/3, 0, Math.PI * 2);
  ctx.fill();
  
  // Texto TAXI
  ctx.fillStyle = '#ff3333';
  ctx.font = `bold ${size/6}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText('TAXI', size/2, size * 0.85);
  
  return canvas.toBuffer('image/png');
}

const publicDir = path.join(__dirname, '..', 'public');

fs.writeFileSync(path.join(publicDir, 'icon-192.png'), generateIcon(192));
fs.writeFileSync(path.join(publicDir, 'icon-512.png'), generateIcon(512));

console.log('Icons generated!');
