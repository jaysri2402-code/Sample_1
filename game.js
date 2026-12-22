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
  levelName: 'The First Alignment',
  isPaused: false,
  isComplete: false,
  completedObjectives: 0,
  totalObjectives: 2,
  ambientMood: 'serene',
  elapsedTime: 0,
  // Interactive astrolabe rings (angles in degrees, 0-359)
  outerAngle: 35,
  middleAngle: 140,
  innerAngle: 210,
  outerTarget: 120,
  middleTarget: 195,
  innerTarget: 300,
  tolerance: 6,
  outerAligned: false,
  middleAligned: false,
  innerAligned: false,
  activeDragRing: null,
  dragStartPointerAngle: 0,
  dragStartRingAngle: 0,
  hoveredRing: null,
  ringSpeed: 65, // degrees per second for keyboard
  showTutorial: true,
  completionHoldTime: 0,
  // Level 2 triangulation state
  selectedStarIndex: 0,
  triangulationPoint: null,
  triangulationError: 999,
  triangulationSuccess: false,
  completionAnimProgress: 0,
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

function normalizeAngle(deg) {
  return ((deg % 360) + 360) % 360;
}

function angleDiff(a, b) {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return diff > 180 ? 360 - diff : diff;
}

function getStarCoordinates(cx, cy, radius, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + Math.cos(rad) * radius,
    y: cy + Math.sin(rad) * radius,
  };
}

function intersectLines(p1, d1, p2, d2) {
  const cross = d1.x * d2.y - d1.y * d2.x;
  if (Math.abs(cross) < 1e-5) return null; // Parallel lines
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const t = (dx * d2.y - dy * d2.x) / cross;
  return {
    x: p1.x + t * d1.x,
    y: p1.y + t * d1.y,
  };
}

function computeLevel2Triangulation(w, h) {
  const { cx, cy, outerRadius, middleRadius, innerRadius } = getAstrolabeGeometry(w, h);
  const starsData = [
    {
      name: 'Vega',
      pos: getStarCoordinates(cx, cy, outerRadius + 24, levelState.outerTarget),
      angle: levelState.outerAngle,
      aligned: levelState.outerAligned,
    },
    {
      name: 'Altair',
      pos: getStarCoordinates(cx, cy, middleRadius + 18, levelState.middleTarget),
      angle: levelState.middleAngle,
      aligned: levelState.middleAligned,
    },
    {
      name: 'Deneb',
      pos: getStarCoordinates(cx, cy, innerRadius - 22, levelState.innerTarget),
      angle: levelState.innerAngle,
      aligned: levelState.innerAligned,
    },
  ];

  const dirs = starsData.map((s) => {
    const rad = ((s.angle + 180) * Math.PI) / 180;
    return { x: Math.cos(rad), y: Math.sin(rad) };
  });

  const i12 = intersectLines(starsData[0].pos, dirs[0], starsData[1].pos, dirs[1]);
  const i23 = intersectLines(starsData[1].pos, dirs[1], starsData[2].pos, dirs[2]);
  const i13 = intersectLines(starsData[0].pos, dirs[0], starsData[2].pos, dirs[2]);

  if (!i12 || !i23 || !i13) {
    levelState.triangulationPoint = null;
    levelState.triangulationError = 999;
    levelState.triangulationSuccess = false;
    return { starsData, dirs };
  }

  const centroid = {
    x: (i12.x + i23.x + i13.x) / 3,
    y: (i12.y + i23.y + i13.y) / 3,
  };
  const spread = Math.max(
    Math.hypot(i12.x - centroid.x, i12.y - centroid.y),
    Math.hypot(i23.x - centroid.x, i23.y - centroid.y),
    Math.hypot(i13.x - centroid.x, i13.y - centroid.y)
  );
  const centerDist = Math.hypot(centroid.x - cx, centroid.y - cy);
  const totalError = spread + centerDist * 0.5;

  levelState.triangulationPoint = centroid;
  levelState.triangulationError = totalError;
  levelState.triangulationSuccess =
    totalError <= 18 &&
    levelState.outerAligned &&
    levelState.middleAligned &&
    levelState.innerAligned;

  return { starsData, dirs };
}

function getAstrolabeGeometry(w, h) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const outerRadius = Math.min(w, h) * 0.26;
  const middleRadius = outerRadius * 0.74;
  const innerRadius = outerRadius * 0.48;
  return { cx, cy, outerRadius, middleRadius, innerRadius };
}

