import {
  CalendarBaseDesign,
  CalendarSize,
  CalendarTemplate,
  CALENDAR_SIZE_SPECS,
  FrameShapeId,
} from '@/types';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function traceShapeClipPath(
  ctx: CanvasRenderingContext2D,
  shapeId: FrameShapeId,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.beginPath();
  if (shapeId === 'circle') {
    const r = Math.min(w, h) * 0.48;
    ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2);
  } else if (shapeId === 'oval') {
    ctx.ellipse(x + w / 2, y + h / 2, w * 0.48, h * 0.46, 0, 0, Math.PI * 2);
  } else if (shapeId === 'rounded') {
    ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.1);
  } else if (shapeId === 'arch') {
    const r = Math.min(w / 2, h * 0.42);
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + w / 2, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  } else if (shapeId === 'hexagon') {
    const pts: [number, number][] = [
      [0.25, 0.02],
      [0.75, 0.02],
      [0.98, 0.5],
      [0.75, 0.98],
      [0.25, 0.98],
      [0.02, 0.5],
    ];
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(x + px * w, y + py * h);
      else ctx.lineTo(x + px * w, y + py * h);
    });
    ctx.closePath();
  } else if (shapeId === 'heart') {
    const pts: [number, number][] = [
      [0.5, 0.92],
      [0.14, 0.58],
      [0.04, 0.38],
      [0.06, 0.2],
      [0.18, 0.08],
      [0.34, 0.08],
      [0.5, 0.24],
      [0.66, 0.08],
      [0.82, 0.08],
      [0.94, 0.2],
      [0.96, 0.38],
      [0.86, 0.58],
    ];
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(x + px * w, y + py * h);
      else ctx.lineTo(x + px * w, y + py * h);
    });
    ctx.closePath();
  } else if (shapeId === 'polaroid') {
    const pts: [number, number][] = [
      [0.14, 0],
      [0.86, 0],
      [1, 0.14],
      [1, 0.86],
      [0.86, 1],
      [0.14, 1],
      [0, 0.86],
      [0, 0.14],
    ];
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(x + px * w, y + py * h);
      else ctx.lineTo(x + px * w, y + py * h);
    });
    ctx.closePath();
  } else {
    ctx.rect(x, y, w, h);
  }
}

export async function generatePrintReadySheetBlob(params: {
  baseDesign: CalendarBaseDesign;
  size: CalendarSize;
  template: CalendarTemplate;
  frameShapeId: FrameShapeId;
  rawPhotoUrl: string;
  photoTransform: { scale: number; offsetX: number; offsetY: number };
  customText: string;
  textStyle: { fontFamily: string; fontColor: string; fontSizeDelta: number };
}): Promise<Blob | null> {
  const spec = CALENDAR_SIZE_SPECS[params.size];
  const width = spec.printWidthPx;
  const height = spec.printHeightPx;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  try {
    const baseImg = await loadImage(params.baseDesign.imageUrl);
    const scaleCover = Math.max(width / baseImg.width, height / baseImg.height);
    const dw = baseImg.width * scaleCover;
    const dh = baseImg.height * scaleCover;
    ctx.drawImage(baseImg, (width - dw) / 2, (height - dh) / 2, dw, dh);
  } catch (err) {
    console.warn('Base design draw warning:', err);
  }

  try {
    const tplImg = await loadImage(params.template.overlayImageUrl);
    ctx.drawImage(tplImg, 0, 0, width, height);
  } catch (err) {
    console.warn('Template overlay draw warning:', err);
  }

  if (params.rawPhotoUrl) {
    try {
      const photoImg = await loadImage(params.rawPhotoUrl);
      const slot = params.template.photoSlot;
      const sx = (slot.x / 100) * width;
      const sy = (slot.y / 100) * height;
      const sw = (slot.width / 100) * width;
      const sh = (slot.height / 100) * height;

      ctx.save();
      traceShapeClipPath(ctx, params.frameShapeId, sx, sy, sw, sh);
      ctx.clip();

      const baseScale = Math.max(sw / photoImg.width, sh / photoImg.height);
      const drawW = photoImg.width * baseScale * params.photoTransform.scale;
      const drawH = photoImg.height * baseScale * params.photoTransform.scale;
      const panFactor = width / 600;
      const drawX = sx + (sw - drawW) / 2 + params.photoTransform.offsetX * panFactor;
      const drawY = sy + (sh - drawH) / 2 + params.photoTransform.offsetY * panFactor;

      ctx.drawImage(photoImg, drawX, drawY, drawW, drawH);
      ctx.restore();
    } catch (err) {
      console.warn('Customer photo draw warning:', err);
    }
  }

  if (params.customText.trim() && params.template.textSlot?.enabled) {
    const tx = (params.template.textSlot.x / 100) * width;
    const ty = (params.template.textSlot.y / 100) * height;
    const basePx = (params.template.textSlot.fontSize || 16) + params.textStyle.fontSizeDelta;
    const scaledPx = Math.max(24, Math.round(basePx * (width / 800) * 1.4));

    ctx.save();
    ctx.fillStyle = params.textStyle.fontColor || params.template.textSlot.defaultColor || '#FFFFFF';
    ctx.font = `700 ${scaledPx}px ${params.textStyle.fontFamily || 'sans-serif'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8;
    ctx.fillText(params.customText.trim(), tx, ty);
    ctx.restore();
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
  });
}
