// 水滴大冒險：p5.js 2D UI + 3D 城鎮與水循環 Boss 冒險
const W = 800, H = 450, GX = [600, 1200, 1800], EX = 2400, LEN = 2600, PASS = 8;
const OWN = [{ c: '#8e5bd1', n: '雲朵老師', d: '易' }, { c: '#e8833a', n: '太陽伯伯', d: '中' }, { c: '#2f7dd1', n: '海洋姊姊', d: '難' }];
let rows, Q = [], A = [], parts = [], wrongs = [];
let tx = 1600, ty = 1200, tr = null;
let state = 'title', px = 80, score = 0, ai = 0, cur, hintOn = false, usedH = false, fbAt = 0, fbOk = false, pick = -1, flash = 0;
let S = 1, ox = 0, oy = 0, hero, owls, drop, AC;
let timeOfDay = 'day';
let musicPlaying = false, musicStep = 0, musicNextAt = 0;

const mx = () => (mouseX - ox) / S, my = () => (mouseY - oy) / S;
const inR = (x, y, w, h) => mx() > x && mx() < x + w && my() > y && my() < y + h;

function beep(f, d, t = 'sine', s = 0) {
  try {
    if (vol <= 0) return;
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), T = AC.currentTime + s;
    o.type = t; o.frequency.setValueAtTime(f, T); g.gain.setValueAtTime(0.4 * vol, T);
    g.gain.exponentialRampToValueAtTime(0.001, T + d);
    o.connect(g); g.connect(AC.destination); o.start(T); o.stop(T + d);
  } catch (e) {}
}
function startMusic() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state == 'suspended') AC.resume();
    if (vol <= 0) return;
    musicPlaying = true; musicNextAt = 0;
  } catch (e) {}
}
function stopMusic() { musicPlaying = false; musicNextAt = 0; }
function updateMusic() {
  if (!musicPlaying || vol <= 0 || millis() < musicNextAt) return;
  const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 783.99, 698.46];
  beep(melody[musicStep % melody.length], .34, 'triangle', 0);
  if (musicStep % 4 == 0) beep(melody[musicStep % melody.length] / 2, .42, 'sine', 0);
  musicStep++; musicNextAt = millis() + 420;
}

