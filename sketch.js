// Langton's Ant with p5.js
// 白マス: 右に90°回転 / 黒マス: 左に90°回転 → マスの色を反転 → 1歩前進

const CELL = 4; // 1マスのピクセルサイズ
const COLS = 200;
const ROWS = 150;

// 方向: 0=上, 1=右, 2=下, 3=左
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

const COLOR_WHITE = [255, 255, 255];
const COLOR_BLACK = [30, 30, 30];
const COLOR_ANT = [230, 60, 40];

let grid;        // Uint8Array: 0=白, 1=黒
let ant;         // { x, y, dir }
let steps = 0;
let running = false;
let prevAnt = null;
let finished = false;

let statusEl;
let playBtn, stepBtn, resetBtn, speedSlider, speedLabel, stepCountEl;

function setup() {
  const c = createCanvas(COLS * CELL, ROWS * CELL);
  c.parent('canvas-holder');
  pixelDensity(1);
  noStroke();
  frameRate(60);

  playBtn = document.getElementById('playBtn');
  stepBtn = document.getElementById('stepBtn');
  resetBtn = document.getElementById('resetBtn');
  speedSlider = document.getElementById('speed');
  speedLabel = document.getElementById('speedLabel');
  stepCountEl = document.getElementById('stepCount');
  statusEl = document.getElementById('status');

  playBtn.addEventListener('click', togglePlay);
  stepBtn.addEventListener('click', () => { if (!running && !finished) { stepAnt(); render(); } });
  resetBtn.addEventListener('click', resetWorld);
  speedSlider.addEventListener('input', updateSpeedLabel);

  // キーボード: Space=再生/停止, R=リセット
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    if (e.key === 'r' || e.key === 'R') resetWorld();
  });

  updateSpeedLabel();
  resetWorld();
}

// スライダーの値がそのまま「1秒あたりのステップ数」(1〜1,000)
function stepsPerSecond() {
  return Number(speedSlider.value);
}

function updateSpeedLabel() {
  speedLabel.textContent = `${stepsPerSecond().toLocaleString()} 歩/秒`;
}

let stepAccumulator = 0;

function draw() {
  if (!running) return;

  // 経過時間に応じたステップ数を実行（低速時は数フレームに1歩）
  stepAccumulator += stepsPerSecond() * (deltaTime / 1000);
  // タブ復帰時などの大きな飛びを抑える
  stepAccumulator = Math.min(stepAccumulator, 100000);
  const n = Math.floor(stepAccumulator);
  stepAccumulator -= n;

  for (let i = 0; i < n && !finished; i++) stepAnt();
  render();
}

function stepAnt() {
  const idx = ant.y * COLS + ant.x;
  const cell = grid[idx];

  // 回転
  ant.dir = cell === 0 ? (ant.dir + 1) % 4 : (ant.dir + 3) % 4;
  // 色反転
  grid[idx] = 1 - cell;
  drawCell(ant.x, ant.y);
  // 前進
  ant.x += DX[ant.dir];
  ant.y += DY[ant.dir];
  steps++;

  // 盤面の外に出たら終了
  if (ant.x < 0 || ant.x >= COLS || ant.y < 0 || ant.y >= ROWS) finish();
}

function drawCell(x, y) {
  fill(grid[y * COLS + x] ? COLOR_BLACK : COLOR_WHITE);
  rect(x * CELL, y * CELL, CELL, CELL);
}

// 変化したマスは stepAnt 内で描画済み。ここではアリの表示とカウンタだけ更新する
function render() {
  if (prevAnt) drawCell(prevAnt.x, prevAnt.y);
  prevAnt = null;
  stepCountEl.textContent = steps.toLocaleString();
  if (finished) return; // アリは盤面の外
  fill(COLOR_ANT);
  rect(ant.x * CELL, ant.y * CELL, CELL, CELL);
  prevAnt = { x: ant.x, y: ant.y };
}

function finish() {
  finished = true;
  running = false;
  playBtn.textContent = '▶ 再生';
  playBtn.disabled = true;
  stepBtn.disabled = true;
  statusEl.textContent = 'アリが盤面の外に出ました。リセットで最初から。';
}

function togglePlay() {
  if (finished) return;
  running = !running;
  stepAccumulator = 0;
  playBtn.textContent = running ? '⏸ 停止' : '▶ 再生';
  stepBtn.disabled = running;
}

function resetWorld() {
  grid = new Uint8Array(COLS * ROWS);
  ant = { x: Math.floor(COLS / 2), y: Math.floor(ROWS / 2), dir: 0 };
  steps = 0;
  prevAnt = null;
  stepAccumulator = 0;
  finished = false;
  running = false;
  playBtn.textContent = '▶ 再生';
  playBtn.disabled = false;
  stepBtn.disabled = false;
  statusEl.textContent = '';
  background(COLOR_WHITE);
  render();
}

// 停止中にクリックでマスを反転（初期パターンを作れる）
function mousePressed() {
  if (running || finished) return;
  if (mouseX < 0 || mouseY < 0 || mouseX >= width || mouseY >= height) return;
  const x = Math.floor(mouseX / CELL);
  const y = Math.floor(mouseY / CELL);
  grid[y * COLS + x] ^= 1;
  drawCell(x, y);
  render();
}
