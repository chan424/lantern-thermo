const materialEl = document.getElementById("material");
const massEl = document.getElementById("mass");
const powerEl = document.getElementById("power");
const insulationEl = document.getElementById("insulation");
const ambientEl = document.getElementById("ambient");
const startBtn = document.getElementById("start");
const resetBtn = document.getElementById("reset");

const massVal = document.getElementById("mass-val");
const powerVal = document.getElementById("power-val");
const insulVal = document.getElementById("insul-val");
const ambientVal = document.getElementById("ambient-val");
const tempEl = document.getElementById("temp");
const rateEl = document.getElementById("rate");
const thermoFill = document.getElementById("thermo-fill");
const cVal = document.getElementById("c-val");
const massInfo = document.getElementById("mass-info");
const idealRateEl = document.getElementById("ideal-rate");
const canvas = document.getElementById("chart");
const ctx = canvas.getContext("2d");

let temp = 22;
let running = false;
let startTime = 0;
let energy = 0;
let points = [];
let lastTick = 0;
let animId = null;

const MIN_TEMP = 0;
const MAX_TEMP = 120;

function getMaterial() {
  const opt = materialEl.selectedOptions[0];
  return {
    c: Number(opt.dataset.c),
    name: opt.dataset.name || opt.textContent
  };
}

function updateLabels() {
  const m = Number(massEl.value);
  const p = Number(powerEl.value);
  const ins = Number(insulationEl.value);
  const amb = Number(ambientEl.value);
  const mat = getMaterial();

  massVal.textContent = m;
  powerVal.textContent = p;
  insulVal.textContent = ins;
  ambientVal.textContent = amb;
  cVal.textContent = mat.c.toLocaleString() + " J/kg·K";
  massInfo.textContent = (m / 1000).toFixed(3) + " kg";

  const massKg = m / 1000;
  const ideal = massKg > 0 && mat.c > 0 ? (p / (massKg * mat.c)) : 0;
  idealRateEl.textContent = ideal > 0 ? ideal.toFixed(3) + " °C/s" : "—";

  if (!running) {
    temp = amb;
    updateDisplay();
  }
}

function updateDisplay() {
  tempEl.textContent = temp.toFixed(1);
  const pct = Math.max(0, Math.min(100, ((temp - MIN_TEMP) / (MAX_TEMP - MIN_TEMP)) * 100));
  thermoFill.style.height = pct + "%";
  if (running) {
    const dt = (performance.now() - startTime) / 1000;
    const rate = dt > 0.2 ? (temp - Number(ambientEl.value)) / dt : 0;
    rateEl.textContent = "Average rate: " + rate.toFixed(3) + " °C/s";
  } else {
    rateEl.textContent = "Heating rate: —";
  }
}

function step(now) {
  if (!running) return;
  if (!lastTick) lastTick = now;
  const dt = Math.min(0.05, (now - lastTick) / 1000);
  lastTick = now;

  const p = Number(powerEl.value);
  const m = Number(massEl.value) / 1000;
  const c = getMaterial().c;
  const amb = Number(ambientEl.value);
  const ins = Number(insulationEl.value);

  // Heat capacity
  const capacity = m * c; // J/K
  // Power in
  const dEnergy = p * dt;
  energy += dEnergy;

  // Loss coefficient: higher insulation = lower loss. Rough scale so 0 is noticeable, 10 is nearly none.
  const lossK = (10 - ins) * 0.8; // W/K roughly
  const loss = lossK * (temp - amb);

  const netPower = p - loss;
  const dT = capacity > 0 ? (netPower * dt) / capacity : 0;
  temp = Math.max(MIN_TEMP, Math.min(MAX_TEMP, temp + dT));

  const tRel = (now - startTime) / 1000;
  points.push({ t: tRel, temp });
  if (points.length > 800) points.shift();

  updateDisplay();
  drawChart();
  animId = requestAnimationFrame(step);
}

