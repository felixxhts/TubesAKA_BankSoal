// Grafik garis manual di <canvas> (tanpa library grafik).
function drawLineChart(canvas, cfg) {
  const dpr = window.devicePixelRatio || 1;
  const W = Math.max(320, (canvas.parentElement ? canvas.parentElement.clientWidth - 18 : 0) || canvas.clientWidth || 640), H = 340;
  canvas.style.width = W + "px";
  canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.height = H + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);

  const m = { l: 88, r: 20, t: 56, b: 48 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const xs = cfg.xs;
  let ymax = 0;
  cfg.series.forEach((s) => s.values.forEach((v) => { if (v > ymax) ymax = v; }));
  if (ymax <= 0) ymax = 1;
  ymax *= 1.1;
  const X = (x) => m.l + ((x - xs[0]) / (xs[xs.length - 1] - xs[0])) * pw;
  const Y = (y) => m.t + ph - (y / ymax) * ph;
  const fmt = cfg.fmt || ((v) => (v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(2) : v.toPrecision(2)));

  ctx.font = "600 14px system-ui, sans-serif"; ctx.fillStyle = "#1c2430"; ctx.textAlign = "left";
  ctx.fillText(cfg.title, m.l, 22);

  ctx.font = "12px system-ui, sans-serif"; ctx.strokeStyle = "#e3e7ee"; ctx.fillStyle = "#5a6577";
  ctx.textAlign = "right"; ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const v = (ymax / 5) * i, y = Y(v);
    ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(W - m.r, y); ctx.stroke();
    ctx.fillText(fmt(v), m.l - 8, y + 4);
  }
  ctx.textAlign = "center";
  xs.forEach((x) => ctx.fillText(String(x), X(x), H - m.b + 18));
  ctx.fillText(cfg.xLabel || "n (jumlah data)", m.l + pw / 2, H - 8);
  ctx.save(); ctx.translate(14, m.t + ph / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText(cfg.yLabel || "", 0, 0); ctx.restore();

  let lx = m.l;
  cfg.series.forEach((s) => {
    ctx.strokeStyle = s.color; ctx.fillStyle = s.color; ctx.lineWidth = 2.2;
    ctx.beginPath();
    s.values.forEach((v, i) => { const x = X(xs[i]), y = Y(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke();
    s.values.forEach((v, i) => { ctx.beginPath(); ctx.arc(X(xs[i]), Y(v), 3.2, 0, 6.2832); ctx.fill(); });
    ctx.fillRect(lx, 34, 14, 3);
    ctx.fillStyle = "#1c2430"; ctx.textAlign = "left"; ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(s.name, lx + 20, 39);
    lx += 20 + ctx.measureText(s.name).width + 22;
  });
}