function startLevel(levelNum) {
  levelState.currentLevel = levelNum;
  levelState.isComplete = false;
  levelState.completionHoldTime = 0;
  levelState.elapsedTime = 0;
  levelState.activeDragRing = null;
  levelState.hoveredRing = null;
  levelState.showTutorial = true;

  if (levelNum === 1) {
    levelState.levelName = 'The First Alignment';
    levelState.totalObjectives = 2;
    levelState.tolerance = 6;
    levelState.ringSpeed = 65;
    levelState.outerAngle = 35;
    levelState.innerAngle = 210;
    levelState.outerTarget = 120;
    levelState.innerTarget = 300;
    levelState.outerAligned = false;
    levelState.middleAligned = true;
    levelState.innerAligned = false;
  } else {
    levelState.levelName = 'Celestial Triad';
    levelState.totalObjectives = 3;
    levelState.tolerance = 3.5;
    levelState.ringSpeed = 75;
    levelState.outerAngle = 15;
    levelState.middleAngle = 110;
    levelState.innerAngle = 245;
    levelState.outerTarget = 72;
    levelState.middleTarget = 195;
    levelState.innerTarget = 318;
    levelState.outerAligned = false;
    levelState.middleAligned = false;
    levelState.innerAligned = false;
  }
}

function handleMouseMove(event) {
  const rect = canvas.getBoundingClientRect();
  gameState.mouse.x = event.clientX - rect.left;
  gameState.mouse.y = event.clientY - rect.top;

  if (gameState.screen === 'playing' && !levelState.isComplete) {
    const { cx, cy, outerRadius, middleRadius, innerRadius } = getAstrolabeGeometry(
      gameState.width,
      gameState.height
    );

    if (levelState.activeDragRing) {
      const pointerAngle =
        (Math.atan2(gameState.mouse.y - cy, gameState.mouse.x - cx) * 180) / Math.PI;
      const delta = pointerAngle - levelState.dragStartPointerAngle;
      if (levelState.activeDragRing === 'outer') {
        levelState.outerAngle = normalizeAngle(levelState.dragStartRingAngle + delta);
      } else if (levelState.activeDragRing === 'middle') {
        levelState.middleAngle = normalizeAngle(levelState.dragStartRingAngle + delta);
      } else {
        levelState.innerAngle = normalizeAngle(levelState.dragStartRingAngle + delta);
      }
      canvas.style.cursor = 'grabbing';
      return;
    }

    const dist = Math.hypot(gameState.mouse.x - cx, gameState.mouse.y - cy);
    if (Math.abs(dist - outerRadius) <= 20) {
      levelState.hoveredRing = 'outer';
    } else if (levelState.currentLevel >= 2 && Math.abs(dist - middleRadius) <= 20) {
      levelState.hoveredRing = 'middle';
    } else if (Math.abs(dist - innerRadius) <= 20) {
      levelState.hoveredRing = 'inner';
    } else {
      levelState.hoveredRing = null;
    }
  } else {
    levelState.hoveredRing = null;
  }

  let hovered = null;
  for (const btn of uiButtons) {
    if (isPointInRect(gameState.mouse.x, gameState.mouse.y, btn)) {
      hovered = btn.id;
      break;
    }
  }
  gameState.hoveredButton = hovered;
  if (hovered) {
    canvas.style.cursor = 'pointer';
  } else if (levelState.hoveredRing) {
    canvas.style.cursor = 'grab';
  } else {
    canvas.style.cursor = 'default';
  }
}

function handleMouseDown() {
  gameState.mouse.isDown = true;
  for (const btn of uiButtons) {
    if (isPointInRect(gameState.mouse.x, gameState.mouse.y, btn)) {
      btn.onClick();
      return;
    }
  }

  if (gameState.screen === 'playing' && !levelState.isComplete && levelState.currentLevel >= 2) {
    const { cx, cy, outerRadius, middleRadius, innerRadius } = getAstrolabeGeometry(
      gameState.width,
      gameState.height
    );
    const starPositions = [
      getStarCoordinates(cx, cy, outerRadius + 24, levelState.outerTarget),
      getStarCoordinates(cx, cy, middleRadius + 18, levelState.middleTarget),
      getStarCoordinates(cx, cy, innerRadius - 22, levelState.innerTarget),
    ];
    for (let i = 0; i < starPositions.length; i++) {
      if (Math.hypot(gameState.mouse.x - starPositions[i].x, gameState.mouse.y - starPositions[i].y) <= 22) {
        levelState.selectedStarIndex = i;
        return;
      }
    }
  }

  if (gameState.screen === 'playing' && !levelState.isComplete && levelState.hoveredRing) {
    const { cx, cy } = getAstrolabeGeometry(gameState.width, gameState.height);
    levelState.activeDragRing = levelState.hoveredRing;
    levelState.dragStartPointerAngle =
      (Math.atan2(gameState.mouse.y - cy, gameState.mouse.x - cx) * 180) / Math.PI;
    if (levelState.activeDragRing === 'outer') {
      levelState.dragStartRingAngle = levelState.outerAngle;
    } else if (levelState.activeDragRing === 'middle') {
      levelState.dragStartRingAngle = levelState.middleAngle;
    } else {
      levelState.dragStartRingAngle = levelState.innerAngle;
    }
    canvas.style.cursor = 'grabbing';
  }
}

