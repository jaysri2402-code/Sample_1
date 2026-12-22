/**
 * Luthier Astrolabe
 * Initial 2D HTML5 Canvas Foundation
 *
 * Organized into:
 * 1. Game Configuration
 * 2. State Objects (Main Game, Player, Level)
 * 3. Environment & Asset Generators
 * 4. Input & Responsive Canvas Setup
 * 5. Update Functions
 * 6. Render Functions (Background, Workshop, UI, Screens)
 * 7. Main Animation Loop (requestAnimationFrame)
 */

// ============================================================================
// 1. GAME CONFIGURATION
// ============================================================================
const CONFIG = {
  title: 'LUTHIER ASTROLABE',
  subtitle: 'Where Celestial Geometry Meets Acoustic Craft',
  starCount: 160,
  dustMoteCount: 38,
  fonts: {
    display: '"Cinzel", Georgia, serif',
    body: '"Cormorant Garamond", Georgia, serif',
    ui: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  palette: {
    skyTop: '#050814',
    skyMid: '#0b132b',
    skyBottom: '#162244',
    starlight: '#f4f1de',
    moonlight: '#e8e2c8',
    woodDark: '#23140c',
    woodMid: '#3c2315',
    woodLight: '#5c3822',
    woodHighlight: '#7c4d30',
    brassDark: '#6b4f1d',
    brassMid: '#b58932',
    brassLight: '#e6c265',
    brassGlow: 'rgba(230, 194, 101, 0.35)',
    candleCore: '#fff3c4',
    candleGlow: 'rgba(255, 179, 71, 0.22)',
    textPrimary: '#f5ebd6',
    textSecondary: '#cbb994',
    panelBg: 'rgba(10, 14, 28, 0.84)',
    panelBorder: 'rgba(212, 175, 55, 0.45)',
  },
  playerSpeed: 240,
};

// ============================================================================
// 2. STATE OBJECTS
// ============================================================================
const gameState = {
  screen: 'title', // 'title' | 'instructions' | 'playing'
  width: 0,
  height: 0,
  dpr: 1,
  time: 0,
  lastFrameTime: 0,
  deltaTime: 0,
  hoveredButton: null,
  mouse: {
    x: 0,
    y: 0,
    isDown: false,
  },
  keys: {},
};

const playerState = {
  name: 'Apprentice',
  x: 0,
  y: 0,
  radius: 16,
  score: 0,
  resonance: 100,
  activeTool: 'Tuning Fork',
  unlockedLevels: 1,
};

const levelState = {
  currentLevel: 1,
  levelName: 'The Midnight Workshop',
  isPaused: false,
  completedObjectives: 0,
  totalObjectives: 3,
  ambientMood: 'serene',
};

// ============================================================================
// 3. ENVIRONMENT & ASSET GENERATORS
// ============================================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let stars = [];
let dustMotes = [];
let uiButtons = [];

function createStars(count) {
  const generated = [];
  for (let i = 0; i < count; i++) {
    generated.push({
      xNorm: Math.random(),
      yNorm: Math.random() * 0.65,
      size: 0.7 + Math.random() * 1.9,
      twinkleSpeed: 0.8 + Math.random() * 2.2,
      twinklePhase: Math.random() * Math.PI * 2,
      alphaBase: 0.35 + Math.random() * 0.6,
    });
  }
  return generated;
}

function createDustMotes(count) {
  const generated = [];
  for (let i = 0; i < count; i++) {
    generated.push({
      xNorm: Math.random(),
      yNorm: 0.25 + Math.random() * 0.7,
      radius: 0.8 + Math.random() * 1.8,
      speedY: -0.008 - Math.random() * 0.014,
      driftPhase: Math.random() * Math.PI * 2,
      alpha: 0.15 + Math.random() * 0.35,
    });
  }
  return generated;
}

function initEnvironment() {
  stars = createStars(CONFIG.starCount);
  dustMotes = createDustMotes(CONFIG.dustMoteCount);
}

// ============================================================================
// 4. INPUT & RESPONSIVE CANVAS SETUP
// ============================================================================
function resizeCanvas() {
  gameState.dpr = Math.min(window.devicePixelRatio || 1, 2);
  gameState.width = window.innerWidth;
  gameState.height = window.innerHeight;

  canvas.width = Math.floor(gameState.width * gameState.dpr);
  canvas.height = Math.floor(gameState.height * gameState.dpr);
  ctx.setTransform(gameState.dpr, 0, 0, gameState.dpr, 0, 0);

  if (playerState.x === 0 && playerState.y === 0) {
    playerState.x = gameState.width * 0.5;
    playerState.y = gameState.height * 0.78;
  } else {
    playerState.x = Math.min(Math.max(playerState.x, 40), gameState.width - 40);
    playerState.y = Math.min(Math.max(playerState.y, gameState.height * 0.58), gameState.height - 40);
  }
}

function isPointInRect(px, py, rect) {
  return (
    px >= rect.x &&
    px <= rect.x + rect.w &&
    py >= rect.y &&
    py <= rect.y + rect.h
  );
}

function handleMouseMove(event) {
  const rect = canvas.getBoundingClientRect();
  gameState.mouse.x = event.clientX - rect.left;
  gameState.mouse.y = event.clientY - rect.top;

  let hovered = null;
  for (const btn of uiButtons) {
    if (isPointInRect(gameState.mouse.x, gameState.mouse.y, btn)) {
      hovered = btn.id;
      break;
    }
  }
  gameState.hoveredButton = hovered;
  canvas.style.cursor = hovered ? 'pointer' : 'default';
}

function handleMouseDown() {
  gameState.mouse.isDown = true;
  for (const btn of uiButtons) {
    if (isPointInRect(gameState.mouse.x, gameState.mouse.y, btn)) {
      btn.onClick();
      break;
    }
  }
}

function handleMouseUp() {
  gameState.mouse.isDown = false;
}

function handleKeyDown(event) {
  gameState.keys[event.code] = true;

  if (event.code === 'Escape') {
    if (gameState.screen === 'instructions' || gameState.screen === 'playing') {
      setScreen('title');
    }
  }
}

function handleKeyUp(event) {
  gameState.keys[event.code] = false;
}

function setScreen(nextScreen) {
  gameState.screen = nextScreen;
  gameState.hoveredButton = null;
  canvas.style.cursor = 'default';

  if (nextScreen === 'playing') {
    playerState.x = gameState.width * 0.5;
    playerState.y = gameState.height * 0.78;
  }
}

function setupEventListeners() {
  window.addEventListener('resize', resizeCanvas);
  canvas.addEventListener('mousemove', handleMouseMove);
  canvas.addEventListener('mousedown', handleMouseDown);
  window.addEventListener('mouseup', handleMouseUp);
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
}

// ============================================================================
// 5. UPDATE FUNCTIONS
// ============================================================================
function updateDustMotes(dt) {
  for (const mote of dustMotes) {
    mote.yNorm += mote.speedY * dt;
    mote.driftPhase += dt * 1.1;
    mote.xNorm += Math.sin(mote.driftPhase) * 0.004 * dt;

    if (mote.yNorm < 0.2) {
      mote.yNorm = 0.95;
      mote.xNorm = Math.random();
    }
  }
}

function updatePlayer(dt) {
  if (gameState.screen !== 'playing' || levelState.isPaused) return;

  let dx = 0;
  let dy = 0;

  if (gameState.keys['KeyA'] || gameState.keys['ArrowLeft']) dx -= 1;
  if (gameState.keys['KeyD'] || gameState.keys['ArrowRight']) dx += 1;
  if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) dy -= 1;
  if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) dy += 1;

  if (dx !== 0 || dy !== 0) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;

    playerState.x += dx * CONFIG.playerSpeed * dt;
    playerState.y += dy * CONFIG.playerSpeed * dt;

    const minY = gameState.height * 0.58;
    const maxY = gameState.height - 36;
    playerState.x = Math.min(Math.max(playerState.x, 36), gameState.width - 36);
    playerState.y = Math.min(Math.max(playerState.y, minY), maxY);
  }
}

