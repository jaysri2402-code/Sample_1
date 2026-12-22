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

const SAVE_KEY = 'luthier_astrolabe_save_v1';

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.unlockedLevels === 'number') {
      playerState.unlockedLevels = Math.max(1, Math.min(10, data.unlockedLevels));
    }
    if (typeof data.score === 'number') {
      playerState.score = data.score;
    }
    if (Array.isArray(data.completedLevels)) {
      playerState.completedLevels = data.completedLevels;
    }
  } catch (e) {
    // Ignore storage errors
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        unlockedLevels: playerState.unlockedLevels,
        score: playerState.score,
        completedLevels: playerState.completedLevels || [],
      })
    );
  } catch (e) {
    // Ignore storage errors
  }
}

const playerState = {
  name: 'Apprentice',
  x: 0,
  y: 0,
  radius: 16,
  score: 0,
  resonance: 100,
  activeTool: 'Tuning Fork',
  unlockedLevels: 1,
  completedLevels: [],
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
  // Level 3 acoustic soundboard state
  isMuted: false,
  channels: [
    { name: 'Bass (Vega)', freq: 185, target: 220, min: 150, max: 300, aligned: false },
    { name: 'Tenor (Altair)', freq: 375, target: 330, min: 250, max: 420, aligned: false },
    { name: 'Treble (Deneb)', freq: 495, target: 440, min: 360, max: 540, aligned: false },
  ],
  freqTolerance: 6,
  activeSliderIndex: -1,
  sequenceOrder: [0, 1, 2],
  sequenceIndex: 0,
  penaltyFlashTimer: 0,
  finalTriangulationReady: false,
  // Level 4: The Moving Observatory state
  obsX: 0,
  obsY: 0,
  obsVx: 0,
  obsVy: 0,
  obsStarDrift: 0,
  obsCollisionFlash: 0,
  obsStage: 1,
  obsAttemptsLeft: 5,
  obsFailed: false,
  obsSafeZone: { x: 0, y: 0, r: 95 },
  obsInSafeZone: false,
  // Level 5: Thermal Equilibrium state
  temperature: 22,
  targetTemperature: 22,
  tempCycleTimer: 0,
  tempWarningActive: false,
  thermalScale: 1,
  thermalScaleOuter: 1,
  thermalScaleInner: 1,
  thermalCompensated: false,
  compTimer: 0,
  compCooldown: 0,
  stabilityProgress: 0,
  tempStage: 1,
  // Level 6: The Tensioned Strings state
  strings: [
    { name: 'Bass String', tension: 0.25, vibration: 0, state: 'LOOSE' },
    { name: 'Tenor String', tension: 0.52, vibration: 0, state: 'STABLE' },
    { name: 'Treble String', tension: 0.82, vibration: 0, state: 'EXCESSIVE' },
  ],
  selectedStringIndex: 0,
  allStringsStable: false,
  // Level 7: The Lost Star Chart state
  fragments: [
    { id: 0, label: 'Lyra (105°)', xNorm: 0.22, yNorm: 0.32, collected: false },
    { id: 1, label: 'Cygnus (225°)', xNorm: 0.78, yNorm: 0.35, collected: false },
    { id: 2, label: 'Aquila (345°)', xNorm: 0.5, yNorm: 0.78, collected: false },
  ],
  fragmentsCollected: 0,
  invalidMarkers: [
    { label: 'Mirage (60°)', xNorm: 0.25, yNorm: 0.72 },
    { label: 'Ghost (175°)', xNorm: 0.76, yNorm: 0.7 },
  ],
  mapStage: 1,
  mapAttemptsLeft: 4,
  mapFailed: false,
  // Level 8: The Grand Triumvirate state
  activeInstrumentIndex: 0,
  syncIndex: 0,
  timeLimitL8: 90,
  timeOutL8: false,
  // Level 9: The Celestial Symphony state
  l9Stage: 1,
  l9Stars: [
    { name: 'Polaris', xNorm: 0.25, yNorm: 0.22, isKey: true, identified: false },
    { name: 'Vega', xNorm: 0.42, yNorm: 0.16, isKey: false, identified: false },
    { name: 'Altair', xNorm: 0.58, yNorm: 0.18, isKey: true, identified: false },
    { name: 'Deneb', xNorm: 0.75, yNorm: 0.24, isKey: false, identified: false },
    { name: 'Rigel', xNorm: 0.34, yNorm: 0.34, isKey: false, identified: false },
    { name: 'Sirius', xNorm: 0.66, yNorm: 0.34, isKey: true, identified: false },
  ],
  l9StarsIdentified: 0,
  l9Freq: 280,
  l9TargetFreq: 330,
  l9Tension: 0.52,
  dawnLimit: 120,
  dawnExpired: false,
  // Level 10: Grand Observatory Finale state
  l10TimeLimit: 150,
  l10TimeOut: false,
  instruments: [
    { name: 'Astrolabe I', outerAngle: 20, innerAngle: 200, outerCalib: 8, innerCalib: -6, aligned: false },
    { name: 'Astrolabe II', outerAngle: 140, innerAngle: 310, outerCalib: -12, innerCalib: 10, aligned: false },
    { name: 'Astrolabe III', outerAngle: 250, innerAngle: 90, outerCalib: 15, innerCalib: -14, aligned: false },
  ],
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
// 3B. WEB AUDIO SOUND ENGINE
// ============================================================================
let audioCtx = null;

function ensureAudioContext() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playTone(freq, duration = 0.14, volume = 0.08, type = 'sine') {
  if (levelState.isMuted) return;
  ensureAudioContext();
  if (!audioCtx) return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(volume, audioCtx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playChordChime() {
  if (levelState.isMuted) return;
  [220, 330, 440].forEach((f, idx) => {
    setTimeout(() => playTone(f, 0.45, 0.07, 'triangle'), idx * 85);
  });
}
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

function getSoundboardLayout(w, h) {
  const boardW = Math.min(620, w * 0.88);
  const boardH = 210;
  const boardX = w * 0.5 - boardW / 2;
  const boardY = h * 0.56;
  const sliderX = boardX + 165;
  const sliderW = boardW - 255;
  return { boardX, boardY, boardW, boardH, sliderX, sliderW };
}

function getAstrolabeGeometry(w, h) {
  const cx = levelState.currentLevel === 4 ? levelState.obsX : w * 0.5;
  const cy = levelState.currentLevel === 4 ? levelState.obsY : h * 0.5;
  const baseScale = levelState.currentLevel === 5 ? levelState.thermalScale : 1;
  const outerRadius = Math.min(w, h) * (levelState.currentLevel === 4 ? 0.21 : 0.26) * baseScale;
  const middleRadius = outerRadius * 0.74;
  const innerRadius = outerRadius * 0.48;
  return { cx, cy, outerRadius, middleRadius, innerRadius };
}

function attemptLevel3Lock() {
  if (levelState.currentLevel !== 3 || levelState.isComplete) return;

  if (levelState.finalTriangulationReady) {
    levelState.isComplete = true;
    playerState.score += 350;
    if (playerState.unlockedLevels < 4) {
      playerState.unlockedLevels = 4;
    }
    playChordChime();
    return;
  }

  const targetIdx = levelState.sequenceOrder[levelState.sequenceIndex];
  const ch = levelState.channels[targetIdx];
  if (ch && ch.aligned) {
    ch.locked = true;
    levelState.sequenceIndex++;
    playTone(ch.target, 0.28, 0.1, 'triangle');
    if (levelState.sequenceIndex >= 3) {
      levelState.finalTriangulationReady = true;
    }
  } else {
    // Incorrect selection penalty
    levelState.elapsedTime += 5.0;
    playerState.score = Math.max(0, playerState.score - 25);
    levelState.penaltyFlashTimer = 0.45;
    playTone(110, 0.22, 0.09, 'sawtooth');
  }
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
  } else if (levelNum === 2) {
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
  } else if (levelNum === 3) {
    levelState.levelName = 'Harmonic Resonance';
    levelState.totalObjectives = 3;
    levelState.activeSliderIndex = -1;
    levelState.sequenceIndex = 0;
    levelState.penaltyFlashTimer = 0;
    levelState.finalTriangulationReady = false;

    // Randomized 3-step sequence
    const order = [0, 1, 2];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    levelState.sequenceOrder = order;

    const jitter = () => Math.floor((Math.random() - 0.5) * 30);
    levelState.channels = [
      { name: 'Bass (Vega)', freq: 185, target: 220 + jitter(), min: 150, max: 300, aligned: false, locked: false },
      { name: 'Tenor (Altair)', freq: 375, target: 330 + jitter(), min: 250, max: 420, aligned: false, locked: false },
      { name: 'Treble (Deneb)', freq: 495, target: 440 + jitter(), min: 360, max: 540, aligned: false, locked: false },
    ];
  } else if (levelNum === 4) {
    levelState.levelName = 'The Moving Observatory';
    levelState.totalObjectives = 2;
    levelState.tolerance = 5.5;
    levelState.ringSpeed = 80;
    levelState.outerAngle = 20;
    levelState.innerAngle = 200;
    levelState.outerTarget = 90;
    levelState.innerTarget = 270;
    levelState.outerAligned = false;
    levelState.middleAligned = true;
    levelState.innerAligned = false;
    levelState.obsX = gameState.width * 0.5;
    levelState.obsY = gameState.height * 0.5;
    levelState.obsVx = 0;
    levelState.obsVy = 0;
    levelState.obsStarDrift = 0;
    levelState.obsCollisionFlash = 0;
    levelState.obsStage = 1;
    levelState.obsAttemptsLeft = 5;
    levelState.obsFailed = false;
    levelState.obsSafeZone = { x: gameState.width * 0.5, y: gameState.height * 0.48, r: 105 };
    levelState.obsInSafeZone = false;
  } else if (levelNum === 5) {
    levelState.levelName = 'Thermal Equilibrium';
    levelState.totalObjectives = 2;
    levelState.tolerance = 4.5;
    levelState.ringSpeed = 75;
    levelState.outerAngle = 40;
    levelState.innerAngle = 220;
    levelState.outerTarget = 135;
    levelState.innerTarget = 315;
    levelState.outerAligned = false;
    levelState.middleAligned = true;
    levelState.innerAligned = false;
    levelState.temperature = 22;
    levelState.targetTemperature = 22;
    levelState.tempCycleTimer = 0;
    levelState.tempWarningActive = false;
    levelState.thermalScale = 1;
    levelState.thermalScaleOuter = 1;
    levelState.thermalScaleInner = 1;
    levelState.thermalCompensated = false;
    levelState.compTimer = 0;
    levelState.compCooldown = 0;
    levelState.stabilityProgress = 0;
    levelState.tempStage = 1;
  } else if (levelNum === 6) {
    levelState.levelName = 'The Tensioned Strings';
    levelState.totalObjectives = 2;
    levelState.tolerance = 5.0;
    levelState.ringSpeed = 75;
    levelState.outerAngle = 30;
    levelState.innerAngle = 210;
    levelState.outerTarget = 150;
    levelState.innerTarget = 330;
    levelState.outerAligned = false;
    levelState.middleAligned = true;
    levelState.innerAligned = false;
    levelState.selectedStringIndex = 0;
    levelState.allStringsStable = false;
    levelState.strings = [
      { name: 'Bass String', tension: 0.25, vibration: 0, state: 'LOOSE' },
      { name: 'Tenor String', tension: 0.52, vibration: 0, state: 'STABLE' },
      { name: 'Treble String', tension: 0.82, vibration: 0, state: 'EXCESSIVE' },
    ];
  } else if (levelNum === 7) {
    levelState.levelName = 'The Lost Star Chart';
    levelState.totalObjectives = 3;
    levelState.tolerance = 5.0;
    levelState.ringSpeed = 75;
    levelState.outerAngle = 20;
    levelState.middleAngle = 120;
    levelState.innerAngle = 260;
    levelState.outerTarget = 105;
    levelState.middleTarget = 225;
    levelState.innerTarget = 345;
    levelState.outerAligned = false;
    levelState.middleAligned = false;
    levelState.innerAligned = false;
    levelState.fragmentsCollected = 0;
    levelState.mapStage = 1;
    levelState.mapAttemptsLeft = 4;
    levelState.mapFailed = false;
    levelState.fragments = [
      { id: 0, label: 'Lyra (105°)', xNorm: 0.22, yNorm: 0.32, collected: false },
      { id: 1, label: 'Cygnus (225°)', xNorm: 0.78, yNorm: 0.35, collected: false },
      { id: 2, label: 'Aquila (345°)', xNorm: 0.5, yNorm: 0.78, collected: false },
    ];
  } else if (levelNum === 8) {
    levelState.levelName = 'The Grand Triumvirate';
    levelState.totalObjectives = 3;
    levelState.tolerance = 5.0;
    levelState.ringSpeed = 80;
    levelState.outerTarget = 80;
    levelState.innerTarget = 260;
    levelState.activeInstrumentIndex = 0;
    levelState.syncIndex = 0;
    levelState.timeLimitL8 = 90;
    levelState.timeOutL8 = false;
    levelState.instruments = [
      { name: 'Astrolabe I', outerAngle: 20, innerAngle: 200, outerCalib: 8, innerCalib: -6, aligned: false },
      { name: 'Astrolabe II', outerAngle: 140, innerAngle: 310, outerCalib: -12, innerCalib: 10, aligned: false },
      { name: 'Astrolabe III', outerAngle: 250, innerAngle: 90, outerCalib: 15, innerCalib: -14, aligned: false },
    ];
    levelState.outerAngle = levelState.instruments[0].outerAngle;
    levelState.innerAngle = levelState.instruments[0].innerAngle;
  } else {
    levelState.levelName = 'The Celestial Symphony';
    levelState.totalObjectives = 3;
    levelState.tolerance = 5.0;
    levelState.ringSpeed = 80;
    levelState.outerAngle = 30;
    levelState.innerAngle = 210;
    levelState.outerTarget = 110;
    levelState.innerTarget = 290;
    levelState.l9Stage = 1;
    levelState.tolerance = 3.5;
    levelState.l9StarsIdentified = 0;
    levelState.l9Freq = 280;
    levelState.l9TargetFreq = 330;
    levelState.l9Tension = 0.52;
    levelState.dawnLimit = 120;
    levelState.dawnExpired = false;
    levelState.temperature = 22;
    levelState.l9Stars = [
      { name: 'Polaris', xNorm: 0.25, yNorm: 0.22, isKey: true, identified: false },
      { name: 'Vega', xNorm: 0.42, yNorm: 0.16, isKey: false, identified: false },
      { name: 'Altair', xNorm: 0.58, yNorm: 0.18, isKey: true, identified: false },
      { name: 'Deneb', xNorm: 0.75, yNorm: 0.24, isKey: false, identified: false },
      { name: 'Rigel', xNorm: 0.34, yNorm: 0.34, isKey: false, identified: false },
      { name: 'Sirius', xNorm: 0.66, yNorm: 0.34, isKey: true, identified: false },
    ];
  } else {
    levelState.levelName = 'The Grand Observatory';
    levelState.totalObjectives = 3;
    levelState.tolerance = 3.5;
    levelState.ringSpeed = 85;
    levelState.outerAngle = 10;
    levelState.middleAngle = 130;
    levelState.innerAngle = 250;
    levelState.outerTarget = 45;
    levelState.middleTarget = 165;
    levelState.innerTarget = 285;
    levelState.l9Freq = 380;
    levelState.l9TargetFreq = 440;
    levelState.l9Tension = 0.52;
    levelState.temperature = 24;
    levelState.l10TimeLimit = 150;
    levelState.l10TimeOut = false;
  }
}

function handleMouseMove(event) {
  const rect = canvas.getBoundingClientRect();
  gameState.mouse.x = event.clientX - rect.left;
  gameState.mouse.y = event.clientY - rect.top;

  if (gameState.screen === 'playing' && !levelState.isComplete && levelState.currentLevel === 3) {
    const { boardY, sliderX, sliderW } = getSoundboardLayout(gameState.width, gameState.height);
    if (levelState.activeSliderIndex >= 0) {
      const ch = levelState.channels[levelState.activeSliderIndex];
      const t = Math.min(1, Math.max(0, (gameState.mouse.x - sliderX) / sliderW));
      ch.freq = ch.min + t * (ch.max - ch.min);
      canvas.style.cursor = 'grabbing';
      return;
    }
    for (let i = 0; i < 3; i++) {
      const sy = boardY + 46 + i * 58;
      if (
        gameState.mouse.x >= sliderX - 14 &&
        gameState.mouse.x <= sliderX + sliderW + 14 &&
        Math.abs(gameState.mouse.y - sy) <= 18
      ) {
        canvas.style.cursor = 'pointer';
        return;
      }
    }
  }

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

  if (gameState.screen === 'playing' && !levelState.isComplete && levelState.currentLevel === 3) {
    const { boardY, sliderX, sliderW } = getSoundboardLayout(gameState.width, gameState.height);
    for (let i = 0; i < 3; i++) {
      const sy = boardY + 46 + i * 58;
      if (
        gameState.mouse.x >= sliderX - 14 &&
        gameState.mouse.x <= sliderX + sliderW + 14 &&
        Math.abs(gameState.mouse.y - sy) <= 18
      ) {
        levelState.activeSliderIndex = i;
        const ch = levelState.channels[i];
        const t = Math.min(1, Math.max(0, (gameState.mouse.x - sliderX) / sliderW));
        ch.freq = ch.min + t * (ch.max - ch.min);
        playTone(ch.freq, 0.16, 0.08, 'sine');
        return;
      }
    }
  }

  if (gameState.screen === 'playing' && !levelState.isComplete && levelState.currentLevel === 9) {
    for (const s of levelState.l9Stars) {
      if (s.isKey && !s.identified) {
        const sx = s.xNorm * gameState.width;
        const sy = s.yNorm * gameState.height;
        if (Math.hypot(gameState.mouse.x - sx, gameState.mouse.y - sy) <= 22) {
          s.identified = true;
          levelState.l9StarsIdentified++;
          playTone(523 + levelState.l9StarsIdentified * 90, 0.22, 0.08, 'triangle');
          return;
        }
      }
    }
  }

  if (gameState.screen === 'playing' && !levelState.isComplete && !levelState.mapFailed && levelState.currentLevel === 7) {
    for (const inv of levelState.invalidMarkers) {
      const ix = inv.xNorm * gameState.width;
      const iy = inv.yNorm * gameState.height;
      if (Math.hypot(gameState.mouse.x - ix, gameState.mouse.y - iy) <= 22) {
        levelState.mapAttemptsLeft = Math.max(0, levelState.mapAttemptsLeft - 1);
        playTone(110, 0.22, 0.09, 'sawtooth');
        if (levelState.mapAttemptsLeft <= 0) {
          levelState.mapFailed = true;
        }
        return;
      }
    }
    for (const frag of levelState.fragments) {
      if (!frag.collected) {
        const fx = frag.xNorm * gameState.width;
        const fy = frag.yNorm * gameState.height;
        if (Math.hypot(gameState.mouse.x - fx, gameState.mouse.y - fy) <= 24) {
          frag.collected = true;
          levelState.fragmentsCollected++;
          playTone(523 + frag.id * 110, 0.22, 0.09, 'triangle');
          return;
        }
      }
    }
  }

  if (gameState.screen === 'playing' && !levelState.isComplete && levelState.currentLevel === 6) {
    const panelX = gameState.width - 270;
    const panelY = 90;
    for (let i = 0; i < 3; i++) {
      const sy = panelY + 46 + i * 54;
      if (
        gameState.mouse.x >= panelX + 18 &&
        gameState.mouse.x <= panelX + 232 &&
        Math.abs(gameState.mouse.y - sy) <= 20
      ) {
        levelState.selectedStringIndex = i;
        const st = levelState.strings[i];
        st.vibration = 1.0;
        const t = Math.min(1, Math.max(0, (gameState.mouse.x - (panelX + 24)) / 180));
        const delta = t - st.tension;
        st.tension = t;
        // Connected strings coupling: adjacent strings shift by 25% of delta
        if (i > 0) {
          levelState.strings[i - 1].tension = Math.min(1, Math.max(0, levelState.strings[i - 1].tension + delta * 0.25));
        }
        if (i < 2) {
          levelState.strings[i + 1].tension = Math.min(1, Math.max(0, levelState.strings[i + 1].tension + delta * 0.25));
        }
        playTone(160 + st.tension * 320, 0.22, 0.08, 'triangle');
        return;
      }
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
  if (levelState.activeSliderIndex >= 0) {
    levelState.activeSliderIndex = -1;
    canvas.style.cursor = 'default';
  }
  if (levelState.activeDragRing) {
    levelState.activeDragRing = null;
    canvas.style.cursor = levelState.hoveredRing ? 'grab' : 'default';
  }
}

function handleKeyDown(event) {
  gameState.keys[event.code] = true;

  if (event.code === 'Space' || event.code === 'Enter') {
    if (gameState.screen === 'playing' && levelState.currentLevel === 3 && !levelState.isComplete) {
      attemptLevel3Lock();
    } else if (gameState.screen === 'playing' && levelState.currentLevel === 8 && !levelState.isComplete && !levelState.timeOutL8) {
      const cur = levelState.instruments[levelState.activeInstrumentIndex];
      if (levelState.activeInstrumentIndex === levelState.syncIndex && cur.aligned) {
        levelState.syncIndex++;
        playTone(440 + levelState.syncIndex * 80, 0.24, 0.08, 'triangle');
      } else {
        levelState.elapsedTime += 4.0;
        playTone(110, 0.2, 0.08, 'sawtooth');
      }
    }
  }
  if (event.code === 'KeyC' && gameState.screen === 'playing' && levelState.currentLevel === 5) {
    if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
      levelState.thermalCompensated = true;
      levelState.compTimer = 4.0;
      levelState.compCooldown = 6.0;
      playTone(392, 0.2, 0.08, 'triangle');
    }
  }
  if (event.code === 'KeyM') {
    levelState.isMuted = !levelState.isMuted;
  }
  if (event.code === 'Digit1') {
    levelState.selectedStarIndex = 0;
    levelState.selectedStringIndex = 0;
    if (levelState.currentLevel === 8) switchInstrument(0);
  }
  if (event.code === 'Digit2') {
    levelState.selectedStarIndex = 1;
    levelState.selectedStringIndex = 1;
    if (levelState.currentLevel === 8) switchInstrument(1);
  }
  if (event.code === 'Digit3') {
    levelState.selectedStarIndex = 2;
    levelState.selectedStringIndex = 2;
    if (levelState.currentLevel === 8) switchInstrument(2);
  }

  if (event.code === 'KeyP' && gameState.screen === 'playing' && !levelState.isComplete) {
    levelState.isPaused = !levelState.isPaused;
  }
  if (event.code === 'Escape') {
    if (gameState.screen === 'playing' && !levelState.isComplete) {
      levelState.isPaused = !levelState.isPaused;
    } else if (gameState.screen === 'instructions' || gameState.screen === 'levelSelect') {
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

function updateLevel3(dt) {
  if (levelState.penaltyFlashTimer > 0) {
    levelState.penaltyFlashTimer = Math.max(0, levelState.penaltyFlashTimer - dt);
  }

  const rate = 65 * dt;
  if (gameState.keys['KeyA'] && !levelState.channels[0].locked) levelState.channels[0].freq -= rate;
  if (gameState.keys['KeyD'] && !levelState.channels[0].locked) levelState.channels[0].freq += rate;
  if (gameState.keys['KeyW'] && !levelState.channels[1].locked) levelState.channels[1].freq -= rate;
  if (gameState.keys['KeyS'] && !levelState.channels[1].locked) levelState.channels[1].freq += rate;
  if (gameState.keys['ArrowLeft'] && !levelState.channels[2].locked) levelState.channels[2].freq -= rate;
  if (gameState.keys['ArrowRight'] && !levelState.channels[2].locked) levelState.channels[2].freq += rate;

  let lockedCount = 0;
  for (const ch of levelState.channels) {
    ch.freq = Math.min(ch.max, Math.max(ch.min, ch.freq));
    const wasAligned = ch.aligned;
    ch.aligned = ch.locked || Math.abs(ch.freq - ch.target) <= levelState.freqTolerance;
    if (!wasAligned && ch.aligned) {
      playTone(ch.target, 0.2, 0.07, 'triangle');
    }
    if (ch.locked) lockedCount++;
  }
  levelState.completedObjectives = lockedCount;
}

function switchInstrument(idx) {
  if (levelState.currentLevel !== 8 || idx < 0 || idx > 2) return;
  const prev = levelState.instruments[levelState.activeInstrumentIndex];
  prev.outerAngle = levelState.outerAngle;
  prev.innerAngle = levelState.innerAngle;
  levelState.activeInstrumentIndex = idx;
  const next = levelState.instruments[idx];
  levelState.outerAngle = next.outerAngle;
  levelState.innerAngle = next.innerAngle;
  playTone(330 + idx * 75, 0.14, 0.06, 'sine');
}

function updateCurrentLevel(dt) {
  if (gameState.screen !== 'playing' || levelState.isPaused || levelState.isComplete) return;

  levelState.elapsedTime += dt;

  if (levelState.currentLevel === 3) {
    updateLevel3(dt);
    return;
  }

  if (levelState.currentLevel === 4) {
    // Horizontal & vertical moving astrolabe platform
    const prevX = levelState.obsX;
    const prevY = levelState.obsY;
    const ampX = Math.min(180, gameState.width * 0.18);
    const ampY = Math.min(90, gameState.height * 0.11);
    levelState.obsX = gameState.width * 0.5 + Math.sin(levelState.elapsedTime * 0.7) * ampX;
    levelState.obsY = gameState.height * 0.48 + Math.sin(levelState.elapsedTime * 1.15) * ampY;
    levelState.obsVx = (levelState.obsX - prevX) / Math.max(dt, 0.001);
    levelState.obsVy = (levelState.obsY - prevY) / Math.max(dt, 0.001);

    // Moving star markers
    levelState.obsStarDrift = (levelState.elapsedTime * 18) % 360;
    levelState.outerTarget = normalizeAngle(90 + levelState.obsStarDrift);
    levelState.innerTarget = normalizeAngle(270 - levelState.obsStarDrift);

    // Safe alignment zone check
    const sz = levelState.obsSafeZone;
    sz.x = gameState.width * 0.5 + (levelState.obsStage === 1 ? -90 : levelState.obsStage === 2 ? 90 : 0);
    sz.y = gameState.height * 0.48;
    levelState.obsInSafeZone = Math.hypot(levelState.obsX - sz.x, levelState.obsY - sz.y) <= sz.r;

    // Collision detection against moving workshop obstacles
    if (levelState.obsCollisionFlash > 0) {
      levelState.obsCollisionFlash = Math.max(0, levelState.obsCollisionFlash - dt);
    }
    const { outerRadius } = getAstrolabeGeometry(gameState.width, gameState.height);
    const beamY = gameState.height * 0.28 + Math.sin(levelState.elapsedTime * 1.6) * 50;
    const beamX = gameState.width * 0.5 + Math.cos(levelState.elapsedTime * 0.9) * (gameState.width * 0.26);
    const obs2X = gameState.width * 0.5 - Math.cos(levelState.elapsedTime * 1.1) * (gameState.width * 0.22);
    const obs2Y = gameState.height * 0.68 + Math.sin(levelState.elapsedTime * 1.3) * 35;

    const hit1 = Math.hypot(levelState.obsX - beamX, levelState.obsY - beamY) < outerRadius + 18;
    const hit2 = Math.hypot(levelState.obsX - obs2X, levelState.obsY - obs2Y) < outerRadius + 18;

    if ((hit1 || hit2) && levelState.obsCollisionFlash <= 0) {
      levelState.obsCollisionFlash = 0.6;
      levelState.completionHoldTime = 0;
      levelState.obsAttemptsLeft = Math.max(0, levelState.obsAttemptsLeft - 1);
      playTone(110, 0.22, 0.09, 'sawtooth');
      if (levelState.obsAttemptsLeft <= 0) {
        levelState.obsFailed = true;
      }
    }
  }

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

  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    // Workshop temperature simulation (multiple transitions: 22°C -> 38°C -> 10°C)
    levelState.tempCycleTimer += dt;
    const cyclePos = levelState.tempCycleTimer % 10;
    levelState.tempWarningActive = cyclePos >= 7.5;

    const phase = Math.floor(levelState.tempCycleTimer / 10) % 3;
    levelState.targetTemperature = phase === 0 ? 22 : phase === 1 ? 38 : 10;
    levelState.temperature += (levelState.targetTemperature - levelState.temperature) * Math.min(1, dt * 1.8);

    // Different ring expansion rates (Outer expands faster than Inner)
    levelState.thermalScaleOuter = 1 + (levelState.temperature - 22) * 0.0095;
    levelState.thermalScaleInner = 1 + (levelState.temperature - 22) * 0.0045;
    levelState.thermalScale = levelState.thermalScaleOuter;

    // Temperature compensation cooldown & active timer
    if (levelState.compTimer > 0) {
      levelState.compTimer = Math.max(0, levelState.compTimer - dt);
      if (levelState.compTimer <= 0) levelState.thermalCompensated = false;
    }
    if (levelState.compCooldown > 0) {
      levelState.compCooldown = Math.max(0, levelState.compCooldown - dt);
    }
  }

  // Alignment detection (Level 5 includes different thermal drift rates + compensation)
  const compFactor = levelState.thermalCompensated ? 0.3 : 1.0;
  const outerThermalOffset =
    levelState.currentLevel === 5 ? (levelState.temperature - 22) * 0.95 * compFactor : 0;
  const innerThermalOffset =
    levelState.currentLevel === 5 ? (levelState.temperature - 22) * 0.55 * compFactor : 0;
  levelState.outerAligned =
    angleDiff(levelState.outerAngle + outerThermalOffset, levelState.outerTarget) <= levelState.tolerance;
  levelState.middleAligned =
    levelState.currentLevel < 2 ||
    angleDiff(levelState.middleAngle, levelState.middleTarget) <= levelState.tolerance;
  levelState.innerAligned =
    angleDiff(levelState.innerAngle - innerThermalOffset, levelState.innerTarget) <= levelState.tolerance;

  if (levelState.currentLevel === 2 || levelState.currentLevel === 3) {
    levelState.completedObjectives =
      (levelState.outerAligned ? 1 : 0) +
      (levelState.middleAligned ? 1 : 0) +
      (levelState.innerAligned ? 1 : 0);
  } else {
    levelState.completedObjectives =
      (levelState.outerAligned ? 1 : 0) + (levelState.innerAligned ? 1 : 0);
  }

  if (levelState.currentLevel === 8) {
    if (levelState.elapsedTime >= levelState.timeLimitL8 && !levelState.isComplete) {
      levelState.timeOutL8 = true;
      return;
    }

    const cur = levelState.instruments[levelState.activeInstrumentIndex];
    cur.outerAngle = levelState.outerAngle;
    cur.innerAngle = levelState.innerAngle;

    let alignedInstruments = 0;
    for (let i = 0; i < levelState.instruments.length; i++) {
      const inst = levelState.instruments[i];
      // Interconnected calibration drift for unlocked instruments
      if (i >= levelState.syncIndex) {
        inst.outerCalib += Math.sin(gameState.time * 1.5 + i) * 0.25 * dt;
      }
      const oOk = angleDiff(inst.outerAngle + inst.outerCalib, levelState.outerTarget) <= levelState.tolerance;
      const iOk = angleDiff(inst.innerAngle + inst.innerCalib, levelState.innerTarget) <= levelState.tolerance;
      inst.aligned = oOk && iOk;
      if (inst.aligned) alignedInstruments++;
    }
    levelState.outerAligned = angleDiff(cur.outerAngle + cur.outerCalib, levelState.outerTarget) <= levelState.tolerance;
    levelState.innerAligned = angleDiff(cur.innerAngle + cur.innerCalib, levelState.innerTarget) <= levelState.tolerance;
    levelState.completedObjectives = levelState.syncIndex;
  }

  if (levelState.currentLevel === 9) {
    if (levelState.elapsedTime >= levelState.dawnLimit && !levelState.isComplete) {
      levelState.dawnExpired = true;
      return;
    }

    // Complex star-bearing calculations from key reference stars
    const { cx, cy } = getAstrolabeGeometry(gameState.width, gameState.height);
    const pStar = levelState.l9Stars[0];
    const sStar = levelState.l9Stars[5];
    const bearing1 = normalizeAngle(
      (Math.atan2(pStar.yNorm * gameState.height - cy, pStar.xNorm * gameState.width - cx) * 180) / Math.PI +
        (levelState.l9Stage === 2 ? 25 : 0)
    );
    const bearing2 = normalizeAngle(
      (Math.atan2(sStar.yNorm * gameState.height - cy, sStar.xNorm * gameState.width - cx) * 180) / Math.PI +
        (levelState.l9Stage === 2 ? -25 : 0)
    );
    levelState.outerTarget = Math.round(bearing1);
    levelState.innerTarget = Math.round(bearing2);

    levelState.temperature = 26 + Math.sin(levelState.elapsedTime * 0.45) * 8;
    if (gameState.keys['KeyW']) levelState.l9Tension = Math.min(1, levelState.l9Tension + 0.4 * dt);
    if (gameState.keys['KeyS']) levelState.l9Tension = Math.max(0, levelState.l9Tension - 0.4 * dt);
    if (gameState.keys['KeyQ']) levelState.l9Freq = Math.max(220, levelState.l9Freq - 55 * dt);
    if (gameState.keys['KeyE']) levelState.l9Freq = Math.min(440, levelState.l9Freq + 55 * dt);

    const tensionOk = levelState.l9Tension >= 0.38 && levelState.l9Tension <= 0.68;
    const freqOk = Math.abs(levelState.l9Freq - levelState.l9TargetFreq) <= 6;
    const thermalDrift = (levelState.temperature - 22) * 0.6;
    levelState.outerAligned =
      angleDiff(levelState.outerAngle + thermalDrift, levelState.outerTarget) <= levelState.tolerance;
    levelState.innerAligned =
      angleDiff(levelState.innerAngle - thermalDrift, levelState.innerTarget) <= levelState.tolerance;
    levelState.completedObjectives =
      (levelState.l9StarsIdentified === 3 ? 1 : 0) +
      (levelState.outerAligned && levelState.innerAligned ? 1 : 0) +
      (tensionOk && freqOk ? 1 : 0);
  }

  if (levelState.currentLevel === 10) {
    if (levelState.elapsedTime >= levelState.l10TimeLimit && !levelState.isComplete) {
      levelState.l10TimeOut = true;
      return;
    }
    levelState.temperature = 24 + Math.sin(levelState.elapsedTime * 0.5) * 10;
    if (gameState.keys['KeyQ']) levelState.l9Freq = Math.max(220, levelState.l9Freq - 60 * dt);
    if (gameState.keys['KeyE']) levelState.l9Freq = Math.min(480, levelState.l9Freq + 60 * dt);
    if (gameState.keys['KeyR']) levelState.l9Tension = Math.min(1, levelState.l9Tension + 0.4 * dt);
    if (gameState.keys['KeyF']) levelState.l9Tension = Math.max(0, levelState.l9Tension - 0.4 * dt);

    const thermalDrift = (levelState.temperature - 22) * 0.5;
    levelState.outerAligned =
      angleDiff(levelState.outerAngle + thermalDrift, levelState.outerTarget) <= levelState.tolerance;
    levelState.middleAligned =
      angleDiff(levelState.middleAngle, levelState.middleTarget) <= levelState.tolerance;
    levelState.innerAligned =
      angleDiff(levelState.innerAngle - thermalDrift, levelState.innerTarget) <= levelState.tolerance;
    levelState.completedObjectives =
      (levelState.outerAligned ? 1 : 0) +
      (levelState.middleAligned ? 1 : 0) +
      (levelState.innerAligned ? 1 : 0);
  }

  const allAligned =
    levelState.currentLevel === 1 || levelState.currentLevel === 5
      ? levelState.outerAligned && levelState.innerAligned
      : levelState.currentLevel === 6
        ? levelState.outerAligned && levelState.innerAligned && levelState.allStringsStable
        : levelState.currentLevel === 4
          ? levelState.outerAligned && levelState.innerAligned && levelState.obsInSafeZone
          : levelState.currentLevel === 7
            ? levelState.fragmentsCollected === 3 &&
              levelState.outerAligned &&
              levelState.middleAligned &&
              levelState.innerAligned
            : levelState.currentLevel === 8
              ? levelState.syncIndex >= 3 && levelState.instruments.every((inst) => inst.aligned)
              : levelState.currentLevel === 9
                ? levelState.l9StarsIdentified === 3 &&
                  levelState.outerAligned &&
                  levelState.innerAligned &&
                  levelState.l9Tension >= 0.38 &&
                  levelState.l9Tension <= 0.68 &&
                  Math.abs(levelState.l9Freq - levelState.l9TargetFreq) <= 8
                : levelState.currentLevel === 10
                  ? levelState.outerAligned &&
                    levelState.middleAligned &&
                    levelState.innerAligned &&
                    levelState.l9Tension >= 0.38 &&
                    levelState.l9Tension <= 0.68 &&
                    Math.abs(levelState.l9Freq - levelState.l9TargetFreq) <= 6
                  : levelState.triangulationSuccess;

  if (allAligned && !levelState.obsFailed) {
    levelState.completionHoldTime += dt;
    levelState.completionAnimProgress = Math.min(1, levelState.completionHoldTime / 0.65);
    if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
      levelState.stabilityProgress = Math.min(1, levelState.completionHoldTime / 1.1);
    }
    const holdRequired = levelState.currentLevel === 5 ? 1.1 : 0.65;
    if (levelState.completionHoldTime >= holdRequired) {
      if (levelState.currentLevel === 4 && levelState.obsStage < 3) {
        levelState.obsStage++;
        levelState.completionHoldTime = 0;
        levelState.completionAnimProgress = 0;
        playTone(440, 0.25, 0.08, 'triangle');
      } else if (levelState.currentLevel === 7 && levelState.mapStage < 2) {
        levelState.mapStage++;
        levelState.outerTarget = 60;
        levelState.middleTarget = 180;
        levelState.innerTarget = 300;
        levelState.completionHoldTime = 0;
        playTone(523, 0.28, 0.09, 'triangle');
      } else if (levelState.currentLevel === 9 && levelState.l9Stage < 2) {
        levelState.l9Stage++;
        levelState.outerTarget = 55;
        levelState.innerTarget = 235;
        levelState.l9TargetFreq = 396;
        levelState.completionHoldTime = 0;
        playTone(587, 0.28, 0.09, 'triangle');
      } else if (levelState.currentLevel === 5 && levelState.tempStage < 3) {
        levelState.tempStage++;
        levelState.outerTarget = normalizeAngle(levelState.outerTarget + 65);
        levelState.innerTarget = normalizeAngle(levelState.innerTarget - 50);
        levelState.completionHoldTime = 0;
        levelState.stabilityProgress = 0;
        playTone(523, 0.28, 0.09, 'triangle');
      } else {
        levelState.isComplete = true;
        playerState.score += levelState.currentLevel * 100;
        if (!playerState.completedLevels.includes(levelState.currentLevel)) {
          playerState.completedLevels.push(levelState.currentLevel);
        }
        if (levelState.currentLevel < 10 && playerState.unlockedLevels < levelState.currentLevel + 1) {
          playerState.unlockedLevels = levelState.currentLevel + 1;
        }
        saveProgress();
        playChordChime();
      }
    }
  } else {
    levelState.completionHoldTime = 0;
    levelState.completionAnimProgress = 0;
    if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
      levelState.stabilityProgress = Math.max(0, levelState.stabilityProgress - dt * 0.6);
    }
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
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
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
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }

  // Center pin
  ctx.fillStyle = CONFIG.palette.brassLight;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();

  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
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

  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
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
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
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
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }

  // Score & Progress badge on Title Screen
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `14px ${CONFIG.fonts.ui}`;
  ctx.fillStyle = CONFIG.palette.brassLight;
  ctx.fillText(
    `Score: ${playerState.score}   •   Completed: ${playerState.completedLevels.length}/10   •   Unlocked: Level ${playerState.unlockedLevels}`,
    w * 0.5,
    h * 0.545
  );
  ctx.restore();

  // Action Buttons
  const btnW = 240;
  const btnH = 46;
  const btnX = w * 0.5 - btnW / 2;

  drawButton('start', btnX, h * 0.59, btnW, btnH, `PLAY LEVEL ${playerState.unlockedLevels}`, () => {
    levelState.currentLevel = playerState.unlockedLevels;
    setScreen('playing');
  });

  drawButton('levelSelect', btnX, h * 0.59 + 58, btnW, btnH, 'SELECT LEVEL', () => {
    setScreen('levelSelect');
  });

  drawButton('instructions', btnX, h * 0.59 + 116, btnW, btnH, 'INSTRUCTIONS', () => {
    setScreen('instructions');
  });
}

function renderLevelSelectScreen(w, h) {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.72)';
  ctx.fillRect(0, 0, w, h);

  const panelW = Math.min(720, w * 0.92);
  const panelH = 380;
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
  ctx.font = `700 26px ${CONFIG.fonts.display}`;
  ctx.fillText('SELECT LEVEL', w * 0.5, panelY + 42);

  ctx.fillStyle = CONFIG.palette.textSecondary;
  ctx.font = `14px ${CONFIG.fonts.ui}`;
  ctx.fillText(
    `Score: ${playerState.score}   •   Completed: ${playerState.completedLevels.length}/10`,
    w * 0.5,
    panelY + 72
  );
  ctx.restore();

  const cols = 5;
  const cellW = 116;
  const cellH = 62;
  const gap = 16;
  const gridW = cols * cellW + (cols - 1) * gap;
  const startX = w * 0.5 - gridW / 2;
  const startY = panelY + 105;

  for (let i = 1; i <= 10; i++) {
    const col = (i - 1) % cols;
    const row = Math.floor((i - 1) / cols);
    const bx = startX + col * (cellW + gap);
    const by = startY + row * (cellH + gap);
    const unlocked = i <= playerState.unlockedLevels;
    const done = playerState.completedLevels.includes(i);
    const label = unlocked ? `LVL ${i}${done ? ' ✓' : ''}` : `🔒 ${i}`;

    drawButton(`lvl_${i}`, bx, by, cellW, cellH, label, () => {
      if (unlocked) {
        levelState.currentLevel = i;
        setScreen('playing');
      } else {
        playTone(130, 0.14, 0.05, 'sawtooth');
      }
    });
  }

  drawButton('backFromSelect', w * 0.5 - 100, panelY + panelH - 64, 200, 44, 'BACK', () => {
    setScreen('title');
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
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }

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
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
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

  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
}

function renderAstrolabePuzzle(w, h) {
  const { cx, cy, outerRadius, middleRadius, innerRadius } = getAstrolabeGeometry(w, h);

  // Level 4: Moving observatory platform, hazard orb, and movement indicator animations
  if (levelState.currentLevel === 4) {
    ctx.save();
    // Moving platform rail & brass carriage
    ctx.strokeStyle = levelState.obsCollisionFlash > 0 ? '#ff6b6b' : 'rgba(212, 175, 55, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius + 36, 0, Math.PI * 2);
    ctx.stroke();

    // Velocity movement indicator arrow
    const vLen = Math.min(55, Math.hypot(levelState.obsVx, levelState.obsVy) * 0.35);
    if (vLen > 4) {
      const vAngle = Math.atan2(levelState.obsVy, levelState.obsVx);
      const ax = cx + Math.cos(vAngle) * (outerRadius + 40);
      const ay = cy + Math.sin(vAngle) * (outerRadius + 40);
      ctx.strokeStyle = CONFIG.palette.brassLight;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + Math.cos(vAngle) * vLen, ay + Math.sin(vAngle) * vLen);
      ctx.stroke();
    }

    // Safe alignment zone
    const sz = levelState.obsSafeZone;
    ctx.strokeStyle = levelState.obsInSafeZone ? '#82e6aa' : 'rgba(130, 230, 170, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(sz.x, sz.y, sz.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = levelState.obsInSafeZone ? '#82e6aa' : 'rgba(130, 230, 170, 0.65)';
    ctx.font = `600 12px ${CONFIG.fonts.ui}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      `SAFE ZONE (STAGE ${levelState.obsStage}/3) • ATTEMPTS: ${levelState.obsAttemptsLeft}`,
      sz.x,
      sz.y - sz.r - 10
    );

    // Drifting collision hazard orbs (2 moving workshop obstacles)
    const beamY = h * 0.28 + Math.sin(levelState.elapsedTime * 1.6) * 50;
    const beamX = w * 0.5 + Math.cos(levelState.elapsedTime * 0.9) * (w * 0.26);
    const obs2X = w * 0.5 - Math.cos(levelState.elapsedTime * 1.1) * (w * 0.22);
    const obs2Y = h * 0.68 + Math.sin(levelState.elapsedTime * 1.3) * 35;

    [
      { x: beamX, y: beamY },
      { x: obs2X, y: obs2Y },
    ].forEach((obs) => {
      ctx.fillStyle = levelState.obsCollisionFlash > 0 ? '#ff6b6b' : 'rgba(255, 120, 90, 0.85)';
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, 16, 0, Math.PI * 2);
      ctx.fill();
    });

    if (levelState.obsCollisionFlash > 0) {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = `700 16px ${CONFIG.fonts.display}`;
      ctx.fillText('COLLISION! -1 ATTEMPT', cx, cy - outerRadius - 46);
    }
    if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
  }

  // Level 9: Large 6-star constellation & key reference star identification
  if (levelState.currentLevel === 9) {
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    levelState.l9Stars.forEach((s, i) => {
      const sx = s.xNorm * w;
      const sy = s.yNorm * h;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();

    for (const s of levelState.l9Stars) {
      const sx = s.xNorm * w;
      const sy = s.yNorm * h;
      ctx.fillStyle = s.identified ? '#82e6aa' : s.isKey ? CONFIG.palette.brassLight : 'rgba(244, 241, 222, 0.55)';
      ctx.beginPath();
      ctx.arc(sx, sy, s.isKey ? 8 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (s.isKey && !s.identified) {
        ctx.strokeStyle = CONFIG.palette.brassLight;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 14 + Math.sin(gameState.time * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = s.identified ? '#82e6aa' : CONFIG.palette.textSecondary;
      ctx.font = `11px ${CONFIG.fonts.ui}`;
      ctx.textAlign = 'center';
      ctx.fillText(s.name, sx, sy - 16);
    }
    ctx.restore();
  }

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
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }

  // Target star bearing indicators (Level 7 hides missing stars until fragments are collected)
  const l7OuterReady = levelState.currentLevel !== 7 || levelState.fragments[0].collected;
  const l7MidReady = levelState.currentLevel !== 7 || levelState.fragments[1].collected;
  const l7InnerReady = levelState.currentLevel !== 7 || levelState.fragments[2].collected;

  if (l7OuterReady) {
    renderTargetStar(
      cx,
      cy,
      outerRadius + 20,
      levelState.outerTarget,
      levelState.outerAligned,
      `OUTER ${levelState.outerTarget}°`
    );
  }
  if (levelState.currentLevel >= 2 && l7MidReady) {
    renderTargetStar(
      cx,
      cy,
      middleRadius + 16,
      levelState.middleTarget,
      levelState.middleAligned,
      `MID ${levelState.middleTarget}°`
    );
  }
  if (l7InnerReady) {
    renderTargetStar(
      cx,
      cy,
      innerRadius - 22,
      levelState.innerTarget,
      levelState.innerAligned,
      `INNER ${levelState.innerTarget}°`
    );
  }

  // Level 7: Collectible coordinate fragments floating in the workshop
  if (levelState.currentLevel === 7) {
    for (const frag of levelState.fragments) {
      if (!frag.collected) {
        const fx = frag.xNorm * w;
        const fy = frag.yNorm * h + Math.sin(gameState.time * 3 + frag.id) * 6;
        ctx.save();
        ctx.fillStyle = CONFIG.palette.brassLight;
        ctx.shadowColor = CONFIG.palette.brassGlow;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(fx, fy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = CONFIG.palette.textPrimary;
        ctx.font = `600 12px ${CONFIG.fonts.ui}`;
        ctx.textAlign = 'center';
        ctx.fillText(`? ${frag.label}`, fx, fy - 18);
        ctx.restore();
      }
    }

    // Invalid decoy reference markers
    for (const inv of levelState.invalidMarkers) {
      const ix = inv.xNorm * w;
      const iy = inv.yNorm * h + Math.sin(gameState.time * 2.5) * 5;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 120, 90, 0.78)';
      ctx.beginPath();
      ctx.arc(ix, iy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 150, 120, 0.9)';
      ctx.font = `600 11px ${CONFIG.fonts.ui}`;
      ctx.textAlign = 'center';
      ctx.fillText(`✕ ${inv.label}`, ix, iy - 15);
      ctx.restore();
    }

    // Connected constellation map once all 3 valid fragments are collected
    if (levelState.fragmentsCollected === 3) {
      const p1 = getStarCoordinates(cx, cy, outerRadius + 20, levelState.outerTarget);
      const p2 = getStarCoordinates(cx, cy, middleRadius + 16, levelState.middleTarget);
      const p3 = getStarCoordinates(cx, cy, innerRadius - 22, levelState.innerTarget);
      ctx.save();
      ctx.strokeStyle = 'rgba(130, 230, 170, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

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
  if (levelState.currentLevel === 2) {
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
      if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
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
      if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
    }
  }

  // Centerpin
  ctx.save();
  ctx.fillStyle = CONFIG.palette.brassLight;
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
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
  ctx.fillText(
    levelState.currentLevel === 10 ? 'GRAND VICTORY!' : `LEVEL ${levelState.currentLevel} COMPLETE`,
    w * 0.5,
    panelY + 54
  );

  ctx.fillStyle = CONFIG.palette.textPrimary;
  ctx.font = `20px ${CONFIG.fonts.body}`;
  ctx.fillText(
    levelState.currentLevel === 10
      ? 'Master Luthier! All 10 celestial instruments are attuned.'
      : `All ${levelState.totalObjectives} objectives attuned in ${levelState.elapsedTime.toFixed(1)}s.`,
    w * 0.5,
    panelY + 106
  );
  ctx.fillStyle = CONFIG.palette.textSecondary;
  ctx.font = `15px ${CONFIG.fonts.ui}`;
  ctx.fillText(
    `Total Score: ${playerState.score}   |   Completed: ${playerState.completedLevels.length}/10`,
    w * 0.5,
    panelY + 146
  );
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }

  if (levelState.currentLevel === 1) {
    drawButton('nextLevel', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 2', () => {
      startLevel(2);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else if (levelState.currentLevel === 2) {
    drawButton('nextLevel3', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 3', () => {
      startLevel(3);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else if (levelState.currentLevel === 3) {
    drawButton('nextLevel4', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 4', () => {
      startLevel(4);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else if (levelState.currentLevel === 4) {
    drawButton('nextLevel5', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 5', () => {
      startLevel(5);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else if (levelState.currentLevel === 5) {
    drawButton('nextLevel6', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 6', () => {
      startLevel(6);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else if (levelState.currentLevel === 6) {
    drawButton('nextLevel7', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 7', () => {
      startLevel(7);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else if (levelState.currentLevel === 7) {
    drawButton('nextLevel8', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 8', () => {
      startLevel(8);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else if (levelState.currentLevel === 8) {
    drawButton('nextLevel9', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 9', () => {
      startLevel(9);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else if (levelState.currentLevel === 9) {
    drawButton('nextLevel10', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'NEXT: LEVEL 10', () => {
      startLevel(10);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  } else {
    drawButton('replay', w * 0.5 - 205, panelY + panelH - 72, 190, 44, 'PLAY AGAIN', () => {
      startLevel(10);
    });
    drawButton('menuComplete', w * 0.5 + 15, panelY + panelH - 72, 190, 44, 'MAIN MENU', () => {
      setScreen('title');
    });
  }
}

function renderLevel3(w, h) {
  const { boardX, boardY, boardW, boardH, sliderX, sliderW } = getSoundboardLayout(w, h);
  const starPositions = [
    { x: w * 0.28, y: h * 0.24, label: 'VEGA (220 Hz)' },
    { x: w * 0.5, y: h * 0.16, label: 'ALTAIR (330 Hz)' },
    { x: w * 0.72, y: h * 0.24, label: 'DENEB (440 Hz)' },
  ];

  // Star bearing connections from soundboard to celestial stars
  levelState.channels.forEach((ch, idx) => {
    const star = starPositions[idx];
    const originX = boardX + ((idx + 1) * boardW) / 4;
    const originY = boardY;

    ctx.save();
    ctx.strokeStyle = ch.aligned ? 'rgba(130, 230, 170, 0.75)' : 'rgba(230, 194, 101, 0.25)';
    ctx.lineWidth = ch.aligned ? 2.5 : 1.2;
    ctx.setLineDash(ch.aligned ? [] : [5, 6]);
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(star.x, star.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Star node
    ctx.fillStyle = ch.aligned ? '#82e6aa' : CONFIG.palette.candleCore;
    ctx.shadowColor = ch.aligned ? '#82e6aa' : CONFIG.palette.brassLight;
    ctx.shadowBlur = ch.aligned ? 18 : 10;
    ctx.beginPath();
    ctx.arc(star.x, star.y, ch.aligned ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = ch.aligned ? '#82e6aa' : CONFIG.palette.textPrimary;
    ctx.font = `600 12px ${CONFIG.fonts.ui}`;
    ctx.textAlign = 'center';
    ctx.fillText(star.label, star.x, star.y - 16);
    if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
  });

  // Wooden Acoustic Soundboard Panel
  ctx.save();
  ctx.fillStyle = levelState.penaltyFlashTimer > 0 ? 'rgba(120, 28, 28, 0.86)' : CONFIG.palette.panelBg;
  ctx.strokeStyle = levelState.penaltyFlashTimer > 0 ? '#ff6b6b' : CONFIG.palette.panelBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(boardX, boardY, boardW, boardH, 12);
  ctx.fill();
  ctx.stroke();

  // Final triangulation convergence at central focal point
  if (levelState.finalTriangulationReady) {
    const focalX = w * 0.5;
    const focalY = h * 0.38;
    starPositions.forEach((star) => {
      ctx.strokeStyle = 'rgba(130, 230, 170, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(star.x, star.y);
      ctx.lineTo(focalX, focalY);
      ctx.stroke();
    });
    ctx.fillStyle = '#82e6aa';
    ctx.beginPath();
    ctx.arc(focalX, focalY, 10 + Math.sin(gameState.time * 6) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Render each channel: label, target reference wave, live wave, and slider
  const activeTargetIdx = levelState.sequenceOrder[levelState.sequenceIndex];
  levelState.channels.forEach((ch, idx) => {
    const sy = boardY + 46 + idx * 58;
    const t = (ch.freq - ch.min) / (ch.max - ch.min);
    const knobX = sliderX + t * sliderW;
    const isSeqTarget = !levelState.finalTriangulationReady && idx === activeTargetIdx;

    // Channel label
    ctx.fillStyle = ch.locked
      ? '#82e6aa'
      : isSeqTarget
        ? CONFIG.palette.brassLight
        : CONFIG.palette.textPrimary;
    ctx.font = `600 13px ${CONFIG.fonts.ui}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${ch.name}${ch.locked ? ' [LOCKED]' : isSeqTarget ? ' ★' : ''}`, boardX + 18, sy - 6);
    ctx.fillStyle = CONFIG.palette.textSecondary;
    ctx.font = `12px ${CONFIG.fonts.ui}`;
    ctx.fillText(`${Math.round(ch.freq)} Hz / ${Math.round(ch.target)} Hz`, boardX + 18, sy + 12);

    // Target reference waveform (faint dashed)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const targetWaveFreq = ch.target / 38;
    for (let px = 0; px <= sliderW; px += 4) {
      const wy = sy + Math.sin((px / sliderW) * targetWaveFreq + gameState.time * 8) * 8;
      if (px === 0) ctx.moveTo(sliderX + px, wy);
      else ctx.lineTo(sliderX + px, wy);
    }
    ctx.stroke();

    // Live animated waveform
    ctx.strokeStyle = ch.aligned ? 'rgba(130, 230, 170, 0.85)' : 'rgba(230, 194, 101, 0.6)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const waveFreq = ch.freq / 38;
    for (let px = 0; px <= sliderW; px += 4) {
      const wy = sy + Math.sin((px / sliderW) * waveFreq + gameState.time * 8) * (ch.aligned ? 10 : 7);
      if (px === 0) ctx.moveTo(sliderX + px, wy);
      else ctx.lineTo(sliderX + px, wy);
    }
    ctx.stroke();

    // Slider track & brass knob
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sliderX, sy);
    ctx.lineTo(sliderX + sliderW, sy);
    ctx.stroke();

    ctx.fillStyle = ch.locked ? '#82e6aa' : ch.aligned ? '#b5f5cc' : CONFIG.palette.brassLight;
    ctx.beginPath();
    ctx.arc(knobX, sy, 9, 0, Math.PI * 2);
    ctx.fill();
  });
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }

  // Lock Note / Final Harmonize button
  const btnLabel = levelState.finalTriangulationReady
    ? 'HARMONIZE'
    : `LOCK STEP ${levelState.sequenceIndex + 1}/3`;
  drawButton('lockNote', boardX + boardW - 165, boardY - 48, 165, 38, btnLabel, () => {
    attemptLevel3Lock();
  });
}

function renderPlayingScreen(w, h) {
  if (levelState.currentLevel === 3) {
    renderLevel3(w, h);
  } else {
    renderAstrolabePuzzle(w, h);
  }

  // Level 5: Visual temperature effects & incoming thermal shift warning
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    const temp = levelState.temperature;
    if (temp > 26) {
      const alpha = Math.min(0.24, (temp - 26) * 0.018);
      ctx.fillStyle = `rgba(255, 110, 40, ${alpha})`;
      ctx.fillRect(0, 0, w, h);
    } else if (temp < 18) {
      const alpha = Math.min(0.24, (18 - temp) * 0.02);
      ctx.fillStyle = `rgba(80, 175, 255, ${alpha})`;
      ctx.fillRect(0, 0, w, h);
    }

    if (levelState.tempWarningActive && !levelState.isComplete) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 190, 70, 0.92)';
      ctx.font = `700 16px ${CONFIG.fonts.display}`;
      ctx.textAlign = 'center';
      ctx.fillText('⚠ THERMAL SHIFT INCOMING', w * 0.5, 44);
      ctx.restore();
    }
  }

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
  if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }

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
    if (levelState.currentLevel === 6) {
    const idx = levelState.selectedStringIndex;
    const st = levelState.strings[idx];
    let keyDelta = 0;
    if (gameState.keys['KeyW'] || gameState.keys['ArrowUp']) keyDelta = 0.45 * dt;
    if (gameState.keys['KeyS'] || gameState.keys['ArrowDown']) keyDelta = -0.45 * dt;

    if (keyDelta !== 0) {
      st.tension = Math.min(1, Math.max(0, st.tension + keyDelta));
      st.vibration = 0.8;
      if (idx > 0) {
        levelState.strings[idx - 1].tension = Math.min(1, Math.max(0, levelState.strings[idx - 1].tension + keyDelta * 0.25));
      }
      if (idx < 2) {
        levelState.strings[idx + 1].tension = Math.min(1, Math.max(0, levelState.strings[idx + 1].tension + keyDelta * 0.25));
      }
    }

    let stableCount = 0;
    let unstableCount = 0;
    for (const s of levelState.strings) {
      s.vibration = Math.max(0, s.vibration - dt * 1.4);
      if (s.tension < 0.38) {
        s.state = 'LOOSE';
        unstableCount++;
      } else if (s.tension > 0.68) {
        s.state = 'EXCESSIVE';
        unstableCount++;
      } else {
        s.state = 'STABLE';
        stableCount++;
      }
    }
    levelState.allStringsStable = stableCount === 3;

    // Acoustic feedback & alignment interruption: unstable strings cause ring jitter and reset hold
    if (unstableCount > 0) {
      const jitter = Math.sin(gameState.time * 18) * unstableCount * 14 * dt;
      levelState.outerAngle = normalizeAngle(levelState.outerAngle + jitter);
      levelState.innerAngle = normalizeAngle(levelState.innerAngle - jitter);
      if (levelState.completionHoldTime > 0) {
        levelState.completionHoldTime = 0;
        playTone(130, 0.16, 0.06, 'sawtooth');
      }
    }
  }

  if (levelState.currentLevel === 5) {
    rowY += 24;
    const tLabel =
      levelState.temperature > 26 ? 'Warm (Expanded)' : levelState.temperature < 18 ? 'Cool (Contracted)' : 'Neutral';
    ctx.fillStyle =
      levelState.temperature > 26 ? '#ff9f68' : levelState.temperature < 18 ? '#7cc6ff' : CONFIG.palette.textSecondary;
    ctx.fillText(
      `Temp: ${Math.round(levelState.temperature)}°C (${tLabel}) • Stage ${levelState.tempStage}/3`,
      34,
      rowY
    );
  }
  ctx.restore();

  if (levelState.currentLevel === 5 && !levelState.isComplete) {
    const compLabel = levelState.thermalCompensated
      ? `COMPENSATING (${levelState.compTimer.toFixed(1)}s)`
      : levelState.compCooldown > 0
        ? `COOLDOWN (${levelState.compCooldown.toFixed(1)}s)`
        : 'COMPENSATE (C)';
    drawButton('compensate', 20, 200, 210, 38, compLabel, () => {
      if (levelState.compCooldown <= 0 && !levelState.thermalCompensated) {
        levelState.thermalCompensated = true;
        levelState.compTimer = 4.0;
        levelState.compCooldown = 6.0;
        playTone(392, 0.2, 0.08, 'triangle');
      }
    });
  }
  }

  if (levelState.currentLevel === 6 && !levelState.isComplete) {
    const panelX = w - 270;
    const panelY = 90;
    ctx.save();
    ctx.fillStyle = CONFIG.palette.panelBg;
    ctx.strokeStyle = CONFIG.palette.panelBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, 250, 195, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CONFIG.palette.brassLight;
    ctx.font = `600 13px ${CONFIG.fonts.display}`;
    ctx.fillText('INSTRUMENT STRINGS (1-3)', panelX + 16, panelY + 24);

    levelState.strings.forEach((st, idx) => {
      const sy = panelY + 52 + idx * 52;
      const isSel = levelState.selectedStringIndex === idx;
      const stateColor =
        st.state === 'STABLE' ? '#82e6aa' : st.state === 'LOOSE' ? '#7cc6ff' : '#ff6b6b';

      ctx.fillStyle = isSel ? CONFIG.palette.brassLight : CONFIG.palette.textPrimary;
      ctx.font = `600 12px ${CONFIG.fonts.ui}`;
      ctx.fillText(`${idx + 1}. ${st.name}`, panelX + 16, sy - 10);

      ctx.fillStyle = stateColor;
      ctx.fillText(st.state, panelX + 172, sy - 10);

      // Dissonance zones (< 0.38 Loose, > 0.68 Excessive)
      ctx.fillStyle = 'rgba(255, 107, 107, 0.18)';
      ctx.fillRect(panelX + 24, sy, 180 * 0.38, 12);
      ctx.fillRect(panelX + 24 + 180 * 0.68, sy, 180 * 0.32, 12);

      // Vibrating string line
      ctx.strokeStyle = stateColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const vibAmp = (2 + st.vibration * 7) * (st.state === 'STABLE' ? 0.6 : 1.2);
      const vibFreq = 6 + st.tension * 18;
      for (let px = 0; px <= 180; px += 6) {
        const wy = sy + 6 + Math.sin((px / 180) * Math.PI) * Math.sin(gameState.time * vibFreq + px * 0.2) * vibAmp;
        if (px === 0) ctx.moveTo(panelX + 24 + px, wy);
        else ctx.lineTo(panelX + 24 + px, wy);
      }
      ctx.stroke();

      // Tension peg knob
      ctx.fillStyle = stateColor;
      ctx.beginPath();
      ctx.arc(panelX + 24 + st.tension * 180, sy + 6, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    if (!levelState.allStringsStable) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 120, 90, 0.92)';
      ctx.font = `700 15px ${CONFIG.fonts.display}`;
      ctx.textAlign = 'center';
      ctx.fillText('⚠ DISSONANCE DETECTED — BALANCE STRINGS', w * 0.5, 44);
      ctx.restore();
    }
  }

  if (levelState.currentLevel === 8 && !levelState.isComplete) {
    const panelX = w - 285;
    const panelY = 90;
    ctx.save();
    ctx.fillStyle = CONFIG.palette.panelBg;
    ctx.strokeStyle = CONFIG.palette.panelBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, 265, 200, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CONFIG.palette.brassLight;
    ctx.font = `600 13px ${CONFIG.fonts.display}`;
    const timeLeft = Math.max(0, levelState.timeLimitL8 - levelState.elapsedTime);
    ctx.fillText(`OVERVIEW • SYNC ${levelState.syncIndex}/3 • ${timeLeft.toFixed(1)}s`, panelX + 16, panelY + 24);

    levelState.instruments.forEach((inst, idx) => {
      const iy = panelY + 52 + idx * 48;
      const isAct = levelState.activeInstrumentIndex === idx;
      ctx.fillStyle = inst.aligned ? '#82e6aa' : isAct ? CONFIG.palette.brassLight : CONFIG.palette.textPrimary;
      ctx.font = `600 13px ${CONFIG.fonts.ui}`;
      ctx.fillText(`${idx + 1}. ${inst.name}${isAct ? ' ◀' : ''}`, panelX + 16, iy);

      ctx.fillStyle = inst.aligned ? '#82e6aa' : CONFIG.palette.textSecondary;
      ctx.font = `12px ${CONFIG.fonts.ui}`;
      ctx.fillText(
        `Calib: ${inst.outerCalib >= 0 ? '+' : ''}${inst.outerCalib}° / ${inst.innerCalib >= 0 ? '+' : ''}${inst.innerCalib}° • ${inst.aligned ? 'ALIGNED' : 'ADJUST'}`,
        panelX + 16,
        iy + 17
      );
    });
    ctx.restore();
  }

  if (levelState.currentLevel === 9 && !levelState.isComplete) {
    const panelX = w - 285;
    const panelY = 90;
    ctx.save();
    ctx.fillStyle = CONFIG.palette.panelBg;
    ctx.strokeStyle = CONFIG.palette.panelBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, 265, 165, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CONFIG.palette.brassLight;
    ctx.font = `600 13px ${CONFIG.fonts.display}`;
    ctx.fillText(`SYMPHONY HUD • STAGE ${levelState.l9Stage}/2`, panelX + 16, panelY + 26);

    ctx.fillStyle = levelState.l9StarsIdentified === 3 ? '#82e6aa' : CONFIG.palette.textPrimary;
    ctx.font = `13px ${CONFIG.fonts.ui}`;
    ctx.fillText(`Key Stars ID'd: ${levelState.l9StarsIdentified}/3 (Click halos)`, panelX + 16, panelY + 54);
    ctx.fillStyle = Math.abs(levelState.l9Freq - levelState.l9TargetFreq) <= 8 ? '#82e6aa' : CONFIG.palette.textPrimary;
    ctx.fillText(`Freq (Q/E): ${Math.round(levelState.l9Freq)} / ${levelState.l9TargetFreq} Hz`, panelX + 16, panelY + 80);
    ctx.fillStyle = levelState.l9Tension >= 0.38 && levelState.l9Tension <= 0.68 ? '#82e6aa' : '#ff8c69';
    ctx.fillText(`Tension (W/S): ${Math.round(levelState.l9Tension * 100)}% (38-68%)`, panelX + 16, panelY + 106);
    ctx.fillStyle = CONFIG.palette.textSecondary;
    ctx.fillText(`Workshop Temp: ${Math.round(levelState.temperature)}°C`, panelX + 16, panelY + 132);
    const dawnLeft = Math.max(0, levelState.dawnLimit - levelState.elapsedTime);
    ctx.fillStyle = dawnLeft < 25 ? '#ff8c69' : CONFIG.palette.textSecondary;
    ctx.fillText(`Dawn Countdown: ${dawnLeft.toFixed(1)}s`, panelX + 16, panelY + 152);
    ctx.restore();
  }

  if (levelState.currentLevel === 10 && !levelState.isComplete) {
    const panelX = w - 285;
    const panelY = 90;
    ctx.save();
    ctx.fillStyle = CONFIG.palette.panelBg;
    ctx.strokeStyle = CONFIG.palette.brassLight;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, 265, 150, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CONFIG.palette.brassLight;
    ctx.font = `600 13px ${CONFIG.fonts.display}`;
    ctx.fillText('GRAND FINALE SYSTEMS', panelX + 16, panelY + 26);

    ctx.font = `13px ${CONFIG.fonts.ui}`;
    ctx.fillStyle = Math.abs(levelState.l9Freq - levelState.l9TargetFreq) <= 6 ? '#82e6aa' : CONFIG.palette.textPrimary;
    ctx.fillText(`Freq (Q/E): ${Math.round(levelState.l9Freq)} / ${levelState.l9TargetFreq} Hz`, panelX + 16, panelY + 54);
    ctx.fillStyle = levelState.l9Tension >= 0.38 && levelState.l9Tension <= 0.68 ? '#82e6aa' : '#ff8c69';
    ctx.fillText(`Tension (R/F): ${Math.round(levelState.l9Tension * 100)}% (38-68%)`, panelX + 16, panelY + 80);
    ctx.fillStyle = CONFIG.palette.textSecondary;
    ctx.fillText(`Temp: ${Math.round(levelState.temperature)}°C`, panelX + 16, panelY + 106);
    const tLeft = Math.max(0, levelState.l10TimeLimit - levelState.elapsedTime);
    ctx.fillStyle = tLeft < 30 ? '#ff8c69' : CONFIG.palette.textSecondary;
    ctx.fillText(`Time Left: ${tLeft.toFixed(1)}s`, panelX + 16, panelY + 132);
    ctx.restore();
  }

  drawButton('pause', w - 370, 20, 110, 38, levelState.isPaused ? 'RESUME' : 'PAUSE', () => {
    levelState.isPaused = !levelState.isPaused;
  });

  drawButton('mute', w - 250, 20, 110, 38, levelState.isMuted ? 'UNMUTE' : 'MUTE', () => {
    levelState.isMuted = !levelState.isMuted;
  });

  drawButton('menu', w - 130, 20, 110, 38, 'MENU', () => {
    setScreen('title');
  });

  if (levelState.isPaused && !levelState.isComplete) {
    ctx.fillStyle = 'rgba(5, 8, 20, 0.72)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = CONFIG.palette.brassLight;
    ctx.font = `700 32px ${CONFIG.fonts.display}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', w * 0.5, h * 0.38);

    drawButton('resumeBtn', w * 0.5 - 100, h * 0.45, 200, 44, 'RESUME', () => {
      levelState.isPaused = false;
    });
    drawButton('restartBtn', w * 0.5 - 100, h * 0.45 + 58, 200, 44, 'RESTART LEVEL', () => {
      levelState.isPaused = false;
      startLevel(levelState.currentLevel);
    });
    drawButton('pauseMenuBtn', w * 0.5 - 100, h * 0.45 + 116, 200, 44, 'MAIN MENU', () => {
      levelState.isPaused = false;
      setScreen('title');
    });
  }

  if (levelState.obsFailed || levelState.mapFailed || levelState.timeOutL8 || levelState.dawnExpired || levelState.l10TimeOut) {
    ctx.fillStyle = 'rgba(5, 8, 20, 0.78)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ff6b6b';
    ctx.font = `700 30px ${CONFIG.fonts.display}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      levelState.dawnExpired
        ? 'DAWN HAS ARRIVED'
        : levelState.timeOutL8 || levelState.l10TimeOut
          ? 'TIME EXPIRED'
          : 'OUT OF ATTEMPTS',
      w * 0.5,
      h * 0.44
    );
    const retryTarget = levelState.currentLevel;
    drawButton('retryL', w * 0.5 - 100, h * 0.52, 200, 44, `RETRY LEVEL ${retryTarget}`, () => {
      startLevel(retryTarget);
    });
  } else if (levelState.isComplete) {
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
  } else if (gameState.screen === 'levelSelect') {
    renderLevelSelectScreen(w, h);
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
  loadProgress();
  initEnvironment();
  resizeCanvas();
  setupEventListeners();
  requestAnimationFrame(gameLoop);
}

initGame();