function handleMouseUp() {
  gameState.mouse.isDown = false;
  if (levelState.activeDragRing) {
    levelState.activeDragRing = null;
    canvas.style.cursor = levelState.hoveredRing ? 'grab' : 'default';
  }
}

function handleKeyDown(event) {
  gameState.keys[event.code] = true;

  if (event.code === 'Digit1') levelState.selectedStarIndex = 0;
  if (event.code === 'Digit2') levelState.selectedStarIndex = 1;
  if (event.code === 'Digit3') levelState.selectedStarIndex = 2;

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
    startLevel(levelState.currentLevel);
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

function updateCurrentLevel(dt) {
  if (gameState.screen !== 'playing' || levelState.isPaused || levelState.isComplete) return;

  levelState.elapsedTime += dt;

  // Keyboard controls: A/D for Outer, W/S for Middle (Level 2+), ArrowLeft/ArrowRight for Inner
  if (gameState.keys['KeyA']) {
    levelState.outerAngle = normalizeAngle(levelState.outerAngle - levelState.ringSpeed * dt);
  }
  if (gameState.keys['KeyD']) {
    levelState.outerAngle = normalizeAngle(levelState.outerAngle + levelState.ringSpeed * dt);
  }
  if (levelState.currentLevel >= 2) {
    if (gameState.keys['KeyW']) {
      levelState.middleAngle = normalizeAngle(levelState.middleAngle - levelState.ringSpeed * dt);
    }
    if (gameState.keys['KeyS']) {
      levelState.middleAngle = normalizeAngle(levelState.middleAngle + levelState.ringSpeed * dt);
    }
  }
  if (gameState.keys['ArrowLeft']) {
    levelState.innerAngle = normalizeAngle(levelState.innerAngle - levelState.ringSpeed * dt);
  }
  if (gameState.keys['ArrowRight']) {
    levelState.innerAngle = normalizeAngle(levelState.innerAngle + levelState.ringSpeed * dt);
  }

  // Alignment detection
  levelState.outerAligned =
    angleDiff(levelState.outerAngle, levelState.outerTarget) <= levelState.tolerance;
  levelState.middleAligned =
    levelState.currentLevel < 2 ||
    angleDiff(levelState.middleAngle, levelState.middleTarget) <= levelState.tolerance;
  levelState.innerAligned =
    angleDiff(levelState.innerAngle, levelState.innerTarget) <= levelState.tolerance;

  if (levelState.currentLevel === 1) {
    levelState.completedObjectives =
      (levelState.outerAligned ? 1 : 0) + (levelState.innerAligned ? 1 : 0);
  } else {
    levelState.completedObjectives =
      (levelState.outerAligned ? 1 : 0) +
      (levelState.middleAligned ? 1 : 0) +
      (levelState.innerAligned ? 1 : 0);
  }

  const allAligned =
    levelState.currentLevel === 1
      ? levelState.outerAligned && levelState.innerAligned
      : levelState.triangulationSuccess;

  if (allAligned) {
    levelState.completionHoldTime += dt;
    levelState.completionAnimProgress = Math.min(1, levelState.completionHoldTime / 0.75);
    if (levelState.completionHoldTime >= 0.75) {
      levelState.isComplete = true;
      playerState.score += levelState.currentLevel * 100;
      if (levelState.currentLevel === 1 && playerState.unlockedLevels < 2) {
        playerState.unlockedLevels = 2;
      }
    }
  } else {
    levelState.completionHoldTime = 0;
    levelState.completionAnimProgress = 0;
  }
}

function update(dt) {
  gameState.time += dt;
  updateDustMotes(dt);
  updateCurrentLevel(dt);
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

  drawButton('start', btnX, h * 0.58, btnW, btnH, 'START LEVEL 1', () => {
    levelState.currentLevel = 1;
    setScreen('playing');
  });

  if (playerState.unlockedLevels >= 2) {
    drawButton('startL2', btnX, h * 0.58 + 60, btnW, btnH, 'PLAY LEVEL 2', () => {
      levelState.currentLevel = 2;
      setScreen('playing');
    });
    drawButton('instructions', btnX, h * 0.58 + 120, btnW, btnH, 'INSTRUCTIONS', () => {
      setScreen('instructions');
    });
  } else {
    drawButton('instructions', btnX, h * 0.58 + 64, btnW, btnH, 'INSTRUCTIONS', () => {
      setScreen('instructions');
    });
  }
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

function renderTargetStar(cx, cy, radius, targetDeg, isAligned, label) {
  const rad = (targetDeg * Math.PI) / 180;
  const sx = cx + Math.cos(rad) * radius;
  const sy = cy + Math.sin(rad) * radius;

  ctx.save();
  // Subtle guide line from center to target star
  ctx.strokeStyle = isAligned ? 'rgba(130, 230, 170, 0.45)' : 'rgba(230, 194, 101, 0.22)';
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(sx, sy);
  ctx.stroke();
  ctx.setLineDash([]);

  // Pulsing star indicator
  const pulse = 1 + 0.16 * Math.sin(gameState.time * 4);
  const starR = (isAligned ? 10 : 8) * pulse;
  ctx.fillStyle = isAligned ? '#82e6aa' : CONFIG.palette.candleCore;
  ctx.shadowColor = isAligned ? '#82e6aa' : CONFIG.palette.brassLight;
  ctx.shadowBlur = isAligned ? 18 : 12;

  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? starR : starR * 0.42;
    const px = sx + Math.cos(angle) * r;
    const py = sy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = isAligned ? '#82e6aa' : CONFIG.palette.textPrimary;
  ctx.font = `600 12px ${CONFIG.fonts.ui}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, sx, sy - 16);
  ctx.restore();
}

function renderInteractiveRing(cx, cy, radius, angleDeg, isAligned, isActive) {
  const rad = (angleDeg * Math.PI) / 180;
  ctx.save();
  ctx.translate(cx, cy);

  // Ring track
  ctx.strokeStyle = isAligned
    ? '#82e6aa'
    : isActive
      ? CONFIG.palette.brassLight
      : CONFIG.palette.brassMid;
  ctx.lineWidth = isActive ? 10 : 8;
  ctx.shadowColor = isAligned ? 'rgba(130, 230, 170, 0.5)' : CONFIG.palette.brassGlow;
  ctx.shadowBlur = isAligned || isActive ? 16 : 6;

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Rotating degree ticks & pointer notch
  ctx.rotate(rad);
  ctx.strokeStyle = 'rgba(255, 243, 196, 0.45)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const inner = i % 2 === 0 ? radius - 9 : radius - 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * (radius + 4), Math.sin(a) * (radius + 4));
    ctx.stroke();
  }

  // Brass pointer jewel at 0° of the ring
  ctx.fillStyle = isAligned ? '#82e6aa' : CONFIG.palette.candleCore;
  ctx.strokeStyle = CONFIG.palette.woodDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(radius, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function renderAstrolabePuzzle(w, h) {
  const { cx, cy, outerRadius, middleRadius, innerRadius } = getAstrolabeGeometry(w, h);

  // Subtle dark backing plate with rotating celestial reference ring
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 26, 0.72)';
  ctx.beginPath();
  ctx.arc(cx, cy, outerRadius + 28, 0, Math.PI * 2);
  ctx.fill();

  // Ambient rotating star-chart reticle
  ctx.translate(cx, cy);
  ctx.rotate(gameState.time * 0.08);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, outerRadius * 0.3, 0, Math.PI * 2);
  ctx.moveTo(-outerRadius * 0.35, 0);
  ctx.lineTo(outerRadius * 0.35, 0);
  ctx.moveTo(0, -outerRadius * 0.35);
  ctx.lineTo(0, outerRadius * 0.35);
  ctx.stroke();
  ctx.restore();

  // Target star bearing indicators
  renderTargetStar(
    cx,
    cy,
    outerRadius + 20,
    levelState.outerTarget,
    levelState.outerAligned,
    `OUTER ${levelState.outerTarget}°`
  );
  if (levelState.currentLevel >= 2) {
    renderTargetStar(
      cx,
      cy,
      middleRadius + 16,
      levelState.middleTarget,
      levelState.middleAligned,
      `MID ${levelState.middleTarget}°`
    );
  }
  renderTargetStar(
    cx,
    cy,
    innerRadius - 22,
    levelState.innerTarget,
    levelState.innerAligned,
    `INNER ${levelState.innerTarget}°`
  );

  // Interactive rotating altitude rings
  renderInteractiveRing(
    cx,
    cy,
    outerRadius,
    levelState.outerAngle,
    levelState.outerAligned,
    levelState.activeDragRing === 'outer' || levelState.hoveredRing === 'outer'
  );
  if (levelState.currentLevel >= 2) {
    renderInteractiveRing(
      cx,
      cy,
      middleRadius,
      levelState.middleAngle,
      levelState.middleAligned,
      levelState.activeDragRing === 'middle' || levelState.hoveredRing === 'middle'
    );
  }
  renderInteractiveRing(
    cx,
    cy,
    innerRadius,
    levelState.innerAngle,
    levelState.innerAligned,
    levelState.activeDragRing === 'inner' || levelState.hoveredRing === 'inner'
  );

  // Level 2: Bearing guide lines, selectable star halos, and triangulation feedback
  if (levelState.currentLevel >= 2) {
    const { starsData, dirs } = computeLevel2Triangulation(w, h);
    const rayLength = outerRadius * 1.45;

    starsData.forEach((star, idx) => {
      const isSelected = levelState.selectedStarIndex === idx;
      ctx.save();
      ctx.strokeStyle = star.aligned
        ? 'rgba(130, 230, 170, 0.7)'
        : isSelected
          ? 'rgba(230, 194, 101, 0.75)'
          : 'rgba(255, 140, 105, 0.35)';
      ctx.lineWidth = isSelected ? 2.2 : 1.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(star.pos.x, star.pos.y);
      ctx.lineTo(star.pos.x + dirs[idx].x * rayLength, star.pos.y + dirs[idx].y * rayLength);
      ctx.stroke();
      ctx.setLineDash([]);

      // Selection halo around active star
      if (isSelected) {
        ctx.strokeStyle = CONFIG.palette.brassLight;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(star.pos.x, star.pos.y, 18 + Math.sin(gameState.time * 5) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Triangulation intersection & alignment feedback
    if (levelState.triangulationPoint) {
      const tp = levelState.triangulationPoint;
      const locked = levelState.triangulationSuccess;
      ctx.save();
      ctx.fillStyle = locked ? '#82e6aa' : '#ff8c69';
      ctx.strokeStyle = locked ? 'rgba(130, 230, 170, 0.6)' : 'rgba(255, 140, 105, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, locked ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(tp.x, tp.y, locked ? 18 : 13, 0, Math.PI * 2);
      ctx.stroke();

      // Successful completion resonance wave animation
      if (levelState.completionAnimProgress > 0) {
        const waveR = 18 + levelState.completionAnimProgress * outerRadius * 1.1;
        ctx.globalAlpha = 1 - levelState.completionAnimProgress;
        ctx.strokeStyle = '#82e6aa';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, waveR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Centerpin
  ctx.save();
  ctx.fillStyle = CONFIG.palette.brassLight;
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderLevelCompleteScreen(w, h) {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.72)';
  ctx.fillRect(0, 0, w, h);

  const panelW = Math.min(500, w * 0.88);
  const panelH = 290;
  const panelX = w * 0.5 - panelW / 2;
  const panelY = h * 0.5 - panelH / 2;

  ctx.save();
  ctx.fillStyle = CONFIG.palette.panelBg;
  ctx.strokeStyle = '#82e6aa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#82e6aa';
  ctx.font = `700 28px ${CONFIG.fonts.display}`;
  ctx.fillText(`LEVEL ${levelState.currentLevel} COMPLETE`, w * 0.5, panelY + 54);

  ctx.fillStyle = CONFIG.palette.textPrimary;
  ctx.font = `20px ${CONFIG.fonts.body}`;
  ctx.fillText(
    `All ${levelState.totalObjectives} altitude rings attuned in ${levelState.elapsedTime.toFixed(1)}s.`,
    w * 0.5,
    panelY + 106
  );
  ctx.fillStyle = CONFIG.palette.textSecondary;
  ctx.font = `15px ${CONFIG.fonts.ui}`;
  const anglesText =
    levelState.currentLevel === 1
      ? `Outer: ${Math.round(levelState.outerAngle)}°  |  Inner: ${Math.round(levelState.innerAngle)}°`
      : `Outer: ${Math.round(levelState.outerAngle)}°  |  Mid: ${Math.round(levelState.middleAngle)}°  |  Inner: ${Math.round(levelState.innerAngle)}°`;
  ctx.fillText(anglesText, w * 0.5, panelY + 146);
  ctx.restore();

  if (levelState.currentLevel === 1) {
    drawButton('nextLevel', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 2', () => {
      startLevel(2);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else {
    drawButton('replay', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'PLAY AGAIN', () => {
      startLevel(2);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  }
}

function renderPlayingScreen(w, h) {
  renderAstrolabePuzzle(w, h);

  // HUD displaying ring angles, timer & alignment progress
  const hudH = levelState.currentLevel === 1 ? 136 : 162;
  ctx.save();
  ctx.fillStyle = CONFIG.palette.panelBg;
  ctx.strokeStyle = CONFIG.palette.panelBorder;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(20, 20, 325, hudH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = CONFIG.palette.brassLight;
  ctx.font = `600 14px ${CONFIG.fonts.display}`;
  ctx.fillText(`LEVEL ${levelState.currentLevel}: ${levelState.levelName.toUpperCase()}`, 34, 44);

  ctx.fillStyle = CONFIG.palette.textSecondary;
  ctx.font = `13px ${CONFIG.fonts.ui}`;
  ctx.fillText(
    `Time: ${levelState.elapsedTime.toFixed(1)}s   |   Aligned: ${levelState.completedObjectives}/${levelState.totalObjectives}`,
    34,
    66
  );

  // Alignment progress bar
  const barX = 34;
  const barY = 76;
  const barW = 295;
  const barH = 6;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = '#82e6aa';
  ctx.fillRect(barX, barY, barW * (levelState.completedObjectives / levelState.totalObjectives), barH);

  ctx.font = `14px ${CONFIG.fonts.ui}`;
  let rowY = 104;
  ctx.fillStyle = levelState.outerAligned ? '#82e6aa' : CONFIG.palette.textPrimary;
  ctx.fillText(
    `Outer Ring: ${Math.round(levelState.outerAngle)}° / ${levelState.outerTarget}° ${
      levelState.outerAligned ? '(Aligned)' : ''
    }`,
    34,
    rowY
  );

  if (levelState.currentLevel >= 2) {
    rowY += 24;
    ctx.fillStyle = levelState.middleAligned ? '#82e6aa' : CONFIG.palette.textPrimary;
    ctx.fillText(
      `Middle Ring: ${Math.round(levelState.middleAngle)}° / ${levelState.middleTarget}° ${
        levelState.middleAligned ? '(Aligned)' : ''
      }`,
      34,
      rowY
    );
  }

  rowY += 24;
  ctx.fillStyle = levelState.innerAligned ? '#82e6aa' : CONFIG.palette.textPrimary;
  ctx.fillText(
    `Inner Ring: ${Math.round(levelState.innerAngle)}° / ${levelState.innerTarget}° ${
      levelState.innerAligned ? '(Aligned)' : ''
    }`,
    34,
    rowY
  );
  ctx.restore();

  // Tutorial banner
  if (levelState.showTutorial && !levelState.isComplete) {
    ctx.save();
    const tutW = Math.min(620, w * 0.9);
    const tutX = w * 0.5 - tutW / 2;
    const tutY = h - 76;
    ctx.fillStyle = CONFIG.palette.panelBg;
    ctx.strokeStyle = CONFIG.palette.panelBorder;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(tutX, tutY, tutW, 52, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.palette.textPrimary;
    ctx.font = `14px ${CONFIG.fonts.ui}`;
    const tutText =
      levelState.currentLevel === 1
        ? 'Drag rings with Mouse — or press A / D (Outer) and ← / → (Inner) — to match the glowing star bearings.'
        : 'Drag any of the 3 rings — or use A/D (Outer), W/S (Middle), ←/→ (Inner) — Precision: ±3.5°.';
    ctx.fillText(tutText, w * 0.5, tutY + 31);
    ctx.restore();
  }

  drawButton('menu', w - 130, 20, 110, 38, 'MENU', () => {
    setScreen('title');
  });

  if (levelState.isComplete) {
    renderLevelCompleteScreen(w, h);
  }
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