function preload() {
  rows = loadStrings('data/questions.csv', () => {}, () => { rows = null; });
  titleImg = loadImage('assets/夢想零用錢富翁遊戲封面.png', () => {}, () => { titleImg = null; });
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('sans-serif');
  if (rows && rows.length > 1) {
    Q = rows.slice(1).filter(r => r.trim()).map(r => {
      const c = r.trim().split(',');
      return { q: c[1], o: [c[2], c[3], c[4], c[5]], a: +c[6] - 1, d: c[7], h: c[8] };
    });
  }
  if (Q.length < 10) Q = WC_QUESTIONS.map((item, i) => ({ ...item, d: ['易', '中', '難'][i % 3] }));
  mkSprites();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function mkSprites() {
  let g = hero = createGraphics(64, 64); g.noStroke();
  g.fill(heroCol); g.rect(18, 30, 28, 26, 6); g.fill('#ffd7a8'); g.circle(32, 24, 24);
  g.fill('#d62f2f'); g.arc(32, 20, 28, 22, PI, TWO_PI); g.rect(14, 19, 36, 5, 2);
  g.fill(0); g.circle(27, 26, 3); g.circle(37, 26, 3);
  owls = OWN.map(o => {
    const g = createGraphics(64, 64); g.noStroke(); g.fill(o.c); g.ellipse(32, 36, 44, 48);
    g.triangle(14, 16, 24, 18, 16, 28); g.triangle(50, 16, 40, 18, 48, 28);
    g.fill(255); g.circle(24, 30, 16); g.circle(40, 30, 16); g.fill(0); g.circle(24, 31, 7); g.circle(40, 31, 7);
    g.fill('#ffb703'); g.triangle(28, 38, 36, 38, 32, 46); return g;
  });
  g = drop = createGraphics(64, 64); g.noStroke(); g.fill('#4fc3f7');
  g.triangle(32, 4, 14, 36, 50, 36); g.ellipse(32, 42, 38, 32);
  g.fill(255); g.circle(25, 40, 8); g.circle(39, 40, 8); g.fill(0); g.circle(25, 41, 4); g.circle(39, 41, 4);
}

function startGame() {
  inTown = false; px = 80; score = 0; wrongs = []; parts = []; hintOn = false;
  wcStartCampaign();
  A = [];
  ensureQuizSlots();
  state = 'story';
}

function ensureQuizSlots() {
  if (!Array.isArray(A) || A.length < OWN.length) {
    A = OWN.map(o => ({
      qs: wcShuffle(Q.filter(q => q.d == o.d).length ? Q.filter(q => q.d == o.d) : Q).slice(0, 2),
      n: 0
    }));
  }
}

function beginBossBattle() {
  wcCurQ = wcNextQuestion();
  hintOn = usedH = false; pick = -1; fbAt = 0;
  state = 'boss';
}

function answerBoss(i) {
  if (fbAt || !wcCurQ) return;
  pick = i; fbAt = millis(); fbOk = i == wcCurQ.a; wcFeedbackOk = fbOk; wcAnswered++;
  if (fbOk) {
    score += usedH ? 1 : 2; wcBossHp--;
    beep(660, .15); beep(880, .25, 'sine', .15);
    for (let k = 0; k < 45; k++) parts.push({ x: 400, y: 150, vx: random(-5, 5), vy: random(-8, -1), c: color(random(255), random(255), random(255)), l: 70 });
    wcFeedback = '擊中！' + wcCurQ.h;
  } else {
    wrongs.push({ q: wcCurQ.q, o: wcCurQ.o, a: wcCurQ.a });
    flash = 1; beep(140, .5, 'sawtooth');
    wcFeedback = '答錯了，正確：' + wcCurQ.o[wcCurQ.a];
  }
}

function advanceBossFlow() {
  fbAt = 0; pick = -1; hintOn = usedH = false;
  if (wcBossHp <= 0) {
    wcStoryMode = 'clear';
    if (wcStage < WC_STAGES.length - 1) {
      wcStage++;
      syncStageVisuals(wcStage);
    } else {
      wcEventCompleted = true;
      syncStageVisuals(2);
    }
    state = 'story';
    return;
  }
  if (wcCursor >= wcDeck.length) {
    finish();
    return;
  }
  wcCurQ = wcNextQuestion();
}

function startTownQuiz(i) {
  score = 0;
  ensureQuizSlots();
  const difficultyPool = Q.filter(q => q.d == OWN[i].d);
  const pool = wcShuffle(difficultyPool.length ? difficultyPool : Q);
  A[i] = { qs: pool.slice(0, 2), n: 0 };
  inTown = true; newQ(i);
}
function newQ(i) { ai = i; cur = A[i].qs[A[i].n]; hintOn = usedH = false; pick = -1; fbAt = 0; state = inTown ? 'tq' : 'quiz'; }
function next() { fbAt = 0; pick = -1; A[ai].n++; if (A[ai].n < 2) newQ(ai); else if (inTown) { inTown = false; gain = score * 5; coins += gain; toast = { t: 240, msg: '挑戰完成！獲得 ' + gain + ' 枚金幣' }; if (wcInPrologueQuiz) { wcInPrologueQuiz = false; wcPrologueIdx = 4; state = 'prologue'; } else { state = 'town'; } } else state = 'play'; }
function answer(i) {
  if (fbAt) return;
  pick = i; fbAt = millis(); fbOk = i == cur.a;
  if (fbOk) {
    score += usedH ? 1 : 2; beep(660, .15); beep(880, .25, 'sine', .15);
    for (let k = 0; k < 50; k++) parts.push({ x: 400, y: 200, vx: random(-5, 5), vy: random(-8, -1), c: color(random(255), random(255), random(255)), l: 70 });
  } else { wrongs.push(cur); flash = 1; beep(140, .5, 'sawtooth'); }
}
function finish() {
  state = 'end';
  gain = score * 5;
  coins += gain;
  if (wcStage == WC_STAGES.length - 1 && wcBossHp <= 0) {
    wcEventCompleted = true;
  }
  if (score >= PASS) { beep(523, .2); beep(659, .2, 'sine', .2); beep(784, .4, 'sine', .4); } else beep(200, .6, 'triangle');
}

function draw() {
  updateMusic();
  S = min(width / W, height / H); ox = (width - W * S) / 2; oy = (height - H * S) / 2;
  const t3 = ['town', 'title', 'settings', 'tq', 'prologue'].includes(state);
  if (typeof town3dShow === 'function') town3dShow(t3);
  if (typeof house3dShow === 'function') {
    if (state == 'in' && room == '小屋') house3dShow(true);
    else house3dShow(false);
  }
  t3 ? clear() : background(15);
  push(); translate(ox, oy); scale(S);
  if (state == 'town' && typeof town === 'function') town();
  else if (state == 'title' && typeof titleScr === 'function') titleScr();
  else if (state == 'settings' && typeof setScr === 'function') setScr();
  else if (state == 'prologue' && typeof prologueScr === 'function') prologueScr();
  else if (state == 'tq' && typeof render3D === 'function' && typeof quiz === 'function') { render3D(); quiz(); }
  else if (state == 'in' && typeof roomScr === 'function') { if (room == '小屋' && typeof renderHouse3D === 'function') renderHouse3D(); roomScr(); }
  else if (state == 'bet' && typeof betScr === 'function') betScr();
  else if (state == 'story' && typeof drawStageBackdrop === 'function' && typeof drawStoryScr === 'function') { drawStageBackdrop(wcStage); drawStoryScr(); }
  else if (state == 'boss' && typeof drawStageBackdrop === 'function' && typeof drawBossBattleScr === 'function') { drawStageBackdrop(wcStage); drawBossBattleScr(); }
  else if (state == 'end' && typeof endScr === 'function') endScr();
  else { world(); if (state == 'quiz') quiz(); }
  if (['town', 'in', 'bet'].includes(state) && typeof coinHUD === 'function') coinHUD();
  if (tr) { tr.t++; if (tr.t == 20 && tr.fn) tr.fn(); noStroke(); fill(0, 255 * (tr.t < 20 ? tr.t / 20 : (40 - tr.t) / 20)); rect(0, 0, W, H); if (tr.t >= 40) tr = null; }
  pop();
}

function drawStageBackdrop(st) {
  noStroke();
  if (st == 0) {
    background('#d97706'); fill('#f59e0b'); rect(0, 0, W, 270);
    fill('#b45309'); rect(0, 270, W, 180);
    stroke('#451a03'); strokeWeight(3);
    line(140, 270, 190, 390); line(580, 270, 520, 420); noStroke();
  } else if (st == 1) {
    background('#7dd3fc'); fill('#bae6fd'); rect(0, 0, W, 270);
    fill('#65a30d'); rect(0, 270, W, 180);
    fill('#38bdf8'); ellipse(220, 330, 160, 28); ellipse(610, 345, 130, 24);
  } else {
    background('#0ea5e9'); fill('#e0f2fe'); rect(0, 0, W, 270);
    fill('#22c55e'); rect(0, 270, W, 180);
    fill('#0284c7'); quad(330, 270, 470, 270, 560, 450, 290, 450);
  }
}

function drawStoryScr() {
  const s = WC_STAGES[wcStage];
  fill(15, 23, 42, 225); rect(60, 45, 680, 360, 20);
  fill('#38bdf8'); textAlign(CENTER, CENTER); textSize(30);
  text(wcStoryMode == 'clear' ? '階段突破！' : s.mapTitle, 400, 92);
  fill(255); textSize(20); textLeading(32);
  text(wcStoryMode == 'clear' ? s.clearText : s.intro, 96, 135, 608, 175);
  const isFinalClear = wcStoryMode == 'clear' && wcStage == WC_STAGES.length - 1 && wcBossHp <= 0;
  btn(250, 332, 300, 52, isFinalClear ? '完成特展並結算' : '迎戰 ' + s.bossName, '#e8833a');
}

function drawFittingText(str, x, y, w, h, maxSize, minSize, alignH) {
  let sz = maxSize;
  textAlign(alignH || CENTER, CENTER);
  textWrap(WORD);
  while (sz > minSize) {
    textSize(sz);
    const lines = Math.max(1, Math.ceil(textWidth(str) / max(1, w - 16)));
    if (lines * sz * 1.28 <= h - 8) break;
    sz -= 1;
  }
  textSize(sz);
  textLeading(sz * 1.24);
  text(str, x, y, w, h);
}

function drawBossBattleScr() {
  const s = WC_STAGES[wcStage];
  fill(15, 23, 42, 200); rect(20, 10, 760, 36, 10);
  fill(255); textAlign(LEFT, CENTER); textSize(15);
  text(s.mapTitle + '｜Boss：' + s.bossName + '（HP ' + max(0, wcBossHp) + '/' + s.hp + '）', 34, 28);
  textAlign(RIGHT, CENTER); text('得分 ' + score + '｜已抽 ' + wcCursor + '/' + wcDeck.length, 766, 28);

  push(); translate(400, 94 + sin(frameCount * .08) * 5);
  fill(s.bossColor); ellipse(0, 0, 100, 66);
  fill(255); circle(-18, -5, 16); circle(18, -5, 16);
  fill(15); circle(-17, -4, 7); circle(17, -4, 7);
  pop();

  for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .3; p.l--; fill(p.c); rect(p.x, p.y, 8, 8); }
  parts = parts.filter(p => p.l > 0);

  // 白色主框：題目、2x2 選項、底部提示與回饋都限制在框內
  fill(255, 255, 255, 248); rect(36, 138, 728, 298, 18);
  fill(25);
  drawFittingText(wcCurQ ? wcCurQ.q : '', 56, 148, 688, 62, 21, 15, CENTER);

  for (let i = 0; i < 4; i++) {
    const x = 56 + i % 2 * 350, y = 216 + floor(i / 2) * 64;
    let c = color(226, 238, 255);
    if (fbAt) { if (i == wcCurQ.a) c = color(134, 239, 172); else if (i == pick) c = color(252, 165, 165); }
    else if (inR(x, y, 338, 54)) c = color(186, 230, 253);
    fill(c); rect(x, y, 338, 54, 10);
    fill(20);
    drawFittingText((i + 1) + '. ' + wcCurQ.o[i], x + 8, y + 4, 322, 46, 18, 13, CENTER);
  }

  btn(56, 352, 145, 42, '💧 提示', '#0284c7');
  if (hintOn && wcCurQ) {
    fill(45);
    drawFittingText(wcCurQ.h, 212, 350, 245, 46, 15, 12, LEFT);
  }
  if (fbAt) {
    fill(wcFeedbackOk ? '#15803d' : '#b91c1c');
    drawFittingText(wcFeedback, 466, 350, 286, 46, 15, 12, RIGHT);
    if (millis() - fbAt > 1400) advanceBossFlow();
  }
}

