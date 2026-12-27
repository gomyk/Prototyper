const TAU = 2 * Math.PI;

function ring(ctx, x, y, rx, ry, color, width, from = 0, to = TAU) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, from, to);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function spark(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y - size), 2, size * 2 + 2);
  ctx.fillRect(Math.round(x - size), Math.round(y), size * 2 + 2, 2);
}

function streak(ctx, x, y, tx, ty, color, width) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tx, ty);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function guard(ctx, e, p) {
  const aim = Math.atan2(e.ty - e.y, e.tx - e.x);
  const reach = 19 + 32 * p;
  ctx.translate(e.x + Math.cos(aim) * 23, e.y - 22 + Math.sin(aim) * 17);
  ctx.rotate(aim);
  for (let i = 0; i < 3; i++) {
    ring(ctx, i * 3, 0, reach + i * 10, reach * 0.82 + i * 6, i === 0 ? '#fff1c5' : '#d3a96e',
      i === 0 ? 4 - 2 * p : 1.7, -1.14, 1.14);
  }
  for (let i = -3; i <= 3; i++) spark(ctx, reach * (0.74 + Math.abs(i) * 0.05), i * (7 + 4 * p), 2, '#ffe2a2');
}

function roar(ctx, e, p) {
  const reach = 22 + 88 * p;
  ring(ctx, e.x, e.y, reach, reach * 0.59, '#efca9e', 3.7 - 2 * p);
  ring(ctx, e.x, e.y - 4, reach * 0.76, reach * 0.46, '#f6e8d4', 1.5);
  for (let i = 0; i < 12; i++) {
    const angle = i * TAU / 12;
    const x = e.x + Math.cos(angle) * reach;
    const y = e.y + Math.sin(angle) * reach * 0.59;
    streak(ctx, x, y, x + Math.cos(angle) * 6, y - 4 - p * 8, '#dec6aa', 2);
  }
}

function grace(ctx, e, p) {
  const reach = 12 + 23 * p;
  ring(ctx, e.tx, e.ty - 2, reach, reach * 0.48, '#d5f3e9', 2.3);
  for (let i = 0; i < 7; i++) {
    const angle = i * TAU / 7 + p;
    const x = e.tx + Math.cos(angle) * reach;
    const y = e.ty - 10 + Math.sin(angle) * reach * 0.48;
    streak(ctx, x, y, x, y - 18 - 25 * p, '#d1f3e7', 1.6);
    if (i % 2 === 0) spark(ctx, x, y - 20 - 24 * p, 2, '#f7ffed');
  }
}

function salve(ctx, e, p) {
  const reach = 10 + p * 23;
  ring(ctx, e.tx, e.ty, reach, reach * 0.5, '#bed398', 2.2);
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10 - p * 3;
    const x = e.tx + Math.cos(a) * reach * (0.67 + i * 0.028);
    const y = e.ty + Math.sin(a) * reach * 0.44 - p * 34 - i * 0.7;
    spark(ctx, x, y, i % 3 + 1, ['#eff5bb', '#aad193', '#d5e6be'][i % 3]);
  }
}

function ambush(ctx, e, p) {
  const aim = Math.atan2(e.ty - e.y, e.tx - e.x);
  ctx.translate(e.tx, e.ty - 26);
  ctx.rotate(aim);
  for (let i = 0; i < 2; i++) {
    const x = i * 13 - 7 + p * 19;
    const bend = i === 0 ? -1 : 1;
    streak(ctx, x - 21, bend * 17, x + 17, bend * -12, i === 0 ? '#fff2e9' : '#ecc9e9', 4 - 2 * p);
    streak(ctx, x - 13, bend * 21, x + 10, bend * -12, '#a993bb', 1.2);
    spark(ctx, x + 12, bend * -7, 2, '#ffedce');
  }
}

function snare(ctx, e, p) {
  const travel = Math.min(1, p / 0.48);
  const dx = e.tx - e.x;
  const dy = e.ty - e.y;
  const x = e.x + dx * travel;
  const y = e.y + dy * travel - 23;
  const tail = Math.max(0, travel - 0.2);
  if (travel < 1) {
    streak(ctx, e.x + dx * tail, e.y + dy * tail - 23, x, y, '#e1f1f8', 2.8);
    spark(ctx, x, y, 2, '#fff6d4');
    return;
  }
  const radius = 13 + 15 * (p - 0.48);
  for (let i = 0; i < 3; i++) ring(ctx, e.tx, e.ty - i * 8, radius + i, 7, '#bcdbed', 2 - p);
  for (let i = -1; i <= 1; i++) spark(ctx, e.tx + i * 13, e.ty - 13 + Math.abs(i) * 5, 2, '#e2eff8');
}

const skills = { guard, roar, grace, salve, ambush, snare };

export function drawSkillEffect(ctx, effect, progress) {
  const painter = skills[effect.type.slice(6)];
  if (painter) painter(ctx, effect, progress);
}
