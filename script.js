const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let W, H, dpr;
let start = performance.now();

const COLORS = {
  petalo: "#D98C8C",
  petaloClaro: "#E8A9A9",
  petaloOscuro: "#C8757D",
  centro: "#704214",
  centroClaro: "#A8642B",
  tallo: "#3D7A3A",
  hoja: "#4F9145",
  hojaClaro: "#68A95A"
};

let flowers = [];

function ease(t) {
  t = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - t, 3);
}

function clamp(t) {
  return Math.max(0, Math.min(1, t));
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;

  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + "px";
  canvas.style.height = H + "px";

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const s = Math.max(.55, Math.min(1.05, Math.min(W / 900, H / 800)));
  const cy = H * .43;
  const sep = Math.min(250, W * .27);

  flowers = [
    { x: W/2 - sep, y: cy + 10, scale: s*.78 },
    { x: W/2,        y: cy - 5, scale: s*.90 },
    { x: W/2 + sep, y: cy + 10, scale: s*.78 }
  ];
}

function petal(cx, cy, angle, length, width, color, amount) {
  if (amount <= 0) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const l = length * amount;
  const w = width * amount;

  ctx.beginPath();
  ctx.moveTo(0, 0);

  ctx.bezierCurveTo(
    l*.24, -w,
    l*.72, -w*.82,
    l, 0
  );

  ctx.bezierCurveTo(
    l*.72, w*.82,
    l*.24, w,
    0, 0
  );

  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();

  ctx.strokeStyle = "rgba(120,60,70,.18)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/*
  La diferencia importante:
  TODAS las flores comienzan al mismo tiempo.
  No hay delay entre izquierda, centro y derecha.
  Primero crecen los tallos juntos y luego las tres flores
  van abriendo sus pétalos juntas.
*/
function drawFlower(f, t) {
  const stemStart = 0.0;
  const stemEnd = 2.4;

  // 1. Los tres tallos crecen simultáneamente desde abajo.
  const stemP = ease(clamp((t - stemStart) / stemEnd));

  const bottom = H * .89;
  const top = f.y + 34 * f.scale;
  const current = bottom - (bottom - top) * stemP;

  if (stemP > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(f.x, bottom);

    ctx.bezierCurveTo(
      f.x - 10*f.scale,
      bottom - (bottom-top)*.35,
      f.x + 12*f.scale,
      bottom - (bottom-top)*.72,
      f.x,
      current
    );

    ctx.strokeStyle = COLORS.tallo;
    ctx.lineWidth = 8*f.scale;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }

  // La flor empieza a aparecer cuando el tallo llega arriba.
  const bloomStart = 1.85;
  const bloom = ease(clamp((t - bloomStart) / 2.0));

  if (bloom <= 0) return;

  const petals = 28;

  // Pétalos exteriores: nacen desde el centro y se abren radialmente.
  for (let i = 0; i < petals; i++) {
    const angle = i * Math.PI*2/petals;
    const littleDelay = (i % 4) * .018;
    const p = ease(clamp((bloom - littleDelay) / .72));

    petal(
      f.x, f.y,
      angle,
      108*f.scale,
      18*f.scale,
      COLORS.petaloOscuro,
      p
    );
  }

  // Segunda capa.
  for (let i = 0; i < petals; i++) {
    const angle = i * Math.PI*2/petals + Math.PI/petals;
    const p = ease(clamp((bloom - .18 - (i%3)*.015) / .72));

    petal(
      f.x, f.y,
      angle,
      92*f.scale,
      17*f.scale,
      COLORS.petalo,
      p
    );
  }

  // Tercera capa.
  for (let i = 0; i < petals; i++) {
    const angle = i * Math.PI*2/petals;
    const p = ease(clamp((bloom - .36) / .62));

    petal(
      f.x, f.y,
      angle,
      69*f.scale,
      14*f.scale,
      COLORS.petaloClaro,
      p
    );
  }

  // Centro aparece al final de la flor.
  const centerP = ease(clamp((bloom - .67) / .33));

  if (centerP > 0) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, 31*f.scale*centerP, 0, Math.PI*2);
    ctx.fillStyle = COLORS.centro;
    ctx.fill();

    if (centerP > .5) {
      const detailP = (centerP-.5)*2;

      for (let i = 0; i < Math.floor(42*detailP); i++) {
        const angle = i*2.39996;
        const radius = (8+(i%7)*3)*f.scale;

        ctx.beginPath();
        ctx.arc(
          f.x + Math.cos(angle)*radius,
          f.y + Math.sin(angle)*radius,
          2.2*f.scale,
          0,
          Math.PI*2
        );

        ctx.fillStyle = i%2 ? COLORS.centroClaro : "#5A3210";
        ctx.fill();
      }
    }
  }

  // Hojas aparecen mientras termina de crecer la flor.
  const leaves = ease(clamp((t-2.7)/1.5));

  drawLeaf(f.x, H*.67, -.45, f.scale*.72, leaves);
  drawLeaf(f.x, H*.76,  .35, f.scale*.58, clamp((leaves-.25)/.75));
}

function drawLeaf(x, y, angle, scale, amount) {
  if (amount <= 0) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const s = scale * amount;

  ctx.beginPath();
  ctx.moveTo(0,0);

  ctx.bezierCurveTo(
    28*s, -42*s,
    78*s, -40*s,
    96*s, 0
  );

  ctx.bezierCurveTo(
    70*s, 32*s,
    28*s, 34*s,
    0, 0
  );

  ctx.closePath();

  ctx.fillStyle = COLORS.hoja;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(5*s,0);
  ctx.lineTo(85*s,0);
  ctx.strokeStyle = COLORS.hojaClaro;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

function drawSparkles(t) {
  const dots = [
    [.12,.25],[.22,.17],[.83,.22],[.90,.38],
    [.08,.65],[.91,.70],[.17,.82],[.80,.82]
  ];

  dots.forEach(([px,py], i) => {
    const pulse = 2.5 + Math.sin(t*2+i)*1;

    ctx.beginPath();
    ctx.arc(W*px,H*py,pulse,0,Math.PI*2);
    ctx.fillStyle = "rgba(255,255,255,.7)";
    ctx.fill();
  });
}

function animate(now) {
  const t = (now - start) / 1000;

  ctx.clearRect(0,0,W,H);

  drawSparkles(t);

  // Las tres flores se dibujan juntas.
  flowers.forEach(f => drawFlower(f, t));

  requestAnimationFrame(animate);
}

function restart() {
  start = performance.now();
}

window.addEventListener("resize", resize);

resize();
requestAnimationFrame(animate);

// Después de terminar, vuelve a empezar desde cero.
setInterval(restart, 9000);