function btn(x, y, w, h, label, col) {
  noStroke(); fill(col); rect(x, y, w, h, 14); fill(255); textAlign(CENTER, CENTER); textSize(22); text(label, x + w / 2, y + h / 2);
}

function world() {
  ensureQuizSlots();
  const t = constrain(px / EX, 0, 1), m = color('#8fd3ff'), d = color('#ff9f5a'), n = color('#1c2a5a');
  noStroke(); fill(t < .5 ? lerpColor(m, d, t * 2) : lerpColor(d, n, t * 2 - 1)); rect(0, 0, W, H);
  const cam = constrain(px - 250, 0, LEN - W);
  fill(80, 170, 90); rect(0, 360, W, 90); fill(120, 90, 60); rect(0, 400, W, 50);
  let v = 0;
  if (state == 'play') {
    if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || (mouseIsPressed && inR(20, 365, 80, 70))) v = -4;
    if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || (mouseIsPressed && inR(110, 365, 80, 70))) v = 4;
    px = constrain(px + v, 40, EX);
    for (let i = 0; i < 3; i++) if (A[i] && A[i].n < 2 && px > GX[i] - 130) { newQ(i); break; }
    if (px >= EX - 10) finish();
  }
  for (let i = 0; i < 3; i++) if (A[i] && A[i].n < 2) image(owls[i], GX[i] - cam - 32, 300, 64, 64);
  image(hero, px - cam - 32, 300 + (v ? sin(frameCount * .5) * 3 : 0), 64, 64);
  fill(0, 90); rect(10, 10, 170, 34, 10); fill(255); textSize(20); textAlign(LEFT, CENTER); text('得分 ' + score + ' / 12', 22, 27);
}