function drawChart() {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.width / dpr;
  const h = canvas.height / dpr;
  ctx.clearRect(0, 0, w, h);

  // axes
  ctx.strokeStyle = "#e4d9cc";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(40, 10);
  ctx.lineTo(40, h - 30);
  ctx.lineTo(w - 10, h - 30);
  ctx.stroke();

  if (points.length < 2) return;

  const maxT = Math.max(60, ...points.map(p => p.temp), Number(ambientEl.value) + 10);
  const minT = Math.min(10, ...points.map(p => p.temp), Number(ambientEl.value) - 5);
  const maxTime = Math.max(10, points[points.length - 1].t);

  function x(t) { return 40 + (t / maxTime) * (w - 50); }
  function y(temp) { return (h - 30) - ((temp - minT) / (maxT - minT)) * (h - 50); }

  // theory line (ideal, no loss) from start
  const p = Number(powerEl.value);
  const m = Number(massEl.value) / 1000;
  const c = getMaterial().c;
  const amb = Number(ambientEl.value);
  ctx.strokeStyle = "#2a7f7a";
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * maxTime;
    const idealT = amb + (capacitySafe(p, m, c) * t);
    const yy = y(Math.min(maxT, idealT));
    if (i === 0) ctx.moveTo(x(t), yy);
    else ctx.lineTo(x(t), yy);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // actual
  ctx.strokeStyle = "#c45c26";
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((pt, i) => {
    const xx = x(pt.t);
    const yy = y(pt.temp);
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  });
  ctx.stroke();

  // labels
  ctx.fillStyle = "#6b5e4e";
  ctx.font = "11px system-ui";
  ctx.fillText(maxT.toFixed(0) + "°", 6, 16);
  ctx.fillText(minT.toFixed(0) + "°", 6, h - 28);
  ctx.fillText(maxTime.toFixed(0) + " s", w - 48, h - 8);
}

function capacitySafe(p, m, c) {
  if (m <= 0 || c <= 0) return 0;
  return p / (m * c);
}

function start() {
  if (running) {
    running = false;
    cancelAnimationFrame(animId);
    startBtn.textContent = "Continue";
    saveState();
    return;
  }
  running = true;
  if (points.length === 0) {
    startTime = performance.now();
    temp = Number(ambientEl.value);
    energy = 0;
    points = [{ t: 0, temp }];
  } else {
    startTime = performance.now() - points[points.length - 1].t * 1000;
  }
  lastTick = 0;
  startBtn.textContent = "Pause";
  animId = requestAnimationFrame(step);
}

function reset() {
  running = false;
  if (animId) cancelAnimationFrame(animId);
  temp = Number(ambientEl.value);
  energy = 0;
  points = [];
  startBtn.textContent = "Start heating";
  updateDisplay();
  drawChart();
  saveState();
}

function saveState() {
  const state = {
    material: materialEl.value,
    mass: massEl.value,
    power: powerEl.value,
    insulation: insulationEl.value,
    ambient: ambientEl.value,
    temp,
    points: points.slice(-200)
  };
  try { localStorage.setItem("lantern-thermo", JSON.stringify(state)); } catch (e) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem("lantern-thermo");
    if (!raw) return;
    const s = JSON.parse(raw);
    if (s.material) materialEl.value = s.material;
    if (s.mass) massEl.value = s.mass;
    if (s.power) powerEl.value = s.power;
    if (s.insulation) insulationEl.value = s.insulation;
    if (s.ambient) ambientEl.value = s.ambient;
    if (typeof s.temp === "number") temp = s.temp;
    if (Array.isArray(s.points)) points = s.points;
  } catch (e) {}
  updateLabels();
  updateDisplay();
  drawChart();
}

materialEl.addEventListener("change", () => { updateLabels(); if (!running) { temp = Number(ambientEl.value); updateDisplay(); } saveState(); });
massEl.addEventListener("input", updateLabels);
powerEl.addEventListener("input", updateLabels);
insulationEl.addEventListener("input", updateLabels);
ambientEl.addEventListener("input", () => {
  updateLabels();
  if (!running) { temp = Number(ambientEl.value); updateDisplay(); drawChart(); }
});
startBtn.addEventListener("click", start);
resetBtn.addEventListener("click", reset);

// resize canvas for crispness
function fitCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(400, rect.width - 20) * dpr;
  canvas.height = 280 * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawChart();
}
window.addEventListener("resize", fitCanvas);
fitCanvas();
loadState();
updateLabels();
