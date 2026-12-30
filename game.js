(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const elLevelName = document.getElementById('levelName');
  const elCurrentArea = document.getElementById('currentArea');
  const elTargetArea = document.getElementById('targetArea');
  const elNodesCount = document.getElementById('nodesCount');
  const elHudTimer = document.getElementById('hudTimer');
  const elHudScore = document.getElementById('hudScore');
  const elHudProgress = document.getElementById('hudProgress');

  const resultModal = document.getElementById('resultModal');
  const resultBadge = document.getElementById('resultBadge');
  const resultTitle = document.getElementById('resultTitle');
  const resultDesc = document.getElementById('resultDesc');
  const resultStats = document.getElementById('resultStats');
  const btnRetry = document.getElementById('btnRetry');
  const btnNext = document.getElementById('btnNext');
  const btnResultMenu = document.getElementById('btnResultMenu');

  const levelsModal = document.getElementById('levelsModal');
  const levelsGrid = document.getElementById('levelsGrid');
  const helpModal = document.getElementById('helpModal');

  const btnReset = document.getElementById('btnReset');
  const btnPause = document.getElementById('btnPause');
  const btnLevels = document.getElementById('btnLevels');
  const btnHelp = document.getElementById('btnHelp');
  const btnMute = document.getElementById('btnMute');

  const pauseModal = document.getElementById('pauseModal');
  const btnResume = document.getElementById('btnResume');
  const btnPauseRestart = document.getElementById('btnPauseRestart');
  const btnPauseSound = document.getElementById('btnPauseSound');
  const btnPauseMenu = document.getElementById('btnPauseMenu');
  const btnCloseLevels = document.getElementById('btnCloseLevels');
  const btnCloseHelp = document.getElementById('btnCloseHelp');

  const mainMenu = document.getElementById('mainMenu');
  const btnMenuStart = document.getElementById('btnMenuStart');
  const btnMenuHelp = document.getElementById('btnMenuHelp');
  const btnMenuSound = document.getElementById('btnMenuSound');

  // Audio Synthesizer (Web Audio API)
  let audioCtx = null;
  let isMuted = false;

  function initAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playTone(freq, duration, type = 'sine', vol = 0.08) {
    if (isMuted) return;
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function playSuccessSound() {
    playTone(523.25, 0.25, 'triangle', 0.1);
    setTimeout(() => playTone(659.25, 0.25, 'triangle', 0.1), 90);
    setTimeout(() => playTone(783.99, 0.35, 'triangle', 0.12), 180);
    setTimeout(() => playTone(987.77, 0.45, 'sine', 0.1), 270);
  }

  function playGearTick() {
    playTone(140, 0.03, 'square', 0.02);
  }

  function playMotorTick() {
    playTone(95, 0.05, 'triangle', 0.025);
  }

  function playWarningAlert() {
    playTone(660, 0.1, 'sawtooth', 0.06);
    setTimeout(() => playTone(520, 0.12, 'sawtooth', 0.06), 110);
  }

  function playFailSound() {
    playTone(220, 0.25, 'sawtooth', 0.08);
    setTimeout(() => playTone(164.81, 0.35, 'sawtooth', 0.08), 120);
  }

  // Resize handling
  let width = 0;
  let height = 0;
  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // Level Definitions (coordinates normalized to a 1000x650 virtual arena centered on screen)
  const ARENA_W = 1000;
  const ARENA_H = 650;

  const LEVELS = [
    {
      name: 'Level 1: Tutorial — First Loop',
      isTutorial: true,
      minArea: 100,
      maxArea: 450,
      start: { x: 260, y: 325, angle: -Math.PI / 2 },
      anchor: { x: 260, y: 325 },
      nodes: [
        { x: 500, y: 325, type: 'gold', radius: 18, label: 'Target Territory' }
      ],
      obstacles: [],
      gravityWells: []
    },
    {
      name: 'Level 2: First Meridian',
      minArea: 150,
      maxArea: 300,
      speedMult: 1.35,
      armSpeedMult: 1.45,
      extraRails: true,
      start: { x: 240, y: 325, angle: -Math.PI / 2 },
      anchor: { x: 240, y: 325 },
      nodes: [
        { x: 500, y: 325, type: 'gold', radius: 16, label: 'Sol' }
      ],
      obstacles: [],
      gravityWells: []
    },
    {
      name: 'Level 2: Twin Moons',
      minArea: 180,
      maxArea: 450,
      start: { x: 200, y: 325, angle: -Math.PI / 2 },
      anchor: { x: 200, y: 325 },
      nodes: [
        { x: 460, y: 230, type: 'gold', radius: 15, label: 'Phobos' },
        { x: 580, y: 420, type: 'gold', radius: 15, label: 'Deimos' }
      ],
      obstacles: [],
      gravityWells: []
    },
    {
      name: 'Level 3: Void Exclusion',
      minArea: 140,
      maxArea: 380,
      start: { x: 220, y: 460, angle: -Math.PI / 2 },
      anchor: { x: 220, y: 460 },
      nodes: [
        { x: 450, y: 210, type: 'gold', radius: 15, label: 'Astra' },
        { x: 700, y: 240, type: 'gold', radius: 15, label: 'Lyra' },
        { x: 540, y: 370, type: 'void', radius: 16, label: 'Void' }
      ],
      obstacles: [],
      gravityWells: []
    },
    {
      name: 'Level 4: Orbital Sync',
      minArea: 150,
      maxArea: 420,
      start: { x: 200, y: 325, angle: -Math.PI / 2 },
      anchor: { x: 200, y: 325 },
      nodes: [
        { x: 540, y: 325, type: 'gold', radius: 15, label: 'Pivot' },
        {
          type: 'gold',
          radius: 14,
          label: 'Satellite',
          orbit: { cx: 540, cy: 325, r: 135, speed: 0.9, phase: 0 }
        }
      ],
      obstacles: [],
      gravityWells: []
    },
    {
      name: 'Level 5: Gravity Well',
      minArea: 180,
      maxArea: 460,
      start: { x: 180, y: 325, angle: -Math.PI / 2 },
      anchor: { x: 180, y: 325 },
      nodes: [
        { x: 480, y: 180, type: 'gold', radius: 15, label: 'North' },
        { x: 720, y: 325, type: 'gold', radius: 15, label: 'East' },
        { x: 480, y: 470, type: 'gold', radius: 15, label: 'South' }
      ],
      obstacles: [
        { x: 380, y: 325, radius: 34 }
      ],
      gravityWells: [
        { x: 540, y: 325, strength: 13000, radius: 42 }
      ]
    },
    {
      name: 'Level 6: Grand Orrery',
      minArea: 220,
      maxArea: 520,
      start: { x: 170, y: 500, angle: -Math.PI / 2 },
      anchor: { x: 170, y: 500 },
      nodes: [
        { x: 420, y: 200, type: 'gold', radius: 15, label: 'Vega' },
        { x: 740, y: 220, type: 'gold', radius: 15, label: 'Altair' },
        {
          type: 'gold',
          radius: 14,
          label: 'Comet',
          orbit: { cx: 560, cy: 340, r: 140, speed: 0.75, phase: Math.PI }
        },
        { x: 560, y: 340, type: 'void', radius: 17, label: 'Singularity' }
      ],
      obstacles: [
        { x: 330, y: 360, radius: 30 },
        { x: 730, y: 430, radius: 32 }
      ],
      gravityWells: [
        { x: 560, y: 340, strength: 10000, radius: 36 }
      ]
    },
    {
      name: 'Level 8: Split Meridian',
      requiredLoops: 2,
      minArea: 140,
      maxArea: 320,
      start: { x: 150, y: 325, angle: -Math.PI / 2 },
      anchor: { x: 150, y: 325 },
      nodes: [
        { x: 420, y: 150, type: 'gold', radius: 15, label: 'Zenith' },
        { x: 760, y: 170, type: 'gold', radius: 15, label: 'Apex' },
        { x: 600, y: 500, type: 'gold', radius: 15, label: 'Nadir' },
        { x: 480, y: 325, type: 'void', radius: 17, label: 'Core Void' },
        { x: 760, y: 420, type: 'void', radius: 16, label: 'Rift' }
      ],
      obstacles: [
        { x: 320, y: 325, radius: 36 },
        { x: 580, y: 325, radius: 36 },
        { x: 620, y: 200, radius: 28 },
        { x: 390, y: 470, radius: 30 }
      ],
      gravityWells: [
        { x: 500, y: 325, strength: 12000, radius: 40 }
      ]
    }
  ];

  // Game State
  let currentLevelIdx = 0;
  const completedLevels = new Set();
  let score = 0;
  let isPaused = false;
  let gameState = 'playing'; // 'playing' | 'won' | 'lost'
  let elapsed = 0;

  const keys = {};
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys[e.code] = true;
    keys[e.key.toLowerCase()] = true;
    if (e.code === 'Space') {
      if (gameState === 'playing' && !isPaused) {
        stylusDown = !stylusDown;
        playTone(stylusDown ? 440 : 330, 0.08, 'sine', 0.06);
      }
    } else if (e.code === 'KeyR') {
      if (gameState === 'playing' && !isPaused) {
        loadLevel(currentLevelIdx);
      }
    } else if (e.code === 'KeyP') {
      if (gameState === 'playing' && !isPaused && selectedPath.length > 0) {
        autoFollow = !autoFollow;
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    keys[e.key.toLowerCase()] = false;
  });

  // Click on canvas to add waypoints to the selected path
  canvas.addEventListener('click', (e) => {
    if (gameState !== 'playing' || isPaused) return;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min((width - 40) / ARENA_W, (height - 140) / ARENA_H);
    const offsetX = (width - ARENA_W * scale) / 2;
    const offsetY = (height - ARENA_H * scale) / 2 + 12;
    const ax = (e.clientX - rect.left - offsetX) / scale;
    const ay = (e.clientY - rect.top - offsetY) / scale;
    if (ax >= 20 && ax <= ARENA_W - 20 && ay >= 20 && ay <= ARENA_H - 20) {
      selectedPath.push({ x: ax, y: ay });
      autoFollow = true;
      playTone(587.33, 0.06, 'sine', 0.05);
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // Vehicle & Planimeter State
  const vehicle = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: 14
  };
  let stylusDown = true;
  let trace = [];
  let completedLoops = [];
  let leftAnchor = false;
  let liveArea = 0;

  // Selected Path & Rail Carriage
  let selectedPath = [];
  let autoFollow = false;
  const railCarriage = { t: 0, speed: 120 };

  // Audio cooldowns
  let gearSoundTimer = 0;
  let motorSoundTimer = 0;
  let warningSoundTimer = 0;

  // Completion Celebration Animation
  let completionParticles = [];
  let completionRings = [];

  // Rotating Planetary Arms around Central Orrery
  const PLANETARY_ARMS = [
    { length: 190, speed: 0.7, angle: 0, dir: 1, reverseEvery: 7, timer: 0, radius: 14, color: '#f5d68a' },
    { length: 270, speed: 0.45, angle: Math.PI * 0.7, dir: -1, reverseEvery: 5, timer: 0, radius: 16, color: '#5ce1e6' }
  ];

  // Smooth Mouse Steering State
  let mouseDown = false;
  const mouseTarget = { x: 0, y: 0 };

  function screenToArena(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min((width - 40) / ARENA_W, (height - 140) / ARENA_H);
    const offsetX = (width - ARENA_W * scale) / 2;
    const offsetY = (height - ARENA_H * scale) / 2 + 12;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale
    };
  }

  canvas.addEventListener('mousedown', (e) => {
    if (gameState !== 'playing' || isPaused) return;
    const pt = screenToArena(e.clientX, e.clientY);
    if (pt.x >= 20 && pt.x <= ARENA_W - 20 && pt.y >= 20 && pt.y <= ARENA_H - 20) {
      mouseDown = true;
      mouseTarget.x = pt.x;
      mouseTarget.y = pt.y;
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!mouseDown || gameState !== 'playing') return;
    const pt = screenToArena(e.clientX, e.clientY);
    mouseTarget.x = Math.max(20, Math.min(ARENA_W - 20, pt.x));
    mouseTarget.y = Math.max(20, Math.min(ARENA_H - 20, pt.y));
  });

  window.addEventListener('mouseup', () => {
    mouseDown = false;
  });

  // Mobile Touch Controls (smooth touch-drag steering)
  canvas.addEventListener('touchstart', (e) => {
    if (gameState !== 'playing' || isPaused) return;
    const touch = e.touches[0];
    const pt = screenToArena(touch.clientX, touch.clientY);
    if (pt.x >= 20 && pt.x <= ARENA_W - 20 && pt.y >= 20 && pt.y <= ARENA_H - 20) {
      mouseDown = true;
      mouseTarget.x = pt.x;
      mouseTarget.y = pt.y;
    }
  }, { passive: true });

  canvas.addEventListener('touchmove', (e) => {
    if (!mouseDown || gameState !== 'playing' || isPaused) return;
    const touch = e.touches[0];
    const pt = screenToArena(touch.clientX, touch.clientY);
    mouseTarget.x = Math.max(20, Math.min(ARENA_W - 20, pt.x));
    mouseTarget.y = Math.max(20, Math.min(ARENA_H - 20, pt.y));
  }, { passive: true });

  window.addEventListener('touchend', () => {
    mouseDown = false;
  });

  // Starfield background
  const stars = Array.from({ length: 140 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.5 + 0.4,
    a: Math.random() * 0.6 + 0.2
  }));

  function loadLevel(idx) {
    currentLevelIdx = idx;
    const lvl = LEVELS[idx];
    vehicle.x = lvl.start.x;
    vehicle.y = lvl.start.y;
    vehicle.vx = 0;
    vehicle.vy = 0;
    vehicle.angle = lvl.start.angle;
    stylusDown = true;
    trace = [{ x: vehicle.x, y: vehicle.y }];
    completedLoops = [];
    selectedPath = [];
    autoFollow = false;
    leftAnchor = false;
    liveArea = 0;
    gameState = 'playing';
    elapsed = 0;

    elLevelName.textContent = lvl.name;
    const exactTarget = Math.round((lvl.minArea + lvl.maxArea) / 2);
    elTargetArea.textContent = `${exactTarget} (${lvl.minArea}-${lvl.maxArea})`;
    elCurrentArea.textContent = '0';
    const goldCount = lvl.nodes.filter((n) => n.type === 'gold').length;
    elNodesCount.textContent = `0 / ${goldCount}`;
    resultModal.classList.add('hidden');
  }

  // Math Helpers: Shoelace Area (scaled by 1/1000 for readable numbers)
  function computePolygonArea(pts) {
    if (pts.length < 3) return 0;
    let sum = 0;
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      sum += p1.x * p2.y - p2.x * p1.y;
    }
    return Math.abs(sum) * 0.5 / 1000;
  }

  function pointInPolygon(px, py, pts) {
    if (pts.length < 3) return false;
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y;
      const xj = pts[j].x, yj = pts[j].y;
      const intersect = ((yi > py) !== (yj > py)) &&
        (px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function getNodePos(node, t) {
    if (node.orbit) {
      const a = node.orbit.phase + t * node.orbit.speed;
      return {
        x: node.orbit.cx + Math.cos(a) * node.orbit.r,
        y: node.orbit.cy + Math.sin(a) * node.orbit.r
      };
    }
    return { x: node.x, y: node.y };
  }

  function evaluateLoop() {
    const lvl = LEVELS[currentLevelIdx];
    const area = Math.round(computePolygonArea(trace));
    const goldNodes = lvl.nodes.filter((n) => n.type === 'gold');
    const voidNodes = lvl.nodes.filter((n) => n.type === 'void');

    let capturedGold = 0;
    for (const n of goldNodes) {
      const pos = getNodePos(n, elapsed);
      if (pointInPolygon(pos.x, pos.y, trace)) capturedGold++;
    }

    let capturedVoid = 0;
    for (const n of voidNodes) {
      const pos = getNodePos(n, elapsed);
      if (pointInPolygon(pos.x, pos.y, trace)) capturedVoid++;
    }

    const required = lvl.requiredLoops || 1;
    const areaOk = area >= lvl.minArea && area <= lvl.maxArea;
    const nodesOk = capturedGold >= (required > 1 ? 1 : goldNodes.length) && capturedVoid === 0;

    if (areaOk && nodesOk) {
      if (completedLoops.length + 1 < required) {
        completedLoops.push([...trace]);
        trace = [{ x: vehicle.x, y: vehicle.y }];
        leftAnchor = false;
        playSuccessSound();
        return;
      }
      gameState = 'won';
      completedLevels.add(currentLevelIdx);
      score += Math.max(100, Math.round(500 - elapsed * 5));
      elHudScore.textContent = score;
      elHudProgress.textContent = `${completedLevels.size} / ${LEVELS.length}`;
      playSuccessSound();

      // Spawn golden/cyan completion particles & expanding rings
      completionParticles = Array.from({ length: 45 }, () => {
        const a = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 180;
        return {
          x: vehicle.x,
          y: vehicle.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 1,
          color: Math.random() > 0.4 ? '#f5d68a' : '#5ce1e6'
        };
      });
      completionRings = [
        { x: vehicle.x, y: vehicle.y, r: 10, alpha: 1 },
        { x: ARENA_W / 2, y: ARENA_H / 2, r: 20, alpha: 0.85 }
      ];

      resultBadge.textContent = 'CALIBRATION COMPLETE';
      resultBadge.style.color = '#34d399';
      resultTitle.textContent = 'Loop Measured!';
      resultDesc.textContent = 'Your planimeter trace accurately enclosed all target celestial nodes.';
      btnNext.style.display = currentLevelIdx < LEVELS.length - 1 ? 'inline-block' : 'none';
      resultStats.innerHTML = `
        <div><strong>Score:</strong> ${score}</div>
        <div><strong>Area:</strong> ${area}</div>
        <div><strong>Time:</strong> ${Math.round(elapsed)}s</div>
        <div><strong>Gold:</strong> ${capturedGold}/${goldNodes.length}</div>
      `;
      setTimeout(() => {
        if (gameState === 'won') resultModal.classList.remove('hidden');
      }, 750);
      return;
    } else {
      gameState = 'lost';
      playFailSound();
      resultBadge.textContent = 'CALIBRATION FAILED';
      resultBadge.style.color = '#f43f5e';
      resultTitle.textContent = 'Measurement Error';
      const reasons = [];
      if (capturedGold < goldNodes.length) reasons.push(`Missed ${goldNodes.length - capturedGold} Gold Node(s).`);
      if (capturedVoid > 0) reasons.push(`Enclosed ${capturedVoid} Void Node(s)!`);
      if (!areaOk) reasons.push(`Area (${area}) outside target (${lvl.minArea} - ${lvl.maxArea}).`);
      resultDesc.textContent = reasons.join(' ');
      btnNext.style.display = 'none';
    }

    resultStats.innerHTML = `
      <div><strong>Score:</strong> ${score}</div>
      <div><strong>Area:</strong> ${area}</div>
      <div><strong>Gold:</strong> ${capturedGold}/${goldNodes.length}</div>
      <div><strong>Void:</strong> ${capturedVoid}</div>
    `;
    resultModal.classList.remove('hidden');
  }

  function update(dt) {
    // Update completion celebration particles & rings even after winning
    for (let i = completionParticles.length - 1; i >= 0; i--) {
      const p = completionParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.1;
      if (p.life <= 0) completionParticles.splice(i, 1);
    }
    for (let i = completionRings.length - 1; i >= 0; i--) {
      const r = completionRings[i];
      r.r += 240 * dt;
      r.alpha -= dt * 1.1;
      if (r.alpha <= 0) completionRings.splice(i, 1);
    }

    if (gameState !== 'playing' || isPaused) return;
    elapsed += dt;
    if (warningSoundTimer > 0) warningSoundTimer -= dt;
    const lvl = LEVELS[currentLevelIdx];

    // Update Rail Carriage along the perimeter brass rails
    const rw = ARENA_W - 36;
    const rh = ARENA_H - 36;
    const perimeter = 2 * (rw + rh);
    railCarriage.t = (railCarriage.t + railCarriage.speed * dt) % perimeter;

    // Steering & Throttle (Manual or Selected Path Auto-Follow)
    const turnSpeed = 3.2 * (lvl.speedMult || 1);
    const boosting = keys['ShiftLeft'] || keys['ShiftRight'];
    const accel = (boosting ? 540 : 340) * (lvl.speedMult || 1);
    let thrust = 0;

    if (mouseDown) {
      const dx = mouseTarget.x - vehicle.x;
      const dy = mouseTarget.y - vehicle.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        const desiredAngle = Math.atan2(dy, dx);
        let diff = desiredAngle - vehicle.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        vehicle.angle += diff * Math.min(1, 8 * dt);
        thrust = accel * Math.min(1, dist / 60);
      }
    } else if (autoFollow && selectedPath.length > 0) {
      const target = selectedPath[0];
      const dx = target.x - vehicle.x;
      const dy = target.y - vehicle.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 18) {
        selectedPath.shift();
        if (selectedPath.length === 0) autoFollow = false;
      } else {
        const desiredAngle = Math.atan2(dy, dx);
        let diff = desiredAngle - vehicle.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        vehicle.angle += Math.sign(diff) * Math.min(Math.abs(diff), turnSpeed * 1.4 * dt);
        thrust = accel * 0.85;
      }
    } else {
      if (keys['KeyA'] || keys['ArrowLeft'] || keys['a']) vehicle.angle -= turnSpeed * dt;
      if (keys['KeyD'] || keys['ArrowRight'] || keys['d']) vehicle.angle += turnSpeed * dt;
      if (keys['KeyW'] || keys['ArrowUp'] || keys['w']) thrust += accel;
      if (keys['KeyS'] || keys['ArrowDown'] || keys['s']) thrust -= accel * 0.6;
    }

    vehicle.vx += Math.cos(vehicle.angle) * thrust * dt;
    vehicle.vy += Math.sin(vehicle.angle) * thrust * dt;

    // Gravity Wells
    for (const gw of lvl.gravityWells) {
      const dx = gw.x - vehicle.x;
      const dy = gw.y - vehicle.y;
      const distSq = Math.max(dx * dx + dy * dy, 900);
      const force = gw.strength / distSq;
      const dist = Math.sqrt(distSq);
      vehicle.vx += (dx / dist) * force * dt * 60;
      vehicle.vy += (dy / dist) * force * dt * 60;
    }

    // Damping
    const damping = Math.pow(0.18, dt);
    vehicle.vx *= damping;
    vehicle.vy *= damping;

    vehicle.x += vehicle.vx * dt;
    vehicle.y += vehicle.vy * dt;

    // Mechanical gear & vehicle movement sounds
    gearSoundTimer += dt;
    if (gearSoundTimer >= 0.45) {
      gearSoundTimer = 0;
      playGearTick();
    }
    if (Math.hypot(vehicle.vx, vehicle.vy) > 35) {
      motorSoundTimer += dt;
      if (motorSoundTimer >= 0.14) {
        motorSoundTimer = 0;
        playMotorTick();
      }
    }

    // Arena Bounds
    const pad = vehicle.radius + 10;
    if (vehicle.x < pad) { vehicle.x = pad; vehicle.vx *= -0.5; }
    if (vehicle.x > ARENA_W - pad) { vehicle.x = ARENA_W - pad; vehicle.vx *= -0.5; }
    if (vehicle.y < pad) { vehicle.y = pad; vehicle.vy *= -0.5; }
    if (vehicle.y > ARENA_H - pad) { vehicle.y = ARENA_H - pad; vehicle.vy *= -0.5; }

    // Gear Obstacles Collision
    for (const obs of lvl.obstacles) {
      const dx = vehicle.x - obs.x;
      const dy = vehicle.y - obs.y;
      const dist = Math.hypot(dx, dy);
      const minDist = vehicle.radius + obs.radius;
      if (dist < minDist && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        vehicle.x = obs.x + nx * minDist;
        vehicle.y = obs.y + ny * minDist;
        const dot = vehicle.vx * nx + vehicle.vy * ny;
        if (dot < 0) {
          vehicle.vx -= 1.5 * dot * nx;
          vehicle.vy -= 1.5 * dot * ny;
        }
      }
    }

    // Rotating Planetary Arms Collision & Direction Reversal (Timing Challenge)
    if (!lvl.isTutorial) {
      const orreryCx = ARENA_W / 2;
    const orreryCy = ARENA_H / 2;
    for (const arm of PLANETARY_ARMS) {
      arm.timer += dt;
      if (arm.timer >= arm.reverseEvery) {
        arm.timer = 0;
        arm.dir *= -1;
        playTone(392, 0.08, 'sine', 0.04);
      }
      arm.angle += arm.speed * (lvl.armSpeedMult || 1) * arm.dir * dt;
      const tipX = orreryCx + Math.cos(arm.angle) * arm.length;
      const tipY = orreryCy + Math.sin(arm.angle) * arm.length;
      const dx = vehicle.x - tipX;
      const dy = vehicle.y - tipY;
      const dist = Math.hypot(dx, dy);
      const minDist = vehicle.radius + arm.radius;
      if (dist < minDist && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        vehicle.x = tipX + nx * minDist;
        vehicle.y = tipY + ny * minDist;
        vehicle.vx += nx * 180;
        vehicle.vy += ny * 180;
        playTone(260, 0.1, 'triangle', 0.07);
      }
    }
    }

    // Planimeter Trace Recording
    if (stylusDown) {
      const last = trace[trace.length - 1];
      if (!last || Math.hypot(vehicle.x - last.x, vehicle.y - last.y) > 10) {
        trace.push({ x: vehicle.x, y: vehicle.y });
      }
    }

    // Anchor Beacon or Self-Loop Closing
    const distToAnchor = Math.hypot(vehicle.x - lvl.anchor.x, vehicle.y - lvl.anchor.y);
    const distToStart = trace.length > 0 ? Math.hypot(vehicle.x - trace[0].x, vehicle.y - trace[0].y) : Infinity;
    if (distToAnchor > 48) {
      leftAnchor = true;
    } else if (leftAnchor && trace.length > 10 && distToAnchor < 26) {
      evaluateLoop();
    } else if (trace.length > 18 && distToStart < 22) {
      evaluateLoop();
    }

    // Live HUD updates
    liveArea = Math.round(computePolygonArea(trace));
    elCurrentArea.textContent = liveArea;

    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(Math.floor(elapsed % 60)).padStart(2, '0');
    elHudTimer.textContent = `${mins}:${secs}`;
    elHudScore.textContent = score;
    elHudProgress.textContent = `${completedLevels.size} / ${LEVELS.length}`;

    const goldNodes = lvl.nodes.filter((n) => n.type === 'gold');
    let enclosedGold = 0;
    for (const n of goldNodes) {
      const pos = getNodePos(n, elapsed);
      if (pointInPolygon(pos.x, pos.y, trace)) enclosedGold++;
    }
    elNodesCount.textContent = `${enclosedGold} / ${goldNodes.length}`;
  }

  function drawGear(cx, cy, radius, teeth, rotation, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(212, 168, 83, 0.08)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? radius : radius - 7;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    // Audio cooldowns
  let gearSoundTimer = 0;
  let motorSoundTimer = 0;
  let warningSoundTimer = 0;

  // Completion Celebration Animation
    for (const r of completionRings) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 214, 138, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of completionParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // On-screen Key Press Indicator (bottom-left of observatory)
    const keyBadges = [
      { label: 'W', active: !!(keys['KeyW'] || keys['w']) },
      { label: 'A', active: !!(keys['KeyA'] || keys['a']) },
      { label: 'S', active: !!(keys['KeyS'] || keys['s']) },
      { label: 'D', active: !!(keys['KeyD'] || keys['d']) },
      { label: '↑', active: !!keys['ArrowUp'] },
      { label: '←', active: !!keys['ArrowLeft'] },
      { label: '↓', active: !!keys['ArrowDown'] },
      { label: '→', active: !!keys['ArrowRight'] },
      { label: 'SPACE', active: !!keys['Space'], w: 54 }
    ];
    ctx.save();
    let kx = 32;
    const ky = ARENA_H - 46;
    for (const kb of keyBadges) {
      const kw = kb.w || 26;
      ctx.fillStyle = kb.active ? 'rgba(92, 225, 230, 0.35)' : 'rgba(12, 18, 32, 0.75)';
      ctx.strokeStyle = kb.active ? '#5ce1e6' : 'rgba(212, 168, 83, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kb.active ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kb.label, kx + kw / 2, ky + 12);
      kx += kw + 6;
    }
    ctx.restore();

    ctx.restore();
  }

  function drawObservatoryBackdrop() {
    // Deep space radial nebula gradient
    const bgGrad = ctx.createRadialGradient(
      width * 0.5, height * 0.45, 40,
      width * 0.5, height * 0.5, Math.max(width, height) * 0.75
    );
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.5, '#090e1c');
    bgGrad.addColorStop(1, '#04060d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Twinkling starfield
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2 + i);
      ctx.fillStyle = `rgba(226, 236, 255, ${s.a * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlanetaryRings(cx, cy, baseR) {
    ctx.save();
    ctx.translate(cx, cy);
    const ringRadii = [baseR * 0.55, baseR * 0.85, baseR * 1.18];
    ringRadii.forEach((r, idx) => {
      ctx.save();
      ctx.rotate(elapsed * (idx % 2 === 0 ? 0.08 : -0.05) + idx);
      ctx.strokeStyle = idx === 1 ? 'rgba(245, 214, 138, 0.22)' : 'rgba(212, 168, 83, 0.14)';
      ctx.lineWidth = idx === 1 ? 1.8 : 1;
      ctx.setLineDash(idx === 2 ? [8, 10] : []);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Degree ticks on middle ring
      if (idx === 1) {
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
          ctx.lineTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4));
          ctx.stroke();
        }
      }
      ctx.restore();
    });
    // Audio cooldowns
  let gearSoundTimer = 0;
  let motorSoundTimer = 0;
  let warningSoundTimer = 0;

  // Completion Celebration Animation
    for (const r of completionRings) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 214, 138, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of completionParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // On-screen Key Press Indicator (bottom-left of observatory)
    const keyBadges = [
      { label: 'W', active: !!(keys['KeyW'] || keys['w']) },
      { label: 'A', active: !!(keys['KeyA'] || keys['a']) },
      { label: 'S', active: !!(keys['KeyS'] || keys['s']) },
      { label: 'D', active: !!(keys['KeyD'] || keys['d']) },
      { label: '↑', active: !!keys['ArrowUp'] },
      { label: '←', active: !!keys['ArrowLeft'] },
      { label: '↓', active: !!keys['ArrowDown'] },
      { label: '→', active: !!keys['ArrowRight'] },
      { label: 'SPACE', active: !!keys['Space'], w: 54 }
    ];
    ctx.save();
    let kx = 32;
    const ky = ARENA_H - 46;
    for (const kb of keyBadges) {
      const kw = kb.w || 26;
      ctx.fillStyle = kb.active ? 'rgba(92, 225, 230, 0.35)' : 'rgba(12, 18, 32, 0.75)';
      ctx.strokeStyle = kb.active ? '#5ce1e6' : 'rgba(212, 168, 83, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kb.active ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kb.label, kx + kw / 2, ky + 12);
      kx += kw + 6;
    }
    ctx.restore();

    ctx.restore();
  }

  function drawMechanicalArm(x1, y1, x2, y2) {
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 214, 138, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Brass joint rivets
    [ [x1, y1], [x2, y2] ].forEach(([jx, jy]) => {
      ctx.fillStyle = '#d4a853';
      ctx.beginPath();
      ctx.arc(jx, jy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Audio cooldowns
  let gearSoundTimer = 0;
  let motorSoundTimer = 0;
  let warningSoundTimer = 0;

  // Completion Celebration Animation
    for (const r of completionRings) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 214, 138, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of completionParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // On-screen Key Press Indicator (bottom-left of observatory)
    const keyBadges = [
      { label: 'W', active: !!(keys['KeyW'] || keys['w']) },
      { label: 'A', active: !!(keys['KeyA'] || keys['a']) },
      { label: 'S', active: !!(keys['KeyS'] || keys['s']) },
      { label: 'D', active: !!(keys['KeyD'] || keys['d']) },
      { label: '↑', active: !!keys['ArrowUp'] },
      { label: '←', active: !!keys['ArrowLeft'] },
      { label: '↓', active: !!keys['ArrowDown'] },
      { label: '→', active: !!keys['ArrowRight'] },
      { label: 'SPACE', active: !!keys['Space'], w: 54 }
    ];
    ctx.save();
    let kx = 32;
    const ky = ARENA_H - 46;
    for (const kb of keyBadges) {
      const kw = kb.w || 26;
      ctx.fillStyle = kb.active ? 'rgba(92, 225, 230, 0.35)' : 'rgba(12, 18, 32, 0.75)';
      ctx.strokeStyle = kb.active ? '#5ce1e6' : 'rgba(212, 168, 83, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kb.active ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kb.label, kx + kw / 2, ky + 12);
      kx += kw + 6;
    }
    ctx.restore();

    ctx.restore();
  }

  function drawBrassRails() {
    ctx.save();
    // Outer and inner brass rail tracks along the arena perimeter
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, ARENA_W - 28, ARENA_H - 28);

    ctx.strokeStyle = 'rgba(245, 214, 138, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(22, 22, ARENA_W - 44, ARENA_H - 44);

    // Rail ties / rivets along top & bottom rails
    ctx.fillStyle = '#d4a853';
    for (let x = 30; x <= ARENA_W - 30; x += 40) {
      ctx.fillRect(x - 1.5, 12, 3, 12);
      ctx.fillRect(x - 1.5, ARENA_H - 24, 3, 12);
    }
    for (let y = 30; y <= ARENA_H - 30; y += 40) {
      ctx.fillRect(12, y - 1.5, 12, 3);
      ctx.fillRect(ARENA_W - 24, y - 1.5, 12, 3);
    }
    // Audio cooldowns
  let gearSoundTimer = 0;
  let motorSoundTimer = 0;
  let warningSoundTimer = 0;

  // Completion Celebration Animation
    for (const r of completionRings) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 214, 138, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of completionParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // On-screen Key Press Indicator (bottom-left of observatory)
    const keyBadges = [
      { label: 'W', active: !!(keys['KeyW'] || keys['w']) },
      { label: 'A', active: !!(keys['KeyA'] || keys['a']) },
      { label: 'S', active: !!(keys['KeyS'] || keys['s']) },
      { label: 'D', active: !!(keys['KeyD'] || keys['d']) },
      { label: '↑', active: !!keys['ArrowUp'] },
      { label: '←', active: !!keys['ArrowLeft'] },
      { label: '↓', active: !!keys['ArrowDown'] },
      { label: '→', active: !!keys['ArrowRight'] },
      { label: 'SPACE', active: !!keys['Space'], w: 54 }
    ];
    ctx.save();
    let kx = 32;
    const ky = ARENA_H - 46;
    for (const kb of keyBadges) {
      const kw = kb.w || 26;
      ctx.fillStyle = kb.active ? 'rgba(92, 225, 230, 0.35)' : 'rgba(12, 18, 32, 0.75)';
      ctx.strokeStyle = kb.active ? '#5ce1e6' : 'rgba(212, 168, 83, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kb.active ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kb.label, kx + kw / 2, ky + 12);
      kx += kw + 6;
    }
    ctx.restore();

    ctx.restore();
  }

  function drawRailChargeNodes() {
    const railNodes = [
      { x: 180, y: 18, rail: 'top', charge: '+', color: '#34d399' },
      { x: 500, y: 18, rail: 'top', charge: '-', color: '#f43f5e' },
      { x: ARENA_W - 18, y: 200, rail: 'right', charge: '+', color: '#5ce1e6' },
      { x: ARENA_W - 18, y: 450, rail: 'right', charge: '-', color: '#a855f7' },
      { x: 820, y: ARENA_H - 18, rail: 'bottom', charge: '+', color: '#f5d68a' },
      { x: 180, y: ARENA_H - 18, rail: 'bottom', charge: '-', color: '#f43f5e' },
      { x: 18, y: 200, rail: 'left', charge: '+', color: '#34d399' },
      { x: 18, y: 450, rail: 'left', charge: '-', color: '#a855f7' }
    ];

    // Check if any rail has two identically charged nodes or if rover touches a conflicting charge
    let conflictMsg = '';
    const seenByRail = {};
    for (const rn of railNodes) {
      if (!seenByRail[rn.rail]) seenByRail[rn.rail] = new Set();
      if (seenByRail[rn.rail].has(rn.charge)) {
        conflictMsg = `RAIL CONFLICT: Identical (${rn.charge}) charges on ${rn.rail} rail!`;
      }
      seenByRail[rn.rail].add(rn.charge);

      // Rover carries a '+' charge; touching a '+' node on a rail triggers a repulsion warning
      if (Math.hypot(vehicle.x - rn.x, vehicle.y - rn.y) < 26 && rn.charge === '+') {
        conflictMsg = `CHARGE CONFLICT: Rover (+) repelled by (+) node on ${rn.rail} rail!`;
      }
    }

    ctx.save();
    for (const rn of railNodes) {
      ctx.shadowColor = rn.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#0b1120';
      ctx.strokeStyle = rn.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rn.x, rn.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = rn.color;
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rn.charge, rn.x, rn.y + 0.5);
    }

    if (conflictMsg) {
      if (warningSoundTimer <= 0) {
        playWarningAlert();
        warningSoundTimer = 1.1;
      }
      const pulse = 0.7 + 0.3 * Math.sin(elapsed * 12);
      ctx.fillStyle = `rgba(244, 63, 94, ${0.85 * pulse})`;
      ctx.beginPath();
      ctx.roundRect(ARENA_W / 2 - 240, 36, 480, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`⚠ ${conflictMsg}`, ARENA_W / 2, 51);
    }
    // Audio cooldowns
  let gearSoundTimer = 0;
  let motorSoundTimer = 0;
  let warningSoundTimer = 0;

  // Completion Celebration Animation
    for (const r of completionRings) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 214, 138, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of completionParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // On-screen Key Press Indicator (bottom-left of observatory)
    const keyBadges = [
      { label: 'W', active: !!(keys['KeyW'] || keys['w']) },
      { label: 'A', active: !!(keys['KeyA'] || keys['a']) },
      { label: 'S', active: !!(keys['KeyS'] || keys['s']) },
      { label: 'D', active: !!(keys['KeyD'] || keys['d']) },
      { label: '↑', active: !!keys['ArrowUp'] },
      { label: '←', active: !!keys['ArrowLeft'] },
      { label: '↓', active: !!keys['ArrowDown'] },
      { label: '→', active: !!keys['ArrowRight'] },
      { label: 'SPACE', active: !!keys['Space'], w: 54 }
    ];
    ctx.save();
    let kx = 32;
    const ky = ARENA_H - 46;
    for (const kb of keyBadges) {
      const kw = kb.w || 26;
      ctx.fillStyle = kb.active ? 'rgba(92, 225, 230, 0.35)' : 'rgba(12, 18, 32, 0.75)';
      ctx.strokeStyle = kb.active ? '#5ce1e6' : 'rgba(212, 168, 83, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kb.active ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kb.label, kx + kw / 2, ky + 12);
      kx += kw + 6;
    }
    ctx.restore();

    ctx.restore();
  }

  function drawPlanimeterSystem() {
    // Fixed brass pole pivot at top-left of the observatory
    const poleX = 56;
    const poleY = 56;
    const tx = vehicle.x;
    const ty = vehicle.y;

    // Calculate elbow joint using 2-link inverse kinematics
    const dx = tx - poleX;
    const dy = ty - poleY;
    const d = Math.max(10, Math.min(Math.hypot(dx, dy), 980));
    const L1 = 520;
    const L2 = 520;
    const cosAngle = Math.max(-1, Math.min(1, (d * d + L1 * L1 - L2 * L2) / (2 * d * L1)));
    const baseAngle = Math.atan2(dy, dx);
    const elbowAngle = baseAngle - Math.acos(cosAngle);
    const elbowX = poleX + Math.cos(elbowAngle) * L1;
    const elbowY = poleY + Math.sin(elbowAngle) * L1;

    ctx.save();
    // Pole arm & Tracer arm
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(poleX, poleY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Integrating wheel at elbow
    ctx.fillStyle = '#0d1424';
    ctx.strokeStyle = '#5ce1e6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(elbowX, elbowY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass pole anchor
    ctx.fillStyle = '#d4a853';
    ctx.beginPath();
    ctx.arc(poleX, poleY, 8, 0, Math.PI * 2);
    ctx.fill();
    // Audio cooldowns
  let gearSoundTimer = 0;
  let motorSoundTimer = 0;
  let warningSoundTimer = 0;

  // Completion Celebration Animation
    for (const r of completionRings) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 214, 138, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of completionParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // On-screen Key Press Indicator (bottom-left of observatory)
    const keyBadges = [
      { label: 'W', active: !!(keys['KeyW'] || keys['w']) },
      { label: 'A', active: !!(keys['KeyA'] || keys['a']) },
      { label: 'S', active: !!(keys['KeyS'] || keys['s']) },
      { label: 'D', active: !!(keys['KeyD'] || keys['d']) },
      { label: '↑', active: !!keys['ArrowUp'] },
      { label: '←', active: !!keys['ArrowLeft'] },
      { label: '↓', active: !!keys['ArrowDown'] },
      { label: '→', active: !!keys['ArrowRight'] },
      { label: 'SPACE', active: !!keys['Space'], w: 54 }
    ];
    ctx.save();
    let kx = 32;
    const ky = ARENA_H - 46;
    for (const kb of keyBadges) {
      const kw = kb.w || 26;
      ctx.fillStyle = kb.active ? 'rgba(92, 225, 230, 0.35)' : 'rgba(12, 18, 32, 0.75)';
      ctx.strokeStyle = kb.active ? '#5ce1e6' : 'rgba(212, 168, 83, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kb.active ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kb.label, kx + kw / 2, ky + 12);
      kx += kw + 6;
    }
    ctx.restore();

    ctx.restore();
  }

  function drawEpicycleMechanism() {
    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;
    const R1 = 135; // Deferent arm length
    const R2 = 55;  // Epicycle arm length
    const w1 = 0.55;
    const w2 = 1.65;

    // Draw faint epicycle guide curve for players to trace
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 214, 138, 0.16)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const t = (i / 160) * Math.PI * 4;
      const gx = cx + Math.cos(w1 * t) * R1 + Math.cos(w2 * t) * R2;
      const gy = cy + Math.sin(w1 * t) * R1 + Math.sin(w2 * t) * R2;
      if (i === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Current epicycle arm joints
    const jx = cx + Math.cos(w1 * elapsed) * R1;
    const jy = cy + Math.sin(w1 * elapsed) * R1;
    const tx = jx + Math.cos(w2 * elapsed) * R2;
    const ty = jy + Math.sin(w2 * elapsed) * R2;

    drawMechanicalArm(cx, cy, jx, jy);
    drawMechanicalArm(jx, jy, tx, ty);

    // Glowing epicycle tracer tip
    ctx.fillStyle = '#5ce1e6';
    ctx.shadowColor = '#5ce1e6';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(tx, ty, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // Audio cooldowns
  let gearSoundTimer = 0;
  let motorSoundTimer = 0;
  let warningSoundTimer = 0;

  // Completion Celebration Animation
    for (const r of completionRings) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 214, 138, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of completionParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // On-screen Key Press Indicator (bottom-left of observatory)
    const keyBadges = [
      { label: 'W', active: !!(keys['KeyW'] || keys['w']) },
      { label: 'A', active: !!(keys['KeyA'] || keys['a']) },
      { label: 'S', active: !!(keys['KeyS'] || keys['s']) },
      { label: 'D', active: !!(keys['KeyD'] || keys['d']) },
      { label: '↑', active: !!keys['ArrowUp'] },
      { label: '←', active: !!keys['ArrowLeft'] },
      { label: '↓', active: !!keys['ArrowDown'] },
      { label: '→', active: !!keys['ArrowRight'] },
      { label: 'SPACE', active: !!keys['Space'], w: 54 }
    ];
    ctx.save();
    let kx = 32;
    const ky = ARENA_H - 46;
    for (const kb of keyBadges) {
      const kw = kb.w || 26;
      ctx.fillStyle = kb.active ? 'rgba(92, 225, 230, 0.35)' : 'rgba(12, 18, 32, 0.75)';
      ctx.strokeStyle = kb.active ? '#5ce1e6' : 'rgba(212, 168, 83, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kb.active ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kb.label, kx + kw / 2, ky + 12);
      kx += kw + 6;
    }
    ctx.restore();

    ctx.restore();
  }

  function render() {
    drawObservatoryBackdrop();

    // Center & Scale Arena
    const scale = Math.min((width - 40) / ARENA_W, (height - 140) / ARENA_H);
    const offsetX = (width - ARENA_W * scale) / 2;
    const offsetY = (height - ARENA_H * scale) / 2 + 12;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Brass Observatory Frame & Glass
    ctx.fillStyle = 'rgba(8, 13, 26, 0.78)';
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(0, 0, ARENA_W, ARENA_H, 18);
    ctx.fill();
    ctx.stroke();

    // Inner brass bezel
    ctx.strokeStyle = 'rgba(245, 214, 138, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(8, 8, ARENA_W - 16, ARENA_H - 16, 12);
    ctx.stroke();

    // Background Decorative Observatory Gears & Golden Planetary Rings
    drawGear(110, 100, 62, 16, elapsed * 0.15, 'rgba(212, 168, 83, 0.18)');
    drawGear(890, 550, 74, 18, -elapsed * 0.12, 'rgba(212, 168, 83, 0.18)');
    drawPlanetaryRings(ARENA_W / 2, ARENA_H / 2, 220);
    drawEpicycleMechanism();

    // Rotating Planetary Arms around Central Orrery
    if (!lvl.isTutorial) {
      const orreryCx = ARENA_W / 2;
      const orreryCy = ARENA_H / 2;
      for (const arm of PLANETARY_ARMS) {
        const tipX = orreryCx + Math.cos(arm.angle) * arm.length;
        const tipY = orreryCy + Math.sin(arm.angle) * arm.length;
        drawMechanicalArm(orreryCx, orreryCy, tipX, tipY);
        ctx.save();
        ctx.fillStyle = arm.color;
        ctx.shadowColor = arm.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(tipX, tipY, arm.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawBrassRails();
    drawRailChargeNodes();

    // Clear Connected Territory Grid (50x50 cells)
    const cellSize = 50;
    for (let gx = 50; gx < ARENA_W - 50; gx += cellSize) {
      for (let gy = 50; gy < ARENA_H - 50; gy += cellSize) {
        const cx = gx + cellSize / 2;
        const cy = gy + cellSize / 2;
        const enclosed = trace.length > 2 && pointInPolygon(cx, cy, trace);

        if (enclosed) {
          ctx.fillStyle = 'rgba(92, 225, 230, 0.14)';
          ctx.fillRect(gx + 1, gy + 1, cellSize - 2, cellSize - 2);
          ctx.strokeStyle = 'rgba(92, 225, 230, 0.45)';
        } else {
          ctx.strokeStyle = 'rgba(92, 225, 230, 0.14)';
        }
        ctx.lineWidth = 1;
        ctx.strokeRect(gx, gy, cellSize, cellSize);

        // Cell center dot for clear territory identification
        ctx.fillStyle = enclosed ? 'rgba(92, 225, 230, 0.7)' : 'rgba(212, 168, 83, 0.22)';
        ctx.beginPath();
        ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const lvl = LEVELS[currentLevelIdx];

    // Gravity Wells
    for (const gw of lvl.gravityWells) {
      const grad = ctx.createRadialGradient(gw.x, gw.y, 4, gw.x, gw.y, gw.radius * 2.5);
      grad.addColorStop(0, 'rgba(168, 85, 247, 0.45)');
      grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gw.x, gw.y, gw.radius * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gear Obstacles
    for (const obs of lvl.obstacles) {
      drawGear(obs.x, obs.y, obs.radius, 12, elapsed * 0.5, '#d4a853');
    }

    // Highlighted Target Region around Celestial Nodes
    const goldNodes = lvl.nodes.filter((n) => n.type === 'gold');
    if (goldNodes.length > 0) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const n of goldNodes) {
        const pos = getNodePos(n, elapsed);
        minX = Math.min(minX, pos.x - 75);
        minY = Math.min(minY, pos.y - 75);
        maxX = Math.max(maxX, pos.x + 75);
        maxY = Math.max(maxY, pos.y + 75);
      }
      const pulse = 0.55 + 0.25 * Math.sin(elapsed * 3);
      ctx.save();
      ctx.fillStyle = `rgba(245, 214, 138, ${0.07 * pulse})`;
      ctx.strokeStyle = `rgba(245, 214, 138, ${0.65 * pulse})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.roundRect(minX, minY, maxX - minX, maxY - minY, 14);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      const exactTarget = Math.round((lvl.minArea + lvl.maxArea) / 2);
      ctx.fillStyle = '#f5d68a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`TARGET REGION • EXACT AREA: ${exactTarget}`, minX + 10, minY - 8);
      ctx.restore();
    }

    // Render previously completed territory loops (for multi-territory levels)
    for (const loopPts of completedLoops) {
      if (loopPts.length > 2) {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(loopPts[0].x, loopPts[0].y);
        for (let i = 1; i < loopPts.length; i++) ctx.lineTo(loopPts[i].x, loopPts[i].y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Planimeter Enclosed Fill & Trace
    if (trace.length > 2) {
      ctx.fillStyle = 'rgba(92, 225, 230, 0.12)';
      ctx.beginPath();
      ctx.moveTo(trace[0].x, trace[0].y);
      for (let i = 1; i < trace.length; i++) {
        ctx.lineTo(trace[i].x, trace[i].y);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#5ce1e6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(trace[0].x, trace[0].y);
      for (let i = 1; i < trace.length; i++) {
        ctx.lineTo(trace[i].x, trace[i].y);
      }
      ctx.stroke();

      // Draw connected path nodes along the boundary
      ctx.fillStyle = '#f5d68a';
      for (let i = 0; i < trace.length; i += 3) {
        ctx.beginPath();
        ctx.arc(trace[i].x, trace[i].y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Anchor Beacon
    ctx.save();
    ctx.translate(lvl.anchor.x, lvl.anchor.y);
    ctx.strokeStyle = leftAnchor ? '#34d399' : '#d4a853';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + Math.sin(elapsed * 4) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = leftAnchor ? 'rgba(52, 211, 153, 0.2)' : 'rgba(212, 168, 83, 0.2)';
    ctx.fill();
    ctx.fillStyle = '#eef2f9';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ANCHOR', 0, 36);
    ctx.restore();

    // Celestial Nodes & Orbits
    for (const n of lvl.nodes) {
      const pos = getNodePos(n, elapsed);
      if (n.orbit) {
        ctx.strokeStyle = 'rgba(212, 168, 83, 0.25)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(n.orbit.cx, n.orbit.cy, n.orbit.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        drawMechanicalArm(n.orbit.cx, n.orbit.cy, pos.x, pos.y);
      }
      const isGold = n.type === 'gold';
      ctx.fillStyle = isGold ? '#f5d68a' : '#f43f5e';
      ctx.shadowColor = isGold ? '#f5d68a' : '#f43f5e';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, n.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, pos.x, pos.y + n.radius + 14);
    }

    // Mechanical Rail Carriage on Perimeter Brass Rails
    const rw = ARENA_W - 36;
    const rh = ARENA_H - 36;
    let rcX = 18, rcY = 18, rcAngle = 0;
    const t = railCarriage.t;
    if (t < rw) {
      rcX = 18 + t; rcY = 18; rcAngle = 0;
    } else if (t < rw + rh) {
      rcX = 18 + rw; rcY = 18 + (t - rw); rcAngle = Math.PI / 2;
    } else if (t < 2 * rw + rh) {
      rcX = 18 + rw - (t - rw - rh); rcY = 18 + rh; rcAngle = Math.PI;
    } else {
      rcX = 18; rcY = 18 + rh - (t - 2 * rw - rh); rcAngle = -Math.PI / 2;
    }
    ctx.save();
    ctx.translate(rcX, rcY);
    ctx.rotate(rcAngle);
    ctx.fillStyle = '#d4a853';
    ctx.strokeStyle = '#fff3cd';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-10, -6, 20, 12);
    ctx.strokeRect(-10, -6, 20, 12);
    ctx.fillStyle = '#5ce1e6';
    ctx.beginPath();
    ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Selected Path Waypoints
    if (selectedPath.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 214, 138, 0.55)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(vehicle.x, vehicle.y);
      for (const wp of selectedPath) {
        ctx.lineTo(wp.x, wp.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      for (const wp of selectedPath) {
        ctx.fillStyle = '#f5d68a';
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Tutorial Coach Banner (Step-by-step guidance)
    if (lvl.isTutorial && gameState === 'playing') {
      const targetPos = getNodePos(lvl.nodes[0], elapsed);
      const enclosed = trace.length > 2 && pointInPolygon(targetPos.x, targetPos.y, trace);
      let stepText = 'STEP 1: Align your planimeter arm & drive out from the ANCHOR using Arrows/WASD or Mouse.';
      if (leftAnchor && !enclosed) {
        stepText = 'STEP 2: Move your vehicle around the pulsing TARGET REGION to trace its boundary.';
      } else if (enclosed) {
        stepText = 'STEP 3: Target enclosed! Return to the green ANCHOR BEACON to close the boundary.';
      }

      ctx.save();
      ctx.fillStyle = 'rgba(12, 18, 32, 0.88)';
      ctx.strokeStyle = '#d4a853';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(ARENA_W / 2 - 330, ARENA_H - 64, 660, 34, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f5d68a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stepText, ARENA_W / 2, ARENA_H - 47);
      ctx.restore();
    }

    // Mechanical Planimeter System (Pole Arm + Integrating Wheel + Tracer Arm)
    drawPlanimeterSystem();

    // Clockwork Rover Vehicle
    ctx.save();
    ctx.translate(vehicle.x, vehicle.y);
    ctx.rotate(vehicle.angle);

    // Body
    ctx.fillStyle = '#d4a853';
    ctx.strokeStyle = '#fff3cd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-12, -10);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stylus indicator
    ctx.fillStyle = stylusDown ? '#5ce1e6' : '#64748b';
    ctx.beginPath();
    ctx.arc(-8, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    // Audio cooldowns
  let gearSoundTimer = 0;
  let motorSoundTimer = 0;
  let warningSoundTimer = 0;

  // Completion Celebration Animation
    for (const r of completionRings) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 214, 138, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of completionParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // On-screen Key Press Indicator (bottom-left of observatory)
    const keyBadges = [
      { label: 'W', active: !!(keys['KeyW'] || keys['w']) },
      { label: 'A', active: !!(keys['KeyA'] || keys['a']) },
      { label: 'S', active: !!(keys['KeyS'] || keys['s']) },
      { label: 'D', active: !!(keys['KeyD'] || keys['d']) },
      { label: '↑', active: !!keys['ArrowUp'] },
      { label: '←', active: !!keys['ArrowLeft'] },
      { label: '↓', active: !!keys['ArrowDown'] },
      { label: '→', active: !!keys['ArrowRight'] },
      { label: 'SPACE', active: !!keys['Space'], w: 54 }
    ];
    ctx.save();
    let kx = 32;
    const ky = ARENA_H - 46;
    for (const kb of keyBadges) {
      const kw = kb.w || 26;
      ctx.fillStyle = kb.active ? 'rgba(92, 225, 230, 0.35)' : 'rgba(12, 18, 32, 0.75)';
      ctx.strokeStyle = kb.active ? '#5ce1e6' : 'rgba(212, 168, 83, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kb.active ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kb.label, kx + kw / 2, ky + 12);
      kx += kw + 6;
    }
    ctx.restore();

    ctx.restore();
  }

  // Main Loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // UI Event Listeners
  btnReset.addEventListener('click', () => loadLevel(currentLevelIdx));
  btnRetry.addEventListener('click', () => loadLevel(currentLevelIdx));
  btnResultMenu.addEventListener('click', () => {
    resultModal.classList.add('hidden');
    mainMenu.classList.remove('hidden');
  });
  btnNext.addEventListener('click', () => {
    if (currentLevelIdx < LEVELS.length - 1) {
      loadLevel(currentLevelIdx + 1);
    }
  });

  btnLevels.addEventListener('click', () => {
    levelsGrid.innerHTML = '';
    LEVELS.forEach((lvl, i) => {
      const tile = document.createElement('div');
      tile.className = 'level-tile' + (completedLevels.has(i) ? ' completed' : '');
      tile.innerHTML = `
        <div class="level-tile-num">CHART ${i + 1} ${completedLevels.has(i) ? '✓' : ''}</div>
        <div class="level-tile-name">${lvl.name.replace(/^Level \d+:\s*/, '')}</div>
      `;
      tile.addEventListener('click', () => {
        loadLevel(i);
        levelsModal.classList.add('hidden');
      });
      levelsGrid.appendChild(tile);
    });
    levelsModal.classList.remove('hidden');
  });

  btnCloseLevels.addEventListener('click', () => levelsModal.classList.add('hidden'));
  btnHelp.addEventListener('click', () => helpModal.classList.remove('hidden'));
  btnCloseHelp.addEventListener('click', () => helpModal.classList.add('hidden'));
  function toggleSound() {
    isMuted = !isMuted;
    btnMute.textContent = isMuted ? '🔇' : '🔊';
    btnMenuSound.textContent = isMuted ? 'Sound: OFF' : 'Sound: ON';
    btnPauseSound.textContent = isMuted ? 'Sound: OFF' : 'Sound: ON';
  }

  function togglePause() {
    if (gameState !== 'playing' || !mainMenu.classList.contains('hidden')) return;
    isPaused = !isPaused;
    pauseModal.classList.toggle('hidden', !isPaused);
  }

  btnPause.addEventListener('click', togglePause);
  btnResume.addEventListener('click', togglePause);
  btnPauseRestart.addEventListener('click', () => {
    isPaused = false;
    pauseModal.classList.add('hidden');
    loadLevel(currentLevelIdx);
  });
  btnPauseSound.addEventListener('click', toggleSound);
  btnPauseMenu.addEventListener('click', () => {
    isPaused = false;
    pauseModal.classList.add('hidden');
    mainMenu.classList.remove('hidden');
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') togglePause();
  });

  btnMute.addEventListener('click', toggleSound);
  btnMenuSound.addEventListener('click', toggleSound);

  btnMenuStart.addEventListener('click', () => {
    initAudio();
    if (document.activeElement) document.activeElement.blur();
    mainMenu.classList.add('hidden');
    loadLevel(0);
  });

  btnMenuHelp.addEventListener('click', () => {
    helpModal.classList.remove('hidden');
  });

  loadLevel(0);
  requestAnimationFrame(loop);
})();