function quiz() {
  stroke(0, 60); fill(255, 255, 255, 242); rect(40, 30, 720, 390, 20); noStroke();
  fill(40); drawFittingText(OWN[ai].n + '：' + cur.q, 60, 46, 680, 104, 24, 16, CENTER);
  for (let i = 0; i < 4; i++) {
    const x = 60 + i % 2 * 350, y = 170 + floor(i / 2) * 75; let c = color(230, 240, 255);
    if (fbAt) { if (i == cur.a) c = color(120, 220, 130); else if (i == pick) c = color(250, 120, 120); } else if (inR(x, y, 330, 62)) c = color(200, 225, 255);
    fill(c); rect(x, y, 330, 62, 12); fill(30);
    drawFittingText((i + 1) + '. ' + cur.o[i], x + 10, y + 6, 310, 50, 20, 14, CENTER);
  }
  btn(60, 330, 200, 44, '💧 請水滴博士', '#4fc3f7');
  if (hintOn) { image(drop, 270, 326, 48, 48); fill(40); drawFittingText(cur.h, 325, 330, 420, 44, 18, 13, LEFT); }
  if (fbAt) {
    fill(fbOk ? '#1b8a3a' : '#c62828');
    drawFittingText(fbOk ? '答對了！' : '答錯了…正確答案是「' + cur.o[cur.a] + '」', 60, 382, 680, 32, 20, 14, CENTER);
    if (millis() - fbAt > 1600) next();
  }
}

