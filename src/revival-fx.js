const unit = value => Math.max(0, Math.min(1, value));

export function drawRevivalLight(ctx, player, revival) {
  const { elapsed, arrival } = revival;
  if (revival.reducedMotion) return;
  const arriving = elapsed >= arrival;
  const stage = arriving ? unit((elapsed - arrival) / 0.98) : unit(elapsed / arrival);
  const pulse = arriving ? Math.sin(Math.PI * Math.pow(stage, 0.78)) : stage;
  const centerY = player.y - 4;
  const radius = arriving ? 14 + 36 * stage : 29 - 13 * stage;

  ctx.save();
  ctx.globalAlpha = 0.84 * pulse;
  ctx.lineWidth = 2;
  ctx.strokeStyle = arriving ? '#e6e7b4' : '#dbc5f0';
  ctx.beginPath();
  ctx.ellipse(player.x, centerY, radius, radius * 0.39, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha *= 0.42;
  ctx.beginPath();
  ctx.ellipse(player.x, centerY, radius + 6, radius * 0.39 + 3, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.24 * pulse;
  const light = ctx.createLinearGradient(0, player.y - 102, 0, player.y);
  light.addColorStop(0, '#fff7db00');
  light.addColorStop(0.64, arriving ? '#f5e9b4' : '#d8b7f8');
  light.addColorStop(1, '#fff7db20');
  ctx.fillStyle = light;
  ctx.fillRect(player.x - 10, player.y - 102, 20, 102);

  for (let index = 0; index < 22; index++) {
    const particle = unit((stage - (index % 6) * 0.052) * 1.45);
    const angle = index * 2.39996 + stage * 0.72;
    const offset = arriving ? 7 + particle * (24 + index % 9) : 35 * (1 - particle);
    const x = Math.round(player.x + Math.cos(angle) * offset);
    const y = Math.round(centerY + Math.sin(angle) * offset * 0.36 - particle * (47 + index % 29));
    ctx.globalAlpha = pulse * Math.sin(Math.PI * particle);
    ctx.fillStyle = index % 3 === 0 ? '#fdf5d2' : arriving ? '#d9e9a7' : '#c8aee8';
    const size = index % 4 === 0 ? 3 : 2;
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}
