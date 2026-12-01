export function drawCoverArt(canvas, membrane) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const size = 480;
  const center = size / 2;
  canvas.width = size * 2;
  canvas.height = size * 2;
  ctx.scale(2, 2);

  const halo = ctx.createRadialGradient(center, center, 18, center, center, 218);
  halo.addColorStop(0, 'rgba(125, 67, 224, 0.24)');
  halo.addColorStop(0.57, 'rgba(83, 38, 159, 0.12)');
  halo.addColorStop(1, 'rgba(83, 38, 159, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  for (let index = 0; index < 42; index++) {
    const angle = index * 2.39996;
    const distance = 112 + (index * 29 % 99);
    const x = center + Math.cos(angle) * distance;
    const y = center + Math.sin(angle) * distance * 0.90;
    const bright = index % 7 === 0;
    const radius = bright ? 3.3 : 0.8 + (index % 4) * 0.32;

    if (bright) {
      const trail = ctx.createLinearGradient(x, y, x - Math.sin(angle) * 32, y + Math.cos(angle) * 32);
      trail.addColorStop(0, 'rgba(34, 211, 238, 0.43)');
      trail.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.strokeStyle = trail;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - Math.sin(angle) * 16, y + Math.cos(angle) * 12,
        x - Math.sin(angle) * 32, y + Math.cos(angle) * 32);
      ctx.stroke();
    }

    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = bright ? 12 : 3;
    ctx.fillStyle = bright ? '#a5f3fc' : 'rgba(34, 211, 238, 0.48)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  membrane.resize(size, size);
  membrane.baseRadius = size * 0.24;

  // Tomar el escarabajo de frente, antes de que gire para caminar.
  const frameRate = 60;
  const firstFrame = Math.round(46.3 * frameRate);
  const portraitFrame = 50 * frameRate;
  for (let frame = firstFrame; frame <= portraitFrame; frame++) {
    membrane.update(frame / frameRate, 0.17, 1 / frameRate);
  }
  membrane.draw(ctx);
}