function endScr() {
  const ok = score >= PASS;
  noStroke(); fill(ok ? '#ffe9a8' : '#cfd8dc'); rect(0, 0, W, H); fill(40); textAlign(CENTER, CENTER);
  textSize(38); text(ok ? '🌧️ 雨回來了！全村歡呼！' : '雲朵還沒回來…', 400, 66);
  textSize(22); text('得分 ' + score + ' 已答 ' + wcAnswered + ' 題（不重複）', 400, 118);
  textSize(18); text(wrongs.length ? '答錯的題目：' : '全部答對，太厲害了！', 400, 164);
  wrongs.slice(0, 4).forEach((q, i) => drawFittingText('・' + q.q + ' → ' + q.o[q.a], 50, 192 + i * 32, 700, 30, 16, 12, CENTER));
  const bonusNote = (wcEventCompleted && !wcEventClaimed) ? ' （回教學樓門口可再領 ' + WC_EVENT_BONUS + ' 活動金幣！）' : '';
  drawFittingText('🪙 獲得 ' + gain + ' 枚金幣（共 ' + coins + '）' + bonusNote, 50, 316, 700, 30, 17, 13, CENTER);
  btn(170, 354, 220, 56, '再玩一次', '#e8833a'); btn(410, 354, 220, 56, '返回小鎮', '#2f7dd1');
}

