const neutralWood = ['#e1bb8d', '#bc8f5d', '#8d623e'];
const boardPlacement = { x: 500, y: 305, width: 545, height: 280, degrees: 0 };
const previewWidth = 1000;
const previewHeight = 680;

export function loadImage(src, { crossOrigin } = {}) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = crossOrigin;
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Image could not be opened'));
    image.src = src;
  });
}

function drawWood(context, x, y, width, height, colors) {
  const gradient = context.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);
  context.fillStyle = gradient;
  context.fillRect(x, y, width, height);
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.strokeStyle = colors[2];
  context.globalAlpha = 0.21;
  for (let offset = 3; offset < height + 20; offset += 13) {
    context.beginPath();
    context.moveTo(x, y + offset);
    context.bezierCurveTo(
      x + width * 0.29, y + offset + Math.sin(offset) * 30,
      x + width * 0.61, y + offset - 22,
      x + width, y + offset + Math.cos(offset) * 12,
    );
    context.stroke();
  }
  context.restore();
}

function drawProduct(context, { product, wood, productPhoto }) {
  context.fillStyle = '#eee3d6';
  context.fillRect(0, 0, previewWidth, previewHeight);
  if (productPhoto) {
    const scale = Math.min(1000 / productPhoto.width, 600 / productPhoto.height);
    const width = productPhoto.width * scale;
    const height = productPhoto.height * scale;
    context.drawImage(productPhoto, (1000 - width) / 2, (600 - height) / 2, width, height);
  } else if (product?.id === 'yael-pine') {
    context.save();
    context.translate(500, 306);
    context.rotate(-23 * Math.PI / 180);
    drawWood(context, -375, -96, 750, 192, neutralWood);
    context.fillStyle = '#eee3d6';
    context.beginPath();
    context.arc(-276, 0, 46, 0, 2 * Math.PI);
    context.fill();
    context.restore();
  } else {
    drawWood(context, 145, 115, 710, 380, wood?.colors ?? neutralWood);
  }
}

function drawPhrase(context, phrase, width, height) {
  const lines = phrase.replace(/\s+/g, ' ').trim().split(' ');
  for (let fontSize = 45; fontSize >= 6; fontSize -= 1) {
    context.font = `700 ${fontSize}px Arial, sans-serif`;
    const wrapped = [];
    let line = '';
    for (const word of lines) {
      const next = line ? `${line} ${word}` : word;
      if (line && context.measureText(next).width > width) {
        wrapped.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) wrapped.push(line);
    const lineHeight = fontSize * 1.18;
    if (wrapped.length * lineHeight > height || wrapped.some((part) => context.measureText(part).width > width)) {
      continue;
    }
    for (const [index, part] of wrapped.entries()) {
      context.fillText(part, 0, (index - (wrapped.length - 1) / 2) * lineHeight);
    }
    return;
  }
  context.font = '700 14px Arial, sans-serif';
  context.fillText(phrase.replace(/\s+/g, ' ').trim(), 0, 0, width);
}

export function drawPreview(canvas, { product, wood, productPhoto, placement, image, phrase, caption, markArea }) {
  const context = canvas.getContext('2d');
  context.save();
  context.scale(canvas.width / previewWidth, canvas.height / previewHeight);
  drawProduct(context, { product, wood, productPhoto });
  const area = placement ?? boardPlacement;
  context.save();
  context.translate(area.x, area.y);
  context.rotate(area.degrees * Math.PI / 180);
  if (markArea) {
    context.strokeStyle = '#281d13';
    context.lineWidth = 11;
    context.setLineDash([20, 14]);
    context.strokeRect(-area.width / 2, -area.height / 2, area.width, area.height);
  }
  context.fillStyle = '#34200f';
  context.textAlign = 'center';
  context.direction = 'rtl';
  context.textBaseline = 'middle';
  if (image) {
    const scale = Math.min(area.width / image.width, area.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    context.globalAlpha = 0.82;
    context.drawImage(image, -width / 2, -height / 2, width, height);
  } else if (phrase) {
    drawPhrase(context, phrase, area.width, area.height);
  }
  context.restore();
  context.fillStyle = '#37291c';
  context.textAlign = 'center';
  context.direction = 'rtl';
  context.font = '700 28px Arial, sans-serif';
  context.fillText('הדמיה להמחשה בלבד', 500, 612);
  if (caption) {
    context.font = '22px Arial, sans-serif';
    context.fillText(caption, 500, 646, 930);
  }
  context.restore();
}