function update(dt) {
  gameState.time += dt;
  updateDustMotes(dt);
  updatePlayer(dt);
}

// ============================================================================
// 6. RENDER FUNCTIONS
// ============================================================================
function renderStarrySky(w, h) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  skyGrad.addColorStop(0, CONFIG.palette.skyTop);
  skyGrad.addColorStop(0.55, CONFIG.palette.skyMid);
  skyGrad.addColorStop(1, CONFIG.palette.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle celestial nebula glow
  const nebula = ctx.createRadialGradient(w * 0.72, h * 0.24, 10, w * 0.72, h * 0.24, w * 0.36);
  nebula.addColorStop(0, 'rgba(68, 96, 168, 0.22)');
  nebula.addColorStop(0.6, 'rgba(34, 52, 104, 0.08)');
  nebula.addColorStop(1, 'rgba(5, 8, 20, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, w, h * 0.7);

  // Twinkling stars
  for (const star of stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(gameState.time * star.twinkleSpeed + star.twinklePhase);
    ctx.globalAlpha = star.alphaBase * twinkle;
    ctx.fillStyle = CONFIG.palette.starlight;
    ctx.beginPath();
    ctx.arc(star.xNorm * w, star.yNorm * h, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Crescent moon
  const moonX = w * 0.82;
  const moonY = h * 0.16;
  const moonR = Math.min(w, h) * 0.042;
  ctx.save();
  ctx.fillStyle = CONFIG.palette.moonlight;
  ctx.shadowColor = 'rgba(232, 226, 200, 0.45)';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = CONFIG.palette.skyTop;
  ctx.beginPath();
  ctx.arc(moonX + moonR * 0.38, moonY - moonR * 0.16, moonR * 0.88, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderWorkshopArchitecture(w, h) {
  // Side workshop walls framing the starry night window
  const wallGradLeft = ctx.createLinearGradient(0, 0, w * 0.22, 0);
  wallGradLeft.addColorStop(0, '#130c08');
  wallGradLeft.addColorStop(1, 'rgba(19, 12, 8, 0)');
  ctx.fillStyle = wallGradLeft;
  ctx.fillRect(0, 0, w * 0.22, h);

  const wallGradRight = ctx.createLinearGradient(w * 0.78, 0, w, 0);
  wallGradRight.addColorStop(0, 'rgba(19, 12, 8, 0)');
  wallGradRight.addColorStop(1, '#130c08');
  ctx.fillStyle = wallGradRight;
  ctx.fillRect(w * 0.78, 0, w * 0.22, h);

  // Arched window mullions
  ctx.strokeStyle = 'rgba(35, 20, 12, 0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0);
  ctx.lineTo(w * 0.5, h * 0.62);
  ctx.moveTo(w * 0.22, h * 0.34);
  ctx.lineTo(w * 0.78, h * 0.34);
  ctx.stroke();

  // Workshop wooden floor
  const floorY = h * 0.62;
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#1a0f09');
  floorGrad.addColorStop(1, '#0d0704');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);
}

function renderWoodenBench(x, y, width, height) {
  // Bench shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x + 8, y + height - 6, width - 16, 14);

  // Bench legs
  ctx.fillStyle = CONFIG.palette.woodDark;
  ctx.fillRect(x + 18, y + 18, 16, height - 18);
  ctx.fillRect(x + width - 34, y + 18, 16, height - 18);

  // Benchtop
  const topGrad = ctx.createLinearGradient(x, y, x, y + 22);
  topGrad.addColorStop(0, CONFIG.palette.woodHighlight);
  topGrad.addColorStop(0.35, CONFIG.palette.woodLight);
  topGrad.addColorStop(1, CONFIG.palette.woodMid);
  ctx.fillStyle = topGrad;
  ctx.fillRect(x, y, width, 22);

  // Subtle wood grain lines
  ctx.strokeStyle = 'rgba(35, 20, 12, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 6, y + i * 5.5);
    ctx.lineTo(x + width - 6, y + i * 5.5);
    ctx.stroke();
  }
}

function renderAstrolabe(cx, cy, radius, rotationSpeed) {
  ctx.save();
  ctx.translate(cx, cy);

  // Warm brass aura
  const glow = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.4);
  glow.addColorStop(0, CONFIG.palette.brassGlow);
  glow.addColorStop(1, 'rgba(230, 194, 101, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Outer brass ring
  ctx.strokeStyle = CONFIG.palette.brassMid;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Degree ticks
  ctx.strokeStyle = CONFIG.palette.brassLight;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const inner = i % 2 === 0 ? radius * 0.86 : radius * 0.91;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    ctx.stroke();
  }

  // Rotating inner rete ring
  ctx.save();
  ctx.rotate(gameState.time * rotationSpeed);
  ctx.strokeStyle = CONFIG.palette.brassLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  // Celestial crosshairs
  ctx.beginPath();
  ctx.moveTo(-radius * 0.68, 0);
  ctx.lineTo(radius * 0.68, 0);
  ctx.moveTo(0, -radius * 0.68);
  ctx.lineTo(0, radius * 0.68);
  ctx.stroke();
  ctx.restore();

  // Center pin
  ctx.fillStyle = CONFIG.palette.brassLight;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function renderAcousticLute(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Pear-shaped soundboard
  ctx.fillStyle = CONFIG.palette.woodLight;
  ctx.strokeStyle = CONFIG.palette.woodDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 12, 26, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Neck
  ctx.fillStyle = CONFIG.palette.woodMid;
  ctx.fillRect(-5, -48, 10, 42);

  // Soundhole rosette
  ctx.fillStyle = CONFIG.palette.woodDark;
  ctx.beginPath();
  ctx.arc(0, 8, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CONFIG.palette.brassMid;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Strings
  ctx.strokeStyle = 'rgba(244, 241, 222, 0.55)';
  ctx.lineWidth = 0.8;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 1.6, -46);
    ctx.lineTo(i * 2.2, 34);
    ctx.stroke();
  }

  ctx.restore();
}

function renderCandle(x, y) {
  const flicker = 0.92 + 0.08 * Math.sin(gameState.time * 9 + x);

  // Warm ambient glow
  const glow = ctx.createRadialGradient(x, y - 14, 2, x, y - 14, 95 * flicker);
  glow.addColorStop(0, CONFIG.palette.candleGlow);
  glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 14, 95 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Brass holder
  ctx.fillStyle = CONFIG.palette.brassMid;
  ctx.fillRect(x - 10, y, 20, 5);

  // Wax body
  ctx.fillStyle = '#e8dcc4';
  ctx.fillRect(x - 5, y - 18, 10, 18);

  // Flame
  ctx.fillStyle = CONFIG.palette.candleCore;
  ctx.beginPath();
  ctx.ellipse(x, y - 24, 3.5 * flicker, 7 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
}

function renderDustMotes(w, h) {
  ctx.fillStyle = CONFIG.palette.candleCore;
  for (const mote of dustMotes) {
    ctx.globalAlpha = mote.alpha;
    ctx.beginPath();
    ctx.arc(mote.xNorm * w, mote.yNorm * h, mote.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function renderWorkshopEnvironment(w, h) {
  renderStarrySky(w, h);
  renderWorkshopArchitecture(w, h);

  // Left workbench with acoustic lute & candle
  const leftBenchW = Math.min(260, w * 0.25);
  const leftBenchX = w * 0.08;
  const benchY = h * 0.64;
  renderWoodenBench(leftBenchX, benchY, leftBenchW, h * 0.2);
  renderAcousticLute(leftBenchX + leftBenchW * 0.45, benchY - 22, 0.95);
  renderCandle(leftBenchX + leftBenchW * 0.8, benchY);

  // Right workbench with brass astrolabe & candle
  const rightBenchW = Math.min(260, w * 0.25);
  const rightBenchX = w - rightBenchW - w * 0.08;
  renderWoodenBench(rightBenchX, benchY, rightBenchW, h * 0.2);
  renderAstrolabe(rightBenchX + rightBenchW * 0.52, benchY - 46, 36, 0.35);
  renderCandle(rightBenchX + rightBenchW * 0.18, benchY);

  // Centerpiece hanging astrolabe
  renderAstrolabe(w * 0.5, h * 0.28, Math.min(w, h) * 0.085, -0.2);

  renderDustMotes(w, h);
}

function drawButton(id, x, y, w, h, label, onClick) {
  uiButtons.push({ id, x, y, w, h, onClick });
  const isHovered = gameState.hoveredButton === id;

  ctx.save();
  ctx.fillStyle = isHovered ? 'rgba(181, 137, 50, 0.28)' : 'rgba(12, 18, 36, 0.82)';
  ctx.strokeStyle = isHovered ? CONFIG.palette.brassLight : CONFIG.palette.brassMid;
  ctx.lineWidth = isHovered ? 2.2 : 1.5;

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isHovered ? CONFIG.palette.candleCore : CONFIG.palette.textPrimary;
  ctx.font = `600 17px ${CONFIG.fonts.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

function renderTitleScreen(w, h) {
  // Subtle dark vignette for legibility
  ctx.fillStyle = 'rgba(5, 8, 20, 0.35)';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Main Title
  const titleSize = Math.max(32, Math.min(62, w * 0.052));
  ctx.font = `700 ${titleSize}px ${CONFIG.fonts.display}`;
  ctx.fillStyle = CONFIG.palette.textPrimary;
  ctx.shadowColor = 'rgba(230, 194, 101, 0.4)';
  ctx.shadowBlur = 18;
  ctx.fillText(CONFIG.title, w * 0.5, h * 0.43);

  // Subtitle
  ctx.shadowBlur = 0;
  ctx.font = `italic 22px ${CONFIG.fonts.body}`;
  ctx.fillStyle = CONFIG.palette.textSecondary;
  ctx.fillText(CONFIG.subtitle, w * 0.5, h * 0.5);
  ctx.restore();

  // Action Buttons
  const btnW = 240;
  const btnH = 48;
  const btnX = w * 0.5 - btnW / 2;

  drawButton('start', btnX, h * 0.58, btnW, btnH, 'START GAME', () => {
    setScreen('playing');
  });

  drawButton('instructions', btnX, h * 0.58 + 64, btnW, btnH, 'INSTRUCTIONS', () => {
    setScreen('instructions');
  });
}

function renderInstructionsScreen(w, h) {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.65)';
  ctx.fillRect(0, 0, w, h);

  const panelW = Math.min(580, w * 0.86);
  const panelH = 340;
  const panelX = w * 0.5 - panelW / 2;
  const panelY = h * 0.5 - panelH / 2;

  ctx.save();
  ctx.fillStyle = CONFIG.palette.panelBg;
  ctx.strokeStyle = CONFIG.palette.panelBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = CONFIG.palette.brassLight;
  ctx.font = `700 28px ${CONFIG.fonts.display}`;
  ctx.fillText('WORKSHOP INSTRUCTIONS', w * 0.5, panelY + 48);

  const lines = [
    'Welcome to the Midnight Acoustic Workshop.',
    'Move through the workshop using W A S D or Arrow Keys.',
    'Align brass astronomical instruments with wooden soundboards',
    'to attune each vessel to celestial harmony.',
    'Press ESC at any time to return to the Title Screen.',
  ];

  ctx.fillStyle = CONFIG.palette.textPrimary;
  ctx.font = `20px ${CONFIG.fonts.body}`;
  lines.forEach((line, index) => {
    ctx.fillText(line, w * 0.5, panelY + 108 + index * 34);
  });
  ctx.restore();

  drawButton('back', w * 0.5 - 100, panelY + panelH - 68, 200, 44, 'BACK', () => {
    setScreen('title');
  });
}

function renderPlayingScreen(w, h) {
  // Player avatar (Apprentice)
  ctx.save();
  ctx.fillStyle = CONFIG.palette.brassGlow;
  ctx.beginPath();
  ctx.arc(playerState.x, playerState.y, playerState.radius * 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = CONFIG.palette.brassLight;
  ctx.strokeStyle = CONFIG.palette.woodDark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(playerState.x, playerState.y, playerState.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Minimalist HUD
  ctx.save();
  ctx.fillStyle = CONFIG.palette.panelBg;
  ctx.strokeStyle = CONFIG.palette.panelBorder;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(20, 20, 270, 74, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = CONFIG.palette.brassLight;
  ctx.font = `600 14px ${CONFIG.fonts.display}`;
  ctx.fillText(`LEVEL ${levelState.currentLevel}: ${levelState.levelName.toUpperCase()}`, 34, 44);

  ctx.fillStyle = CONFIG.palette.textSecondary;
  ctx.font = `14px ${CONFIG.fonts.ui}`;
  ctx.fillText(`Tool: ${playerState.activeTool}  |  Resonance: ${playerState.resonance}%`, 34, 70);
  ctx.restore();

  drawButton('menu', w - 130, 20, 110, 38, 'MENU', () => {
    setScreen('title');
  });
}

function render() {
  const { width: w, height: h } = gameState;
  uiButtons = [];

  ctx.clearRect(0, 0, w, h);
  renderWorkshopEnvironment(w, h);

  if (gameState.screen === 'title') {
    renderTitleScreen(w, h);
  } else if (gameState.screen === 'instructions') {
    renderInstructionsScreen(w, h);
  } else if (gameState.screen === 'playing') {
    renderPlayingScreen(w, h);
  }
}

// ============================================================================
// 7. MAIN ANIMATION LOOP
// ============================================================================
function gameLoop(timestamp) {
  if (!gameState.lastFrameTime) {
    gameState.lastFrameTime = timestamp;
  }

  const rawDt = (timestamp - gameState.lastFrameTime) / 1000;
  gameState.deltaTime = Math.min(rawDt, 0.1);
  gameState.lastFrameTime = timestamp;

  update(gameState.deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

function initGame() {
  initEnvironment();
  resizeCanvas();
  setupEventListeners();
  requestAnimationFrame(gameLoop);
}

initGame();