let dragOK = false;
function mouseWheel(e) { if (['town', 'title', 'settings'].includes(state)) camD = constrain(camD + e.delta * .01, 4, 30); return false; }
function mouseDragged() { if (state == 'town' && dragOK && mouseButton == LEFT) { camYaw -= movedX * .008; camPit = constrain(camPit + movedY * .006, .15, 1.35); } return false; }
function mousePressed() {
  dragOK = state == 'town' && !(inR(20, 285, 195, 135) || inR(690, 355, 90, 70));
  if (tr) return false;
  if (state == 'title') {
    if (inR(224, 394, 166, 36)) {
      startMusic(); tr = null; tx = DOOR.x; ty = DOOR.y; camYaw = 0;
      wcPrologueIdx = 0;
      wcInPrologueQuiz = false;
      state = 'prologue';
    } else if (inR(410, 394, 166, 36)) {
      startMusic(); state = 'settings';
    }
  }
  else if (state == 'prologue') prologueClick();
  else if (state == 'settings') setClick();
  else if (state == 'in') roomClick();
  else if (state == 'bet') betClick();
  else if (state == 'story') {
    if (inR(250, 332, 300, 52)) {
      if (wcStoryMode == 'clear' && wcStage == WC_STAGES.length - 1 && wcBossHp <= 0) finish();
      else {
        wcBossHp = WC_STAGES[wcStage].hp;
        wcStoryMode = 'intro';
        beginBossBattle();
      }
    }
  }
  else if (state == 'boss') {
    for (let i = 0; i < 4; i++) {
      const x = 56 + i % 2 * 350, y = 216 + floor(i / 2) * 64;
      if (inR(x, y, 338, 54)) answerBoss(i);
    }
    if (inR(56, 352, 145, 42) && !fbAt) { hintOn = usedH = true; }
  }
  else if (state == 'town') {
    if (inR(690, 355, 90, 70)) tryEnter();
    else if (inR(440, 10, 130, 34)) toggleTimeOfDay();
  }
  else if (state == 'end' && inR(170, 354, 220, 56)) startGame();
  else if (state == 'end' && inR(410, 354, 220, 56)) go(() => { state = 'town'; tx = DOOR.x; ty = DOOR.y + 30; });
  else if (state == 'quiz' || state == 'tq') {
    for (let i = 0; i < 4; i++) if (inR(60 + i % 2 * 350, 170 + floor(i / 2) * 75, 330, 62)) answer(i);
    if (inR(60, 330, 200, 44) && !fbAt) { hintOn = usedH = true; }
  }
  return false;
}
function keyPressed() {
  if (state == 'end' && (key == ' ' || keyCode == ENTER)) startGame();
  else if (state == 'town' && (key == 'n' || key == 'N')) toggleTimeOfDay();
  else if (state == 'town' && (key == 'f' || key == 'F')) tryEnter();
  else if (state == 'boss' && '1234'.includes(key)) answerBoss(+key - 1);
  else if (state == 'in' && room == '小屋') {
    if (keyCode == LEFT_ARROW) housePlayer.x = constrain(housePlayer.x - .5, -7.5, 7.5);
    else if (keyCode == RIGHT_ARROW) housePlayer.x = constrain(housePlayer.x + .5, -7.5, 7.5);
    else if (keyCode == UP_ARROW) housePlayer.z = constrain(housePlayer.z - .5, -7.5, 7.5);
    else if (keyCode == DOWN_ARROW) housePlayer.z = constrain(housePlayer.z + .5, -7.5, 7.5);
    else if (key == 'a' || key == 'A') moveSelectedFurniture(-.5, 0);
    else if (key == 'd' || key == 'D') moveSelectedFurniture(.5, 0);
    else if (key == 'w' || key == 'W') moveSelectedFurniture(0, -.5);
    else if (key == 's' || key == 'S') moveSelectedFurniture(0, .5);
  }
  else if (state == 'town' && !tr) {
    let dx = 0, dy = 0;
    if (keyCode == LEFT_ARROW || key == 'a' || key == 'A') dx = -8;
    else if (keyCode == RIGHT_ARROW || key == 'd' || key == 'D') dx = 8;
    else if (keyCode == UP_ARROW || key == 'w' || key == 'W') dy = -8;
    else if (keyCode == DOWN_ARROW || key == 's' || key == 'S') dy = 8;
    if (dx && !hit(tx + dx, ty)) tx = constrain(tx + dx, 20, TW - 20);
    if (dy && !hit(tx, ty + dy)) ty = constrain(ty + dy, 60, TH - 10);
  }
  else if (state == 'quiz' || state == 'tq') { if ('1234'.includes(key)) answer(+key - 1); if ((key == 'h' || key == 'H') && !fbAt) hintOn = usedH = true; }
}

// ===== 小鎮（開場）=====
const TW = 3200, TH = 2400, DOOR = { x: 1600, y: 1200 };
const NAMED = [
  { x: 900, y: 300, w: 500, h: 300, c: '#b0463a', n: '教學樓' },
  { x: 700, y: 1120, w: 400, h: 260, c: '#e57373', n: '小屋' },
  { x: 2100, y: 1120, w: 400, h: 260, c: '#64b5f6', n: '商店' },
  { x: 700, y: 1820, w: 420, h: 280, c: '#ffd54f', n: '圖書館' },
  { x: 2100, y: 1820, w: 360, h: 280, c: '#81c784', n: '花店' }
];
const BLD = [...NAMED];
const ROADS = [
  { x: 0, y: 820, w: 3200, h: 140, level: 'arterial' },
  { x: 0, y: 1520, w: 3200, h: 140, level: 'arterial' },
  { x: 0, y: 2180, w: 3200, h: 120, level: 'arterial' },
  { x: 1560, y: 0, w: 160, h: 2400, level: 'arterial' },
  { x: 520, y: 0, w: 90, h: 2400, level: 'secondary' },
  { x: 2670, y: 0, w: 90, h: 2400, level: 'secondary' }
];
const ASK = [
  { x: 1600, y: 1020, n: '雲朵老師', c: '#8e5bd1' },
  { x: 2700, y: 2060, n: '太陽伯伯', c: '#e8833a' },
  { x: 950, y: 2080, n: '海洋姊姊', c: '#2f7dd1' }
];
const onRoad = (x, y, m) => ROADS.some(r => x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m);
const TREES = [];
for (let i = 0; i < 260; i++) { const x = (i * 397 + 123) % (TW - 100) + 50, y = (i * 613 + 71) % (TH - 100) + 50; if (!onRoad(x, y, 50) && !BLD.some(b => x > b.x - 60 && x < b.x + b.w + 60 && y > b.y - 60 && y < b.y + b.h + 60) && !ASK.some(a => Math.hypot(x - a.x, y - a.y) < 80)) TREES.push([x, y]); }
const doorOf = b => ({ x: b.x + b.w / 2, y: b.y + b.h + 15 });
const nearAsk = () => ASK.find(a => Math.hypot(tx - a.x, ty - a.y) < 80);
const nearB = () => BLD.find(b => b.n && Math.hypot(tx - doorOf(b).x, ty - doorOf(b).y) < 70);
const nearDoor = () => nearB() || nearAsk();
function go(fn) { if (!tr) tr = { t: 0, fn }; }
function tryEnter() {
  if (state != 'town' || tr) return;
  const b = nearB(), a = nearAsk();
  if (b) {
    go(() => {
      curB = b;
      if (b.n == '教學樓') {
        if (wcEventCompleted && !wcEventClaimed) {
          wcEventClaimed = true;
          coins += WC_EVENT_BONUS;
          toast = { t: 260, msg: '水循環特展獎勵領取！+' + WC_EVENT_BONUS + ' 金幣' };
        }
        startGame();
      } else {
        enterRoom(b.n);
      }
    });
  } else if (a) {
    go(() => startTownQuiz(ASK.indexOf(a)));
  }
}
const hit = (x, y) => BLD.some(b => x > b.x - 8 && x < b.x + b.w + 8 && y > b.y && y < b.y + b.h);
function town() {
  const P = mouseIsPressed;
  if (!tr) {
    let f = 0, rr = 0;
    if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || (P && inR(20, 355, 60, 60))) rr -= 1;
    if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || (P && inR(150, 355, 60, 60))) rr += 1;
    if (keyIsDown(UP_ARROW) || keyIsDown(87) || (P && inR(85, 290, 60, 60))) f += 1;
    if (keyIsDown(DOWN_ARROW) || keyIsDown(83) || (P && inR(85, 355, 60, 60))) f -= 1;
    const dx = 3 * (-f * Math.sin(camYaw) + rr * Math.cos(camYaw)), dy = 3 * (-f * Math.cos(camYaw) - rr * Math.sin(camYaw));
    if (!hit(tx + dx, ty)) tx = constrain(tx + dx, 20, TW - 20);
    if (!hit(tx, ty + dy)) ty = constrain(ty + dy, 60, TH - 10);
  }
  render3D();
  // 大主線引導條（引導前往教學樓參加活動／領取獎勵）
  fill(15, 23, 42, 205); rect(10, 48, 560, 30, 8);
  fill('#fde047'); textSize(14); textAlign(LEFT, CENTER);
  text(wcQuestBannerText(), 20, 63);

  const bNear = nearB(), aNear = nearAsk();
  const hint = bNear
    ? (bNear.n == '教學樓' && wcEventCompleted && !wcEventClaimed ? '按 F 領取 ' + WC_EVENT_BONUS + ' 金幣並再挑戰' : '按 F 進入' + bNear.n)
    : (aNear ? '按 F 向' + aNear.n + '挑戰' : '');
  if (hint) { fill(255, 255, 255, 235); rect(240, 86, 320, 36, 10); fill(30); textSize(18); textAlign(CENTER, CENTER); text(hint, 400, 104); }
  fill(0, 110); rect(10, 10, 420, 30, 8); fill(255); textSize(15); textAlign(LEFT, CENTER); text('WASD／方向鍵移動 滾輪縮放 按住左鍵轉視角 門口按 F', 20, 25);
  btn(440, 10, 130, 34, timeOfDay == 'day' ? '🌇 切換黃昏' : '🌞 切換早上', timeOfDay == 'day' ? '#e8833a' : '#78609c');
  fill(255, 255, 255, 120); rect(20, 355, 60, 60, 12); rect(150, 355, 60, 60, 12); rect(85, 290, 60, 60, 12); rect(85, 355, 60, 60, 12);
  fill(40); textSize(26); textAlign(CENTER, CENTER); text('◀', 50, 385); text('▶', 180, 385); text('▲', 115, 320); text('▼', 115, 385);
  if (nearDoor()) { fill('#e8833a'); rect(690, 355, 90, 70, 14); fill(255); textSize(22); text('F 進入', 735, 390); }
}