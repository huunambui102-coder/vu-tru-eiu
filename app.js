(() => {
  "use strict";

  const IS_MOBILE = window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 720;
  function getDefaultCamRadius() {
    return window.innerWidth < window.innerHeight ? 210 : 198;
  }
  const DEFAULT_CAM_RADIUS = getDefaultCamRadius();

  const MEMORIES = Array.isArray(window.EIU_MEMORIES) ? window.EIU_MEMORIES : [];
  const DEFAULT_TEXT_CONFIG = window.BIG_BANG_TEXT_CONFIG || {
    eyebrow: "SAU VỤ NỔ BIG BANG",
    title: "Những Vì Sao Mang Tên Eiu",
    subtitle: "2024 — 2026",
    lines: ["[Bảng text sẽ được cập nhật sau]"],
    closingSignature: "✦",
    scrollSpeedPxPerSec: 46,
    loop: false
  };

  // ===========================
  // DOM References
  // ===========================
  const dom = {
    body: document.body,
    canvas: document.getElementById("cosmos-canvas"),
    photoLayer: document.getElementById("photo-nodes-layer"),
    singularityFlash: document.getElementById("singularity-flash"),
    bhBadge: document.getElementById("blackhole-hover-badge"),
    brandSub: document.getElementById("brand-sub"),
    yearPills: document.querySelectorAll(".year-pill"),
    btnSupernova: document.getElementById("btn-supernova"),
    btnFocusBh: document.getElementById("btn-focus-bh"),
    btnResetView: document.getElementById("btn-reset-view"),
    btnAudio: document.getElementById("btn-audio"),
    iconAudioOff: document.getElementById("icon-audio-off"),
    iconAudioOn: document.getElementById("icon-audio-on"),
    btnFullscreen: document.getElementById("btn-fullscreen"),
    novaCounter: document.getElementById("nova-counter"),
    btnPrev: document.getElementById("btn-prev"),
    btnNext: document.getElementById("btn-next"),
    btnVoyage: document.getElementById("btn-voyage"),
    iconPlay: document.getElementById("icon-play"),
    iconPause: document.getElementById("icon-pause"),
    scrubber: document.getElementById("timeline-scrubber"),
    timelineFill: document.getElementById("timeline-fill"),
    timelineThumb: document.getElementById("timeline-thumb"),
    dockDate: document.getElementById("dock-date"),
    dockIndex: document.getElementById("dock-index"),
    photoModal: document.getElementById("photo-modal"),
    modalBackdrop: document.getElementById("modal-backdrop"),
    modalClose: document.getElementById("modal-close"),
    modalPrev: document.getElementById("modal-prev"),
    modalNext: document.getElementById("modal-next"),
    modalImg: document.getElementById("modal-img"),
    modalVideo: document.getElementById("modal-video"),
    modalDate: document.getElementById("modal-date"),
    modalSeq: document.getElementById("modal-seq"),
    modalName: document.getElementById("modal-name"),
    whiteStage: document.getElementById("white-stage"),
    whiteMotesCanvas: document.getElementById("white-motes-canvas"),
    scrollViewport: document.getElementById("scroll-viewport"),
    scrollTrack: document.getElementById("scroll-track"),
    whiteEyebrow: document.getElementById("white-eyebrow"),
    whiteTitle: document.getElementById("white-title"),
    whiteSubtitle: document.getElementById("white-subtitle"),
    whiteLines: document.getElementById("white-lines"),
    whiteClosing: document.getElementById("white-closing"),
    btnTextPlay: document.getElementById("btn-text-play"),
    btnTextSpeed: document.getElementById("btn-text-speed"),
    btnTextRestart: document.getElementById("btn-text-restart"),
    btnTextEdit: document.getElementById("btn-text-edit"),
    btnReturnCosmos: document.getElementById("btn-return-cosmos"),
    editorModal: document.getElementById("text-editor-modal"),
    btnEditorClose: document.getElementById("btn-editor-close"),
    editorTitleInput: document.getElementById("editor-title-input"),
    editorBodyInput: document.getElementById("editor-body-input"),
    btnEditorApply: document.getElementById("btn-editor-apply"),
    toast: document.getElementById("toast")
  };

  // ===========================
  // Global State
  // ===========================
  const state = {
    phase: "cosmos", // "cosmos" | "collapsing" | "singularity" | "bigbang" | "white"
    phaseStartedAt: 0,
    activeIndex: 0,
    yearFilter: "all",
    isVoyaging: false,
    voyageTimer: null,
    modalOpen: false,
    collisionCount: 0,
    hoveringBlackHole: false,
    cameraShake: 0,
    toastTimer: null,
    pointer: {
      x: 0,
      y: 0,
      ndcX: 0,
      ndcY: 0,
      type: "mouse",
      isDragging: false,
      downX: 0,
      downY: 0,
      lastX: 0,
      lastY: 0,
      dragDist: 0,
      activePointers: new Map(),
      lastPinchDist: null,
      lastTapAt: 0
    },
    textConfig: {
      eyebrow: DEFAULT_TEXT_CONFIG.eyebrow,
      title: DEFAULT_TEXT_CONFIG.title,
      subtitle: DEFAULT_TEXT_CONFIG.subtitle,
      lines: [...(DEFAULT_TEXT_CONFIG.lines || [])],
      closingSignature: DEFAULT_TEXT_CONFIG.closingSignature,
      scrollSpeedPxPerSec: DEFAULT_TEXT_CONFIG.scrollSpeedPxPerSec || 46,
      loop: Boolean(DEFAULT_TEXT_CONFIG.loop)
    },
    whiteScroll: {
      playing: true,
      speedMult: 1,
      offsetY: 0,
      totalHeight: 0,
      viewportHeight: 0
    }
  };

  // ===========================
  // Helpers
  // ===========================
  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatDateVN(ms, withTime = false) {
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return "";
    const base = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
    if (!withTime) return base;
    return `${base} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function getYearStr(ms) {
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? "" : String(d.getFullYear());
  }

  function formatDuration(sec) {
    const s = Math.max(1, Math.round(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${pad2(r)}`;
  }

  function showToast(msg, duration = 2600) {
    clearTimeout(state.toastTimer);
    dom.toast.textContent = msg;
    dom.toast.classList.add("is-visible");
    state.toastTimer = setTimeout(() => {
      dom.toast.classList.remove("is-visible");
    }, duration);
  }

  // ===========================
  // Synthesized Cosmic Spatial Audio Engine
  // ===========================
  const audio = {
    ctx: null,
    enabled: false,
    ducked: false,
    master: null,
    dryBus: null,
    reverbBus: null,
    padBus: null,
    padFilter: null,
    padLfo: null,
    droneOscs: [],
    sparkleTimer: null,
    noiseBuffer: null,

    ensureContext() {
      if (this.ctx) return this.ctx;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;

      // Soft studio limiter/compressor to prevent clipping during Big Bang / Supernovas
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.005;
      comp.release.value = 0.25;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.value = 0.78;
      this.dryBus.connect(this.master);

      this.padBus = this.ctx.createGain();
      this.padBus.gain.value = 0.85;
      this.padBus.connect(this.dryBus);

      // Synthesize lush 3.2s stereo space reverb impulse response
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * 3.2);
      const ir = this.ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const decay = Math.pow(1 - i / len, 2.6);
          const white = (Math.random() * 2 - 1) * decay;
          lp = lp * 0.72 + white * 0.28;
          data[i] = lp;
        }
      }
      const convolver = this.ctx.createConvolver();
      convolver.buffer = ir;
      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.56;
      convolver.connect(wetGain);
      wetGain.connect(this.master);
      this.reverbBus = convolver;

      // Also build reusable filtered white-noise buffer for plasma/shockwave effects
      const nLen = Math.floor(rate * 2.5);
      const nBuf = this.ctx.createBuffer(1, nLen, rate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) nData[i] = Math.random() * 2 - 1;
      this.noiseBuffer = nBuf;

      return this.ctx;
    },

    toggle() {
      const ctx = this.ensureContext();
      if (!ctx) {
        showToast("Trình duyệt không hỗ trợ Web Audio");
        return false;
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      this.enabled = !this.enabled;
      const now = ctx.currentTime;

      if (this.enabled) {
        this.startAmbientPad();
        this.startStarlightSparkles();
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(0.36, now, 0.5);
        showToast("Đã bật âm thanh không gian HD");
      } else {
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(0.0001, now, 0.28);
        showToast("Đã tắt âm thanh");
      }
      return this.enabled;
    },

    duck(isDucked) {
      if (!this.ctx || !this.padBus || !this.enabled) return;
      this.ducked = isDucked;
      const now = this.ctx.currentTime;
      this.padBus.gain.cancelScheduledValues(now);
      this.padBus.gain.setTargetAtTime(isDucked ? 0.1 : 0.85, now, 0.35);
    },

    startAmbientPad() {
      if (this.droneOscs.length || !this.ctx) return;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 460;
      filter.Q.value = 1.4;
      filter.connect(this.padBus);
      filter.connect(this.reverbBus);
      this.padFilter = filter;

      // Slow breathing LFO modulating the pad filter cutoff
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.085;
      lfoGain.gain.value = 230;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.padLfo = lfo;

      // Rich Cmaj9 stereo-detuned pad voices (sub + fifth + ninth + major third)
      const voices = [
        { f: 65.41, detune: -4, type: "sine", gain: 0.16 },
        { f: 65.41, detune: 5, type: "triangle", gain: 0.07 },
        { f: 98.0, detune: -6, type: "triangle", gain: 0.08 },
        { f: 146.83, detune: 6, type: "sine", gain: 0.075 },
        { f: 164.81, detune: -5, type: "sine", gain: 0.06 },
        { f: 246.94, detune: 7, type: "sine", gain: 0.045 }
      ];

      voices.forEach((v) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = v.type;
        osc.frequency.value = v.f;
        osc.detune.value = v.detune;
        g.gain.value = v.gain;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.droneOscs.push({ osc, g });
      });
    },

    startStarlightSparkles() {
      if (this.sparkleTimer) return;
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66];
      this.sparkleTimer = setInterval(() => {
        if (!this.enabled || !this.ctx || this.ducked || state.phase !== "cosmos") return;
        const freq = scale[Math.floor(Math.random() * scale.length)];
        this.playBellNote(freq, 0.032, 2.2);
      }, 2600);
    },

    playBellNote(freq, peak = 0.045, dur = 1.6) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.dryBus);
      gain.connect(this.reverbBus);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    },

    playSelectChime(idx) {
      if (!this.enabled || !this.ctx) return;
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      this.playBellNote(pentatonic[idx % pentatonic.length], 0.048, 1.3);
    },

    playSupernova(intensity = 1) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;

      // 1. Sub-bass impact
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150 * intensity, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 1.15);
      gain.gain.setValueAtTime(0.32 * clamp(intensity, 0.6, 1.35), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
      osc.connect(gain);
      gain.connect(this.dryBus);
      gain.connect(this.reverbBus);
      osc.start(now);
      osc.stop(now + 1.3);

      // 2. Filtered plasma shockwave noise whoosh
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(900, now);
        bp.frequency.exponentialRampToValueAtTime(180, now + 1.3);
        bp.Q.value = 1.6;
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.18 * clamp(intensity, 0.6, 1.3), now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
        src.connect(bp);
        bp.connect(nGain);
        nGain.connect(this.reverbBus);
        src.start(now);
        src.stop(now + 1.4);
      }

      // 3. Crystalline harmonic shimmer chord
      [523.25, 659.25, 987.77].forEach((f, k) => {
        this.playBellNote(f * (0.98 + Math.random() * 0.04), 0.055 / (k * 0.4 + 1), 1.9);
      });
    },

    playCollapseRumble() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(38, now);
      osc.frequency.exponentialRampToValueAtTime(145, now + 3.7);
      osc2.frequency.setValueAtTime(57, now);
      osc2.frequency.exponentialRampToValueAtTime(220, now + 3.7);

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.value = 4.2;
      filter.frequency.setValueAtTime(110, now);
      filter.frequency.exponentialRampToValueAtTime(920, now + 3.7);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 3.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 4.15);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.dryBus);
      gain.connect(this.reverbBus);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 4.2);
      osc2.stop(now + 4.2);
    },

    playBigBang() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;

      const boom = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      boom.type = "sine";
      boom.frequency.setValueAtTime(155, now);
      boom.frequency.exponentialRampToValueAtTime(22, now + 2.8);
      bGain.gain.setValueAtTime(0.65, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 2.95);
      boom.connect(bGain);
      bGain.connect(this.dryBus);
      bGain.connect(this.reverbBus);
      boom.start(now);
      boom.stop(now + 3.0);

      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const lp = this.ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(2800, now);
        lp.frequency.exponentialRampToValueAtTime(220, now + 2.2);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.38, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
        src.connect(lp);
        lp.connect(nGain);
        nGain.connect(this.reverbBus);
        src.start(now);
        src.stop(now + 2.4);
      }

      // Luminous ethereal major-9th choir/piano chord blooming into the white phase
      [261.63, 329.63, 392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
        const chordOsc = this.ctx.createOscillator();
        const cGain = this.ctx.createGain();
        chordOsc.type = i % 2 === 0 ? "sine" : "triangle";
        chordOsc.frequency.value = freq;
        cGain.gain.setValueAtTime(0.001, now + 0.45);
        cGain.gain.linearRampToValueAtTime(0.085 / (i * 0.32 + 1), now + 1.55);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + 6.2);
        chordOsc.connect(cGain);
        cGain.connect(this.reverbBus);
        chordOsc.start(now + 0.42);
        chordOsc.stop(now + 6.3);
      });
    }
  };

  // ===========================
  // Three.js Scene Setup
  // ===========================
  let renderer, scene, camera;
  const raycaster = new THREE.Raycaster();
  const tmpVec = new THREE.Vector3();
  const tmpVec2 = new THREE.Vector3();

  const camCtrl = {
    // Spherical orbit around target
    theta: 0.25,
    phi: 1.24,
    radius: DEFAULT_CAM_RADIUS,
    targetTheta: 0.25,
    targetPhi: 1.24,
    targetRadius: DEFAULT_CAM_RADIUS,
    lookAt: new THREE.Vector3(0, 0, 0),
    targetLookAt: new THREE.Vector3(0, 0, 0),
    autoDriftSpeed: 0.015,
    userInteractedRecently: 0
  };

  function createGlowTexture(innerColor, midColor, outerColor = "rgba(0,0,0,0)") {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.28, midColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  const textures = {
    star: null,
    nebula: null,
    spark: null
  };

  // World collections
  const starSystem = {
    points: null,
    basePos: null,
    pos: null,
    uniforms: { uTime: { value: 0 } },
    count: IS_MOBILE ? 3200 : 5600
  };

  const milkyWaySystem = {
    points: null,
    basePos: null,
    pos: null,
    count: IS_MOBILE ? 1400 : 2600
  };

  const shootingStarSystem = {
    items: [] // { line, pos, dir, speed, life, maxLife }
  };

  const nebulaSystem = {
    points: null,
    basePos: null,
    pos: null,
    count: 360
  };

  const constellationSystem = {
    group: new THREE.Group(),
    clusters: [], // { name, stars: [{ basePos, pos }], lines, lineGeo, pointsGeo, baseColors, hitMeshes }
    hitMeshes: []
  };

  const photoSystem = {
    nodes: [], // { index, item, basePos, pos, el, dateEl, cardW, cardH, yearStr }
    starCores: null,
    starCoreGeo: null,
    timelineLine: null,
    timelineGeo: null,
    timelineBeads: null,
    timelineBeadGeo: null,
    timelineCurve: null,
    timelineSampleCount: 1100,
    pulses: null,
    pulseCount: 44,
    pulseOffsets: []
  };

  const blackHole = {
    group: new THREE.Group(),
    horizon: null,
    photonRing: null,
    disk: null,
    lensingArch: null,
    infallDust: null,
    infallAngles: [],
    infallRadii: [],
    infallSpeeds: [],
    hitSphere: null,
    singularityCore: null,
    diskUniforms: null,
    photonUniforms: null
  };

  const collisionSystem = {
    bodies: [], // { mesh, trailPoints, pos, basePos, vel, radius, color, trail }
    explosions: [], // { points, geo, velocities, ages, maxAge, ringA, ringB, flashMesh }
    comets: [] // player-launched comets flying toward target before supernova
  };

  const bigBangSystem = {
    points: null,
    geo: null,
    velocities: null,
    positions: null,
    count: IS_MOBILE ? 8000 : 14000,
    active: false,
    shockwaveSphere: null
  };

  function initThree() {
    textures.star = createGlowTexture("rgba(255,255,255,1)", "rgba(185,225,255,0.45)", "rgba(0,0,0,0)");
    textures.nebula = createGlowTexture("rgba(155,190,255,0.22)", "rgba(110,95,215,0.08)", "rgba(0,0,0,0)");
    textures.spark = createGlowTexture("rgba(255,255,255,1)", "rgba(255,205,130,0.65)", "rgba(0,0,0,0)");

    renderer = new THREE.WebGLRenderer({
      canvas: dom.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.85 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x03040b, 1);

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x03040b, 0.00078);

    const initFov = window.innerWidth < window.innerHeight ? 62 : 56;
    camera = new THREE.PerspectiveCamera(initFov, window.innerWidth / window.innerHeight, 0.5, 2600);
    updateCameraFromOrbit(1);

    buildStarfield();
    buildMilkyWayBand();
    buildNebulaClouds();
    buildInteractiveConstellations();
    buildBlackHole();
    buildPhotoTimelineConstellation();
    buildAutonomousBodies();
    buildBigBangParticles();
    buildShootingStars();
  }

  // ===========================
  // 1. 3D Twinkling Starfield, Milky Way & Nebulae
  // ===========================
  function buildStarfield() {
    const n = starSystem.count;
    const basePos = new Float32Array(n * 3);
    const pos = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    const sizes = new Float32Array(n);
    const phases = new Float32Array(n);
    const speeds = new Float32Array(n);

    const palette = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#b8e4ff"),
      new THREE.Color("#ffe2b5"),
      new THREE.Color("#dcc6ff"),
      new THREE.Color("#ffc2da"),
      new THREE.Color("#9fe8ff")
    ];

    for (let i = 0; i < n; i++) {
      const r = 165 + Math.pow(Math.random(), 0.72) * 620;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.cos(phi) * 0.8;
      const z = r * Math.sin(phi) * Math.sin(theta);

      basePos[i * 3] = x;
      basePos[i * 3 + 1] = y;
      basePos[i * 3 + 2] = z;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      const c = palette[Math.floor(Math.random() * palette.length)];
      const bright = 0.65 + Math.random() * 0.35;
      colors[i * 3] = c.r * bright;
      colors[i * 3 + 1] = c.g * bright;
      colors[i * 3 + 2] = c.b * bright;

      sizes[i] = Math.random() < 0.08 ? 4.4 + Math.random() * 4.2 : 1.4 + Math.random() * 2.5;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 1.2 + Math.random() * 3.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: starSystem.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        attribute float aSpeed;
        uniform float uTime;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = aColor;
          vTwinkle = 0.7 + 0.3 * sin(uTime * aSpeed + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * vTwinkle * (320.0 / max(-mvPosition.z, 20.0));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          float core = exp(-d * 10.0);
          float halo = smoothstep(0.5, 0.0, d) * 0.55;
          float crossSpike = (exp(-abs(uv.x) * 26.0) + exp(-abs(uv.y) * 26.0)) * smoothstep(0.48, 0.0, d) * 0.28;
          float alpha = clamp((core + halo + crossSpike) * vTwinkle, 0.0, 1.0);
          vec3 finalCol = mix(vColor, vec3(1.0), core * 0.72);
          gl_FragColor = vec4(finalCol, alpha);
        }
      `
    });

    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    starSystem.points = pts;
    starSystem.basePos = basePos;
    starSystem.pos = pos;
  }

  function buildMilkyWayBand() {
    const n = milkyWaySystem.count;
    const basePos = new Float32Array(n * 3);
    const pos = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);

    const cCore = new THREE.Color("#ffdba6");
    const cArm = new THREE.Color("#7bc5ff");
    const cOuter = new THREE.Color("#b488ff");

    const tiltX = 0.48;
    const tiltZ = -0.32;
    const cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
    const cosZ = Math.cos(tiltZ), sinZ = Math.sin(tiltZ);

    for (let i = 0; i < n; i++) {
      const arm = i % 2;
      const dist = 120 + Math.pow(Math.random(), 0.85) * 420;
      const armAngle = arm * Math.PI + dist * 0.012 + (Math.random() - 0.5) * 0.95;
      const spreadY = (Math.random() - 0.5) * (24 + dist * 0.08);

      let x = Math.cos(armAngle) * dist;
      let y = spreadY;
      let z = Math.sin(armAngle) * dist;

      // Tilt galaxy plane dramatically across the sky
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;
      const x2 = x * cosZ - y1 * sinZ;
      const y2 = x * sinZ + y1 * cosZ;

      basePos[i * 3] = x2;
      basePos[i * 3 + 1] = y2;
      basePos[i * 3 + 2] = z1;
      pos[i * 3] = x2;
      pos[i * 3 + 1] = y2;
      pos[i * 3 + 2] = z1;

      const t = clamp((dist - 120) / 420, 0, 1);
      const col = t < 0.4 ? cCore.clone().lerp(cArm, t / 0.4) : cArm.clone().lerp(cOuter, (t - 0.4) / 0.6);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 4.8,
      map: textures.star,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    milkyWaySystem.points = pts;
    milkyWaySystem.basePos = basePos;
    milkyWaySystem.pos = pos;
  }

  function buildShootingStars() {
    for (let i = 0; i < 3; i++) {
      const geo = new THREE.BufferGeometry();
      const arr = new Float32Array(6);
      geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      const mat = new THREE.LineBasicMaterial({
        color: i === 0 ? 0xffffff : i === 1 ? 0x9be7ff : 0xffdfab,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      shootingStarSystem.items.push({
        line,
        mat,
        arr,
        pos: new THREE.Vector3(),
        dir: new THREE.Vector3(),
        speed: 220,
        life: -Math.random() * 4,
        maxLife: 1.15,
        cooldown: 2 + Math.random() * 5
      });
    }
  }

  function buildNebulaClouds() {
    const n = nebulaSystem.count;
    const basePos = new Float32Array(n * 3);
    const pos = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);

    const nebPalette = [
      new THREE.Color("#2948a8"),
      new THREE.Color("#5b319c"),
      new THREE.Color("#1d6f8a"),
      new THREE.Color("#913b72")
    ];

    for (let i = 0; i < n; i++) {
      const r = 90 + Math.random() * 290;
      const ang = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 140;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      basePos[i * 3] = x;
      basePos[i * 3 + 1] = y;
      basePos[i * 3 + 2] = z;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      const c = nebPalette[i % nebPalette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 56,
      map: textures.nebula,
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    nebulaSystem.points = pts;
    nebulaSystem.basePos = basePos;
    nebulaSystem.pos = pos;
  }

  // ===========================
  // 2. Interactive 3D Constellations (Các vì tinh tú 3D)
  // ===========================
  function buildInteractiveConstellations() {
    scene.add(constellationSystem.group);

    const specs = [
      { name: "Chòm Sao Thiên Hà", az: 0.4, el: 0.48, dist: 315, color: "#7be2ff" },
      { name: "Tinh Tú Bình Minh", az: 1.5, el: -0.32, dist: 332, color: "#ffd48a" },
      { name: "Chòm Sao Ký Ức", az: 2.6, el: 0.36, dist: 308, color: "#d5a6ff" },
      { name: "Vành Đai Cực Quang", az: 3.7, el: -0.45, dist: 340, color: "#80ffdb" },
      { name: "Chòm Sao Ngân Hà", az: 4.8, el: 0.52, dist: 325, color: "#ff9ed2" },
      { name: "Tinh Tú Hừng Đông", az: 5.7, el: -0.22, dist: 310, color: "#9ec5ff" }
    ];

    specs.forEach((spec) => {
      const cx = spec.dist * Math.cos(spec.el) * Math.cos(spec.az);
      const cy = spec.dist * Math.sin(spec.el);
      const cz = spec.dist * Math.cos(spec.el) * Math.sin(spec.az);
      const center = new THREE.Vector3(cx, cy, cz);

      const starCount = 7;
      const stars = [];
      for (let i = 0; i < starCount; i++) {
        const offset = new THREE.Vector3(
          (Math.random() - 0.5) * 48,
          (Math.random() - 0.5) * 38,
          (Math.random() - 0.5) * 48
        );
        const p = center.clone().add(offset);
        stars.push({
          basePos: p.clone(),
          pos: p.clone()
        });
      }

      const ptArr = new Float32Array(starCount * 3);
      stars.forEach((s, i) => {
        ptArr[i * 3] = s.pos.x;
        ptArr[i * 3 + 1] = s.pos.y;
        ptArr[i * 3 + 2] = s.pos.z;
      });
      const ptGeo = new THREE.BufferGeometry();
      ptGeo.setAttribute("position", new THREE.BufferAttribute(ptArr, 3));
      const ptMat = new THREE.PointsMaterial({
        size: 7.5,
        map: textures.star,
        color: new THREE.Color(spec.color),
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const ptObj = new THREE.Points(ptGeo, ptMat);
      constellationSystem.group.add(ptObj);

      // Connect constellation edges sequentially + 1 cross link
      const pairs = [];
      for (let i = 0; i < starCount - 1; i++) pairs.push([i, i + 1]);
      pairs.push([1, 4], [2, 5]);
      const lineArr = new Float32Array(pairs.length * 6);
      pairs.forEach(([a, b], idx) => {
        lineArr[idx * 6] = stars[a].pos.x;
        lineArr[idx * 6 + 1] = stars[a].pos.y;
        lineArr[idx * 6 + 2] = stars[a].pos.z;
        lineArr[idx * 6 + 3] = stars[b].pos.x;
        lineArr[idx * 6 + 4] = stars[b].pos.y;
        lineArr[idx * 6 + 5] = stars[b].pos.z;
      });
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute("position", new THREE.BufferAttribute(lineArr, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(spec.color),
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending
      });
      const lineObj = new THREE.LineSegments(lineGeo, lineMat);
      constellationSystem.group.add(lineObj);

      // Clickable invisible proxy sphere for this constellation
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(20, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.copy(center);
      hitMesh.userData = {
        kind: "constellation",
        name: spec.name,
        color: spec.color,
        lineMat,
        ptMat
      };
      constellationSystem.group.add(hitMesh);
      constellationSystem.hitMeshes.push(hitMesh);

      constellationSystem.clusters.push({
        name: spec.name,
        center,
        stars,
        pairs,
        ptGeo,
        lineGeo,
        lineMat,
        ptMat,
        hitMesh
      });
    });
  }

  // ===========================
  // 3. Interactive Gargantua 3D Black Hole
  // ===========================
  function buildBlackHole() {
    scene.add(blackHole.group);

    // 1. Pitch-black Event Horizon Sphere
    const horizonGeo = new THREE.SphereGeometry(6.8, 48, 48);
    const horizonMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    blackHole.horizon = new THREE.Mesh(horizonGeo, horizonMat);
    blackHole.group.add(blackHole.horizon);

    // 2. Relativistic Photon Rim (Fresnel glow around the black core)
    blackHole.photonUniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 }
    };
    const photonGeo = new THREE.SphereGeometry(7.35, 48, 48);
    const photonMat = new THREE.ShaderMaterial({
      uniforms: blackHole.photonUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 V = normalize(vViewPos);
          float rim = 1.0 - max(dot(normalize(vNormal), V), 0.0);
          float glow = pow(rim, 3.2) * (1.25 + 0.18 * sin(uTime * 3.0)) * uIntensity;
          vec3 col = mix(vec3(1.0, 0.52, 0.16), vec3(1.0, 0.94, 0.82), pow(rim, 5.0));
          gl_FragColor = vec4(col * glow, clamp(glow, 0.0, 1.0));
        }
      `
    });
    blackHole.photonRing = new THREE.Mesh(photonGeo, photonMat);
    blackHole.group.add(blackHole.photonRing);

    // 3. Swirling Doppler-Beamed Accretion Disk Shader
    blackHole.diskUniforms = {
      uTime: { value: 0 },
      uBoost: { value: 1.0 }
    };
    const diskGeo = new THREE.RingGeometry(7.2, 26.5, 144, 14);
    const diskMat = new THREE.ShaderMaterial({
      uniforms: blackHole.diskUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uBoost;
        varying vec2 vPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p *= 2.04;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          float r = length(vPos);
          float normR = clamp((r - 7.2) / 19.3, 0.0, 1.0);
          float ang = atan(vPos.y, vPos.x);

          float spin = uTime * (1.75 - normR * 0.95) * uBoost;
          float swirl = ang + 12.0 / (r * 0.34) - spin;

          float bands = 0.5 + 0.5 * sin(swirl * 3.0 + fbm(vec2(r * 0.75, swirl)) * 5.2);
          float fine = fbm(vec2(r * 1.5 - uTime * 1.5, ang * 4.0 + spin));
          float doppler = 0.78 + 0.42 * cos(ang - 0.55);

          float radialMask = smoothstep(0.0, 0.06, normR) * (1.0 - smoothstep(0.28, 1.0, normR));
          float intensity = radialMask * (0.42 + 0.58 * bands) * (0.58 + 0.52 * fine) * doppler * uBoost;

          vec3 hotInner = vec3(1.0, 0.97, 0.88);
          vec3 fieryMid = vec3(1.0, 0.56, 0.18);
          vec3 magentaRim = vec3(0.75, 0.42, 1.0);
          vec3 cosmicOuter = vec3(0.38, 0.72, 1.0);
          vec3 col = mix(hotInner, fieryMid, smoothstep(0.03, 0.38, normR));
          col = mix(col, magentaRim, smoothstep(0.45, 0.72, normR));
          col = mix(col, cosmicOuter, smoothstep(0.72, 0.98, normR));

          gl_FragColor = vec4(col * intensity * 1.45, clamp(intensity * 1.2, 0.0, 1.0));
        }
      `
    });
    blackHole.disk = new THREE.Mesh(diskGeo, diskMat);
    blackHole.disk.rotation.x = Math.PI * 0.42;
    blackHole.disk.rotation.y = 0.2;
    blackHole.group.add(blackHole.disk);

    // Outer soft volumetric halo corona around Black Hole
    const bhCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.spark,
        color: 0xffaa55,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    bhCorona.scale.set(44, 44, 1);
    blackHole.group.add(bhCorona);

    // 4. Vertical Gravitational Lensing Halo (orthogonal bent light arch)
    const archGeo = new THREE.RingGeometry(7.4, 15.5, 96, 4);
    const archMat = diskMat.clone();
    archMat.uniforms = blackHole.diskUniforms;
    blackHole.lensingArch = new THREE.Mesh(archGeo, archMat);
    blackHole.lensingArch.rotation.y = 0.35;
    blackHole.lensingArch.rotation.x = 0.12;
    blackHole.group.add(blackHole.lensingArch);

    // 5. Orbiting Infall Dust around Black Hole
    const dustCount = 340;
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    const cHot = new THREE.Color("#ffdca8");
    const cRim = new THREE.Color("#7be2ff");

    for (let i = 0; i < dustCount; i++) {
      const r = 8.2 + Math.random() * 19;
      const ang = Math.random() * Math.PI * 2;
      const speed = (0.45 + Math.random() * 0.7) * (12 / r);
      blackHole.infallRadii.push(r);
      blackHole.infallAngles.push(ang);
      blackHole.infallSpeeds.push(speed);

      const y = (Math.random() - 0.5) * 2.4;
      dustPos[i * 3] = Math.cos(ang) * r;
      dustPos[i * 3 + 1] = y;
      dustPos[i * 3 + 2] = Math.sin(ang) * r;

      const c = cHot.clone().lerp(cRim, (r - 8.2) / 19);
      dustCol[i * 3] = c.r;
      dustCol[i * 3 + 1] = c.g;
      dustCol[i * 3 + 2] = c.b;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute("color", new THREE.BufferAttribute(dustCol, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 1.5,
      map: textures.spark,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    blackHole.infallDust = new THREE.Points(dustGeo, dustMat);
    blackHole.infallDust.rotation.x = 0.25;
    blackHole.group.add(blackHole.infallDust);

    // 6. Singularity Core (hidden until Stage 2 compression)
    const singGeo = new THREE.SphereGeometry(1.1, 24, 24);
    const singMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0
    });
    blackHole.singularityCore = new THREE.Mesh(singGeo, singMat);
    blackHole.group.add(blackHole.singularityCore);

    // 7. Generous Hit Sphere for easy hover/click
    blackHole.hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(16, 20, 20),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    blackHole.hitSphere.userData = { kind: "blackhole" };
    blackHole.group.add(blackHole.hitSphere);
  }

  // ===========================
  // 4. 3D Photo Constellation & Chronological Filament
  // ===========================
  function buildPhotoTimelineConstellation() {
    const total = MEMORIES.length;
    if (total === 0) return;

    const imgCount = MEMORIES.filter((m) => m.type !== "video").length;
    const vidCount = total - imgCount;
    const minYear = getYearStr(MEMORIES[0].ms) || "2023";
    const maxYear = getYearStr(MEMORIES[total - 1].ms) || "2026";
    dom.brandSub.textContent = vidCount > 0
      ? `Drive & Photos · ${imgCount} ảnh & ${vidCount} video · ${minYear} — ${maxYear}`
      : `Drive & Photos · ${total} vì sao ảnh · ${minYear} — ${maxYear}`;

    const starPos = new Float32Array(total * 3);
    const starCol = new Float32Array(total * 3);
    const cStart = new THREE.Color("#7be2ff");
    const cMid = new THREE.Color("#c499ff");
    const cEnd = new THREE.Color("#ffd48a");

    const curvePoints = [];

    MEMORIES.forEach((item, idx) => {
      const t = total > 1 ? idx / (total - 1) : 0;
      // Wide 3D cosmic spiral orbiting outside the Black Hole with generous spacing
      const angle = idx * 0.78 - Math.PI * 0.35;
      const radius = 65 + t * 245 + Math.sin(idx * 0.9) * 14;
      const y = (t - 0.5) * 195 + Math.cos(idx * 0.65) * 26;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const basePos = new THREE.Vector3(x, y, z);
      const pos = basePos.clone();
      curvePoints.push(pos);

      starPos[idx * 3] = pos.x;
      starPos[idx * 3 + 1] = pos.y;
      starPos[idx * 3 + 2] = pos.z;

      const c = t < 0.5
        ? cStart.clone().lerp(cMid, t * 2)
        : cMid.clone().lerp(cEnd, (t - 0.5) * 2);
      starCol[idx * 3] = c.r;
      starCol[idx * 3 + 1] = c.g;
      starCol[idx * 3 + 2] = c.b;

      // Create DOM star card synced to 3D projection
      const nodeEl = document.createElement("div");
      nodeEl.className = "photo-node";
      nodeEl.dataset.index = String(idx);

      const cardEl = document.createElement("div");
      cardEl.className = "photo-node-card";

      const aspect = item.w && item.h ? item.w / item.h : 0.75;
      const baseH = IS_MOBILE ? 94 : 112;
      const baseW = clamp(Math.round(baseH * aspect), IS_MOBILE ? 64 : 74, IS_MOBILE ? 140 : 168);
      cardEl.style.width = `${baseW}px`;
      cardEl.style.height = `${baseH}px`;

      const imgEl = document.createElement("img");
      imgEl.className = "photo-node-img";
      imgEl.src = item.thumb;
      imgEl.alt = formatDateVN(item.ms);
      imgEl.loading = idx < 25 ? "eager" : "lazy";
      imgEl.decoding = "async";

      const dateEl = document.createElement("span");
      dateEl.className = "photo-node-date";
      dateEl.textContent = formatDateVN(item.ms);

      cardEl.appendChild(imgEl);
      if (item.type === "video") {
        const badge = document.createElement("span");
        badge.className = "photo-node-video-badge";
        badge.textContent = `▶ ${formatDuration(item.duration)}`;
        cardEl.appendChild(badge);
      }
      nodeEl.appendChild(cardEl);
      nodeEl.appendChild(dateEl);
      dom.photoLayer.appendChild(nodeEl);

      nodeEl.addEventListener("click", () => {
        if (state.phase !== "cosmos" || state.pointer.dragDist > 8) return;
        selectMemory(idx, true, true);
        openPhotoModal(idx);
      });

      photoSystem.nodes.push({
        index: idx,
        item,
        yearStr: getYearStr(item.ms),
        basePos,
        pos,
        el: nodeEl,
        dateEl,
        cardW: baseW,
        cardH: baseH,
        collapseAngle: 0,
        collapseRadius: basePos.length()
      });
    });

    // Glowing WebGL star cores behind every photo
    const coreGeo = new THREE.BufferGeometry();
    coreGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    coreGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
    const coreMat = new THREE.PointsMaterial({
      size: 6.2,
      map: textures.star,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    photoSystem.starCores = new THREE.Points(coreGeo, coreMat);
    photoSystem.starCoreGeo = coreGeo;
    scene.add(photoSystem.starCores);

    // Chronological 3D Filament Curve connecting photos in exact time order
    photoSystem.timelineCurve = new THREE.CatmullRomCurve3(curvePoints);
    const sampleCount = photoSystem.timelineSampleCount;
    const sampled = photoSystem.timelineCurve.getPoints(sampleCount - 1);
    const linePos = new Float32Array(sampleCount * 3);
    const lineCol = new Float32Array(sampleCount * 3);

    for (let i = 0; i < sampleCount; i++) {
      const t = i / (sampleCount - 1);
      linePos[i * 3] = sampled[i].x;
      linePos[i * 3 + 1] = sampled[i].y;
      linePos[i * 3 + 2] = sampled[i].z;

      const c = t < 0.5
        ? cStart.clone().lerp(cMid, t * 2)
        : cMid.clone().lerp(cEnd, (t - 0.5) * 2);
      lineCol[i * 3] = c.r;
      lineCol[i * 3 + 1] = c.g;
      lineCol[i * 3 + 2] = c.b;
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    lineGeo.setAttribute("color", new THREE.BufferAttribute(lineCol, 3));
    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending
    });
    photoSystem.timelineLine = new THREE.Line(lineGeo, lineMat);
    photoSystem.timelineGeo = lineGeo;
    scene.add(photoSystem.timelineLine);

    // Secondary glowing particle ribbon along the timeline filament
    const beadGeo = new THREE.BufferGeometry();
    beadGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(linePos), 3));
    beadGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(lineCol), 3));
    const beadMat = new THREE.PointsMaterial({
      size: 2.8,
      map: textures.star,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    photoSystem.timelineBeads = new THREE.Points(beadGeo, beadMat);
    photoSystem.timelineBeadGeo = beadGeo;
    scene.add(photoSystem.timelineBeads);

    // Traveling Timeline Light Pulses gliding from oldest -> newest
    const pulseCount = photoSystem.pulseCount;
    const pulsePos = new Float32Array(pulseCount * 3);
    for (let i = 0; i < pulseCount; i++) {
      photoSystem.pulseOffsets.push(i / pulseCount);
    }
    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
    const pulseMat = new THREE.PointsMaterial({
      size: 5.5,
      map: textures.spark,
      color: 0xfff0c4,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    photoSystem.pulses = new THREE.Points(pulseGeo, pulseMat);
    scene.add(photoSystem.pulses);
  }

  // ===========================
  // 5. Manual Supernova Explosions (No Auto-Collisions)
  // ===========================
  function buildAutonomousBodies() {
    // Intentionally empty: automatic roaming asteroids & auto-collisions removed per user preference
  }

  function spawnSupernova(origin, colorA, colorB, scale = 1.0) {
    if (state.phase !== "cosmos") return;

    state.collisionCount += 1;
    dom.novaCounter.textContent = `Siêu tân tinh: ${state.collisionCount}`;
    state.cameraShake = Math.max(state.cameraShake, 0.75 * scale);
    audio.playSupernova(scale);

    // 1. Expanding Plasma Particle Sphere
    const count = Math.round(180 * scale);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    const cWhite = new THREE.Color("#ffffff");
    const cA = colorA ? colorA.clone() : new THREE.Color("#7be2ff");
    const cB = colorB ? colorB.clone() : new THREE.Color("#ff8bc8");

    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const speed = (14 + Math.pow(Math.random(), 0.6) * 34) * scale;

      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.cos(phi) * speed;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const mixT = Math.random();
      const c = mixT < 0.25 ? cWhite : cA.clone().lerp(cB, Math.random());
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 3.4 * scale,
      map: textures.spark,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    // 2. Twin Tilted Expanding Shockwave Rings
    const ringGeoA = new THREE.RingGeometry(0.8, 1.35, 48);
    const ringMatA = new THREE.MeshBasicMaterial({
      color: cA,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ringA = new THREE.Mesh(ringGeoA, ringMatA);
    ringA.position.copy(origin);
    ringA.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    scene.add(ringA);

    const ringMatB = ringMatA.clone();
    ringMatB.color = cB;
    const ringB = new THREE.Mesh(ringGeoA.clone(), ringMatB);
    ringB.position.copy(origin);
    ringB.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    scene.add(ringB);

    // 3. White-hot Supernova Core Flash
    const flashMat = new THREE.SpriteMaterial({
      map: textures.star,
      color: 0xffffff,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const flashSprite = new THREE.Sprite(flashMat);
    flashSprite.position.copy(origin);
    flashSprite.scale.set(14 * scale, 14 * scale, 1);
    scene.add(flashSprite);

    collisionSystem.explosions.push({
      points,
      geo,
      mat,
      positions,
      velocities,
      count,
      ringA,
      ringB,
      flashSprite,
      age: 0,
      maxAge: 2.35,
      scale
    });
  }

  function launchInteractiveComet(ndcX, ndcY) {
    if (state.phase !== "cosmos") return;

    // Project cursor ray into 3D space at mid-galaxy depth
    const rayDir = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera).sub(camera.position).normalize();
    const startPos = camera.position.clone().add(rayDir.clone().multiplyScalar(28));

    // Aim toward nearest wandering celestial body or deep space point
    let targetPos = camera.position.clone().add(rayDir.clone().multiplyScalar(115));
    let bestDist = Infinity;
    for (const b of collisionSystem.bodies) {
      const toBody = b.pos.clone().sub(camera.position);
      const proj = toBody.dot(rayDir);
      if (proj > 20) {
        const perp = toBody.sub(rayDir.clone().multiplyScalar(proj)).length();
        if (perp < 28 && perp < bestDist) {
          bestDist = perp;
          targetPos = b.pos.clone();
        }
      }
    }

    const cometMesh = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.spark,
        color: 0xffe4a0,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    cometMesh.position.copy(startPos);
    cometMesh.scale.set(8, 8, 1);
    scene.add(cometMesh);

    collisionSystem.comets.push({
      mesh: cometMesh,
      pos: startPos,
      target: targetPos,
      progress: 0,
      start: startPos.clone()
    });
  }

  function triggerRandomSupernovaPair() {
    if (state.phase !== "cosmos") return;
    // Spawn a dramatic supernova right in front of the current camera view
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    const up = camera.up.clone().normalize();
    const origin = camera.position
      .clone()
      .addScaledVector(forward, 95 + Math.random() * 35)
      .addScaledVector(right, (Math.random() - 0.5) * 48)
      .addScaledVector(up, (Math.random() - 0.5) * 32);

    const colors = [
      [new THREE.Color("#7be2ff"), new THREE.Color("#ff8bc8")],
      [new THREE.Color("#ffd48a"), new THREE.Color("#b794ff")],
      [new THREE.Color("#80ffdb"), new THREE.Color("#ff9d6e")]
    ];
    const pair = colors[Math.floor(Math.random() * colors.length)];
    spawnSupernova(origin, pair[0], pair[1], 1.35);
    showToast("✦ Siêu tân tinh vừa bùng nổ!");
  }

  // ===========================
  // 6. Big Bang Particle Burst
  // ===========================
  function buildBigBangParticles() {
    const n = bigBangSystem.count;
    const positions = new Float32Array(n * 3);
    const velocities = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);

    const palette = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#fff1cc"),
      new THREE.Color("#9be7ff"),
      new THREE.Color("#ffb5e2"),
      new THREE.Color("#ffd085")
    ];

    for (let i = 0; i < n; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const speed = 26 + Math.pow(Math.random(), 0.45) * 185;

      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.cos(phi) * speed;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 4.5,
      map: textures.spark,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const pts = new THREE.Points(geo, mat);
    pts.visible = false;
    scene.add(pts);

    const shockGeo = new THREE.SphereGeometry(1, 36, 36);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const shockSphere = new THREE.Mesh(shockGeo, shockMat);
    shockSphere.visible = false;
    scene.add(shockSphere);

    bigBangSystem.points = pts;
    bigBangSystem.geo = geo;
    bigBangSystem.positions = positions;
    bigBangSystem.velocities = velocities;
    bigBangSystem.shockwaveSphere = shockSphere;
  }

  // ===========================
  // Black Hole Collapse -> Big Bang -> White Sequence
  // ===========================
  function triggerBlackHoleCollapse() {
    if (state.phase !== "cosmos") return;

    stopVoyage();
    closePhotoModal();
    dom.bhBadge.classList.remove("is-visible");
    dom.canvas.classList.remove("is-hovering-bh");

    state.phase = "collapsing";
    state.phaseStartedAt = performance.now();
    dom.body.classList.remove("phase-cosmos", "phase-white");
    dom.body.classList.add("phase-collapsing");

    // Focus camera squarely onto the Black Hole so collapse is epic
    camCtrl.targetLookAt.set(0, 0, 0);
    camCtrl.targetRadius = 62;
    camCtrl.targetPhi = 1.2;

    photoSystem.nodes.forEach((n) => {
      n.collapseRadius = Math.max(1, n.pos.length());
      n.collapseAngle = Math.atan2(n.pos.z, n.pos.x);
    });

    audio.playCollapseRumble();
  }

  function resetCosmosFromWhite() {
    state.phase = "cosmos";
    dom.body.classList.remove("phase-white", "phase-collapsing", "phase-bigbang");
    dom.body.classList.add("phase-cosmos");

    dom.singularityFlash.style.opacity = "0";
    dom.singularityFlash.style.transition = "none";

    // Restore starfield, Milky Way, nebulae, constellations, photo nodes, and black hole
    restoreParticleBuffer(starSystem);
    restoreParticleBuffer(milkyWaySystem);
    restoreParticleBuffer(nebulaSystem);

    constellationSystem.clusters.forEach((cl) => {
      cl.stars.forEach((s) => s.pos.copy(s.basePos));
      syncConstellationClusterBuffers(cl);
      cl.lineMat.opacity = 0.42;
      cl.ptMat.opacity = 0.95;
    });

    photoSystem.nodes.forEach((n) => {
      n.pos.copy(n.basePos);
      n.el.style.display = "";
      n.el.style.opacity = "1";
    });
    syncPhotoTimelineBuffers();

    blackHole.group.visible = true;
    blackHole.horizon.scale.set(1, 1, 1);
    blackHole.disk.scale.set(1, 1, 1);
    blackHole.lensingArch.scale.set(1, 1, 1);
    blackHole.singularityCore.material.opacity = 0;
    blackHole.diskUniforms.uBoost.value = 1.0;
    blackHole.photonUniforms.uIntensity.value = 1.0;

    bigBangSystem.active = false;
    bigBangSystem.points.visible = false;
    bigBangSystem.shockwaveSphere.visible = false;

    camCtrl.targetLookAt.set(0, 0, 0);
    camCtrl.targetRadius = getDefaultCamRadius();
    camCtrl.targetPhi = 1.24;
    showToast("✦ Vũ trụ đã tái sinh");
  }

  // ===========================
  // Buffer Sync Helpers
  // ===========================
  function restoreParticleBuffer(sys) {
    if (!sys.points) return;
    for (let i = 0; i < sys.pos.length; i++) sys.pos[i] = sys.basePos[i];
    sys.points.geometry.attributes.position.needsUpdate = true;
  }

  function collapseParticleBuffer(sys, cosA, sinA, shrink) {
    if (!sys.points) return;
    const pos = sys.pos;
    const base = sys.basePos;
    for (let i = 0; i < sys.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      pos[i * 3] = (bx * cosA - bz * sinA) * shrink;
      pos[i * 3 + 1] = by * shrink;
      pos[i * 3 + 2] = (bx * sinA + bz * cosA) * shrink;
    }
    sys.points.geometry.attributes.position.needsUpdate = true;
  }

  function syncConstellationClusterBuffers(cl) {
    const ptAttr = cl.ptGeo.attributes.position;
    for (let i = 0; i < cl.stars.length; i++) {
      ptAttr.array[i * 3] = cl.stars[i].pos.x;
      ptAttr.array[i * 3 + 1] = cl.stars[i].pos.y;
      ptAttr.array[i * 3 + 2] = cl.stars[i].pos.z;
    }
    ptAttr.needsUpdate = true;

    const lineAttr = cl.lineGeo.attributes.position;
    cl.pairs.forEach(([a, b], idx) => {
      lineAttr.array[idx * 6] = cl.stars[a].pos.x;
      lineAttr.array[idx * 6 + 1] = cl.stars[a].pos.y;
      lineAttr.array[idx * 6 + 2] = cl.stars[a].pos.z;
      lineAttr.array[idx * 6 + 3] = cl.stars[b].pos.x;
      lineAttr.array[idx * 6 + 4] = cl.stars[b].pos.y;
      lineAttr.array[idx * 6 + 5] = cl.stars[b].pos.z;
    });
    lineAttr.needsUpdate = true;
  }

  function syncPhotoTimelineBuffers() {
    if (!photoSystem.nodes.length) return;
    const starAttr = photoSystem.starCoreGeo.attributes.position;
    for (let i = 0; i < photoSystem.nodes.length; i++) {
      const p = photoSystem.nodes[i].pos;
      starAttr.array[i * 3] = p.x;
      starAttr.array[i * 3 + 1] = p.y;
      starAttr.array[i * 3 + 2] = p.z;
    }
    starAttr.needsUpdate = true;

    const sampled = photoSystem.timelineCurve.getPoints(photoSystem.timelineSampleCount - 1);
    const lineAttr = photoSystem.timelineGeo.attributes.position;
    const beadAttr = photoSystem.timelineBeadGeo ? photoSystem.timelineBeadGeo.attributes.position : null;
    for (let i = 0; i < sampled.length; i++) {
      lineAttr.array[i * 3] = sampled[i].x;
      lineAttr.array[i * 3 + 1] = sampled[i].y;
      lineAttr.array[i * 3 + 2] = sampled[i].z;
      if (beadAttr) {
        beadAttr.array[i * 3] = sampled[i].x;
        beadAttr.array[i * 3 + 1] = sampled[i].y;
        beadAttr.array[i * 3 + 2] = sampled[i].z;
      }
    }
    lineAttr.needsUpdate = true;
    if (beadAttr) beadAttr.needsUpdate = true;
  }

  // ===========================
  // Timeline Selection & Camera Fly-To
  // ===========================
  function selectMemory(idx, flyCamera = true, withChime = false) {
    if (!photoSystem.nodes.length) return;
    const clampedIdx = ((idx % photoSystem.nodes.length) + photoSystem.nodes.length) % photoSystem.nodes.length;
    state.activeIndex = clampedIdx;

    photoSystem.nodes.forEach((n, i) => {
      n.el.classList.toggle("is-active", i === clampedIdx);
    });

    const node = photoSystem.nodes[clampedIdx];
    const ratio = photoSystem.nodes.length > 1 ? clampedIdx / (photoSystem.nodes.length - 1) : 0;
    dom.timelineFill.style.width = `${(ratio * 100).toFixed(2)}%`;
    dom.timelineThumb.style.left = `${(ratio * 100).toFixed(2)}%`;
    dom.dockDate.textContent = formatDateVN(node.item.ms);
    dom.dockIndex.textContent = `${clampedIdx + 1} / ${photoSystem.nodes.length}`;

    if (withChime) audio.playSelectChime(clampedIdx);

    if (flyCamera && state.phase === "cosmos") {
      camCtrl.targetLookAt.copy(node.basePos).multiplyScalar(0.86);
      camCtrl.targetTheta = Math.atan2(node.basePos.z, node.basePos.x) + 0.16;
      camCtrl.targetPhi = clamp(1.22 - node.basePos.y * 0.003, 0.72, 1.85);
      camCtrl.targetRadius = clamp(node.basePos.length() * 0.12 + (IS_MOBILE ? 44 : 46), 42, 76);
      camCtrl.userInteractedRecently = performance.now();
    }

    if (state.modalOpen) updateModalContent();
  }

  function setYearFilter(year) {
    state.yearFilter = year;
    dom.yearPills.forEach((p) => p.classList.toggle("is-active", p.dataset.year === year));

    if (year !== "all") {
      const firstIdx = photoSystem.nodes.findIndex((n) => n.yearStr === year);
      if (firstIdx !== -1) selectMemory(firstIdx, true);
    } else {
      camCtrl.targetLookAt.set(0, 0, 0);
      camCtrl.targetRadius = getDefaultCamRadius();
    }
  }

  function setVoyaging(playing) {
    state.isVoyaging = playing;
    dom.iconPlay.classList.toggle("hidden", playing);
    dom.iconPause.classList.toggle("hidden", !playing);
    clearInterval(state.voyageTimer);
    if (playing) {
      state.voyageTimer = setInterval(() => {
        if (state.phase === "cosmos" && !state.modalOpen) {
          selectMemory(state.activeIndex + 1, true);
        }
      }, 3400);
    }
  }

  function stopVoyage() {
    setVoyaging(false);
  }

  // ===========================
  // Photo Lightbox Modal
  // ===========================
  function openPhotoModal(idx) {
    state.activeIndex = ((idx % photoSystem.nodes.length) + photoSystem.nodes.length) % photoSystem.nodes.length;
    state.modalOpen = true;
    updateModalContent();
    dom.photoModal.classList.add("is-open");
    dom.photoModal.setAttribute("aria-hidden", "false");
  }

  function updateModalContent() {
    const node = photoSystem.nodes[state.activeIndex];
    if (!node) return;
    const item = node.item;

    if (item.type === "video") {
      dom.modalImg.classList.add("hidden");
      dom.modalImg.removeAttribute("src");
      dom.modalVideo.classList.remove("hidden");
      dom.modalVideo.poster = item.thumb;
      dom.modalVideo.src = item.video;
      dom.modalVideo.play().catch(() => {});
      audio.duck(true);
    } else {
      dom.modalVideo.pause();
      dom.modalVideo.classList.add("hidden");
      dom.modalVideo.removeAttribute("src");
      dom.modalImg.classList.remove("hidden");
      dom.modalImg.src = item.full;
      audio.duck(false);
    }

    dom.modalDate.textContent = formatDateVN(item.ms, true);
    dom.modalSeq.textContent = item.type === "video"
      ? `Video #${state.activeIndex + 1} / ${photoSystem.nodes.length} · ${formatDuration(item.duration)}`
      : `Mốc #${state.activeIndex + 1} / ${photoSystem.nodes.length}`;
    dom.modalName.textContent = item.file;
  }

  function closePhotoModal() {
    state.modalOpen = false;
    dom.modalVideo.pause();
    dom.modalVideo.removeAttribute("src");
    dom.modalVideo.load();
    audio.duck(false);
    dom.photoModal.classList.remove("is-open");
    dom.photoModal.setAttribute("aria-hidden", "true");
  }

  // ===========================
  // Post-Big-Bang White Stage & Scrolling Text
  // ===========================
  const whiteMotes = {
    ctx: null,
    items: [],
    rafActive: false
  };

  function initWhiteMotes() {
    const canvas = dom.whiteMotesCanvas;
    whiteMotes.ctx = canvas.getContext("2d");
    resizeWhiteMotes();
    whiteMotes.items = Array.from({ length: 65 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.2 + Math.random() * 2.8,
      vy: -(0.18 + Math.random() * 0.45),
      vx: (Math.random() - 0.5) * 0.25,
      alpha: 0.16 + Math.random() * 0.35,
      hue: Math.random() < 0.5 ? "180, 148, 85" : "115, 145, 215"
    }));
  }

  function resizeWhiteMotes() {
    const canvas = dom.whiteMotesCanvas;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function renderWhiteTextContent() {
    const cfg = state.textConfig;
    dom.whiteEyebrow.textContent = cfg.eyebrow || "";
    dom.whiteTitle.textContent = cfg.title || "";
    dom.whiteSubtitle.textContent = cfg.subtitle || "";
    dom.whiteClosing.textContent = cfg.closingSignature || "";

    dom.whiteLines.innerHTML = "";
    (cfg.lines || []).forEach((line) => {
      const p = document.createElement("p");
      if (!line || !line.trim()) {
        p.className = "white-line is-spacer";
      } else if (line.trim().startsWith("[") && line.trim().endsWith("]")) {
        p.className = "white-line is-placeholder-note";
        p.textContent = line;
      } else {
        p.className = "white-line";
        p.textContent = line;
      }
      dom.whiteLines.appendChild(p);
    });

    restartWhiteScroll();
  }

  function restartWhiteScroll() {
    state.whiteScroll.viewportHeight = dom.scrollViewport.clientHeight || window.innerHeight * 0.82;
    state.whiteScroll.totalHeight = dom.scrollTrack.scrollHeight || 900;
    state.whiteScroll.offsetY = state.whiteScroll.viewportHeight * 0.72;
    state.whiteScroll.playing = true;
    dom.btnTextPlay.textContent = "Tạm dừng chữ";
    applyWhiteScrollTransform();
  }

  function applyWhiteScrollTransform() {
    dom.scrollTrack.style.transform = `translate3d(0, ${state.whiteScroll.offsetY.toFixed(1)}px, 0)`;
  }

  function enterWhitePhase() {
    state.phase = "white";
    dom.body.classList.remove("phase-collapsing", "phase-bigbang");
    dom.body.classList.add("phase-white");

    renderWhiteTextContent();

    // Smoothly fade the blinding Big Bang white flash onto the serene white canvas
    dom.singularityFlash.style.transition = "opacity 1.35s ease";
    requestAnimationFrame(() => {
      dom.singularityFlash.style.opacity = "0";
    });
  }

  // ===========================
  // Camera & Animation Loop
  // ===========================
  function updateCameraFromOrbit(smoothing = 0.085) {
    camCtrl.theta = lerp(camCtrl.theta, camCtrl.targetTheta, smoothing);
    camCtrl.phi = lerp(camCtrl.phi, camCtrl.targetPhi, smoothing);
    camCtrl.radius = lerp(camCtrl.radius, camCtrl.targetRadius, smoothing);
    camCtrl.lookAt.lerp(camCtrl.targetLookAt, smoothing);

    const sinPhi = Math.sin(camCtrl.phi);
    const x = camCtrl.lookAt.x + camCtrl.radius * sinPhi * Math.cos(camCtrl.theta);
    const y = camCtrl.lookAt.y + camCtrl.radius * Math.cos(camCtrl.phi);
    const z = camCtrl.lookAt.z + camCtrl.radius * sinPhi * Math.sin(camCtrl.theta);

    camera.position.set(x, y, z);

    if (state.cameraShake > 0.005) {
      camera.position.x += (Math.random() - 0.5) * state.cameraShake * 2.4;
      camera.position.y += (Math.random() - 0.5) * state.cameraShake * 2.4;
      state.cameraShake *= 0.88;
    } else {
      state.cameraShake = 0;
    }

    camera.lookAt(camCtrl.lookAt);
  }

  function updatePhotoNodesProjection(collapseRatio = 0) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const bhScreen = tmpVec2.set(0, 0, 0).project(camera);
    const bhPx = (bhScreen.x * 0.5 + 0.5) * w;
    const bhPy = (-bhScreen.y * 0.5 + 0.5) * h;
    const bhDist = camera.position.length();
    const focalPx = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const horizonPx = (7.2 / Math.max(bhDist, 1)) * focalPx;

    // During Black Hole collapse, show all spiraling cards shrinking into the singularity
    if (collapseRatio > 0) {
      for (let i = 0; i < photoSystem.nodes.length; i++) {
        const n = photoSystem.nodes[i];
        tmpVec.copy(n.pos);
        const dist = camera.position.distanceTo(tmpVec);
        tmpVec.project(camera);
        if (tmpVec.z > 1 || tmpVec.z < -1 || Math.abs(tmpVec.x) > 1.32 || Math.abs(tmpVec.y) > 1.32) {
          n.el.style.display = "none";
          continue;
        }
        const sx = (tmpVec.x * 0.5 + 0.5) * w;
        const sy = (-tmpVec.y * 0.5 + 0.5) * h;
        const dx = bhPx - sx;
        const dy = bhPy - sy;
        const rotDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        const scale = clamp((IS_MOBILE ? 74 : 90) / Math.max(dist, 18), 0.25, 1.25) * Math.max(0.02, 1 - collapseRatio * 0.92);
        const stretchX = 1 + collapseRatio * 1.4;
        const stretchY = Math.max(0.22, 1 - collapseRatio * 0.65);
        const opacity = Math.max(0, 1 - Math.pow(collapseRatio, 1.8));

        n.el.style.display = opacity < 0.02 ? "none" : "flex";
        n.el.style.opacity = opacity.toFixed(3);
        n.el.style.zIndex = String(Math.max(1, Math.round(10000 - dist * 12)));
        n.dateEl.style.display = "none";
        n.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rotDeg.toFixed(1)}deg) scale(${(scale * stretchX).toFixed(3)}, ${(scale * stretchY).toFixed(3)})`;
      }
      return;
    }

    // Normal Cosmos: collect visible nodes and apply screen-space de-overlapping so mobile & desktop stay airy
    const candidates = [];
    for (let i = 0; i < photoSystem.nodes.length; i++) {
      const n = photoSystem.nodes[i];
      n.el.style.display = "none";

      tmpVec.copy(n.pos);
      const dist = camera.position.distanceTo(tmpVec);
      tmpVec.project(camera);

      if (tmpVec.z > 1 || tmpVec.z < -1 || Math.abs(tmpVec.x) > 1.06 || Math.abs(tmpVec.y) > 1.04) {
        continue;
      }

      const sx = (tmpVec.x * 0.5 + 0.5) * w;
      const sy = (-tmpVec.y * 0.5 + 0.5) * h;

      // Avoid covering the Black Hole core / accretion disk center
      const pixelDistToBH = Math.hypot(sx - bhPx, sy - bhPy);
      if (bhScreen.z < 1 && dist > bhDist * 0.72 && pixelDistToBH < horizonPx * 2.05) {
        continue;
      }

      const isActive = i === state.activeIndex;
      const yearMatches = state.yearFilter === "all" || n.yearStr === state.yearFilter;
      if (!yearMatches && !isActive) continue;

      const scale = clamp((IS_MOBILE ? 108 : 118) / Math.max(dist, 26), 0.54, 1.38);
      const halfW = (n.cardW * scale) * 0.5;
      const halfH = ((n.cardH + 14) * scale) * 0.5;

      candidates.push({
        n,
        i,
        isActive,
        dist,
        sx,
        sy,
        scale,
        halfW,
        halfH
      });
    }

    candidates.sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      return a.dist - b.dist;
    });

    const maxCards = IS_MOBILE ? 70 : 95;
    const placed = [];

    for (let k = 0; k < candidates.length && placed.length < maxCards; k++) {
      const c = candidates[k];

      // Keep top HUD and bottom timeline bar zones clear on mobile
      if (IS_MOBILE && (c.sy < 92 || c.sy > h - 108)) {
        if (!c.isActive) continue;
      }

      // Tier 1 (nearest 16 foreground cards): clear non-overlapping breathing room
      // Tier 2 (remaining up to 70 cards): compact depth clustering so all remain visible
      const isTier1 = placed.length < (IS_MOBILE ? 14 : 22);
      const factor = isTier1 ? (IS_MOBILE ? 0.62 : 0.72) : (IS_MOBILE ? 0.36 : 0.48);
      const pad = isTier1 ? (IS_MOBILE ? 8 : 12) : 0;

      let overlaps = false;
      if (!c.isActive) {
        for (let p = 0; p < placed.length; p++) {
          const other = placed[p];
          if (
            Math.abs(c.sx - other.sx) < (c.halfW + other.halfW) * factor + pad &&
            Math.abs(c.sy - other.sy) < (c.halfH + other.halfH) * factor + pad
          ) {
            overlaps = true;
            break;
          }
        }
      }
      if (overlaps) continue;

      placed.push(c);
      const fadeStart = IS_MOBILE ? 165 : 235;
      const opacity = c.isActive ? 1 : distOpacity(c.dist, fadeStart);
      c.n.el.classList.remove("is-dimmed");
      c.n.el.style.display = "flex";
      c.n.el.style.opacity = opacity.toFixed(3);
      c.n.el.style.zIndex = String(c.isActive ? 9999 : Math.max(1, Math.round(9000 - c.dist * 10)));
      c.n.dateEl.style.display = (c.dist < (IS_MOBILE ? 128 : 175) || c.isActive) ? "block" : "none";
      c.n.el.style.transform = `translate3d(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${c.scale.toFixed(3)})`;
    }
  }

  function distOpacity(dist, fadeStart) {
    return dist > fadeStart ? clamp(1 - (dist - fadeStart) / 110, 0.35, 0.85) : 1;
  }

  let lastFrameAt = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
    lastFrameAt = now;
    const tSec = now * 0.001;

    if (state.phase === "white") {
      // Animate white motes & scrolling text
      const mCtx = whiteMotes.ctx;
      if (mCtx) {
        const cw = dom.whiteMotesCanvas.width;
        const ch = dom.whiteMotesCanvas.height;
        mCtx.clearRect(0, 0, cw, ch);
        for (const m of whiteMotes.items) {
          m.x += m.vx;
          m.y += m.vy;
          if (m.y < -10) {
            m.y = ch + 10;
            m.x = Math.random() * cw;
          }
          mCtx.beginPath();
          mCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          mCtx.fillStyle = `rgba(${m.hue}, ${m.alpha})`;
          mCtx.fill();
        }
      }

      if (state.whiteScroll.playing) {
        const speed = state.textConfig.scrollSpeedPxPerSec * state.whiteScroll.speedMult;
        state.whiteScroll.offsetY -= speed * dt;
        const endY = -state.whiteScroll.totalHeight + state.whiteScroll.viewportHeight * 0.45;
        if (state.whiteScroll.offsetY < endY) {
          if (state.textConfig.loop) {
            state.whiteScroll.offsetY = state.whiteScroll.viewportHeight * 0.85;
          } else {
            state.whiteScroll.offsetY = endY;
            state.whiteScroll.playing = false;
            dom.btnTextPlay.textContent = "Tiếp tục chữ";
          }
        }
        applyWhiteScrollTransform();
      }
      return;
    }

    // Orbit gently when user isn't dragging in cosmos mode
    if (
      state.phase === "cosmos" &&
      !state.pointer.isDragging &&
      !state.modalOpen &&
      now - camCtrl.userInteractedRecently > 4500
    ) {
      camCtrl.targetTheta += camCtrl.autoDriftSpeed * dt;
    }
    updateCameraFromOrbit(state.phase === "collapsing" ? 0.055 : 0.085);

    // Animate Starfield twinkling, Black Hole accretion disk & infall dust
    starSystem.uniforms.uTime.value = tSec;
    blackHole.diskUniforms.uTime.value = tSec;
    blackHole.photonUniforms.uTime.value = tSec;
    blackHole.lensingArch.lookAt(camera.position);
    if (milkyWaySystem.points) milkyWaySystem.points.rotation.y += dt * 0.008;

    const dustAttr = blackHole.infallDust.geometry.attributes.position;
    for (let i = 0; i < blackHole.infallRadii.length; i++) {
      blackHole.infallAngles[i] += blackHole.infallSpeeds[i] * dt * (state.phase === "collapsing" ? 4.2 : 1.0);
      const r = blackHole.infallRadii[i] * (state.phase === "collapsing" ? 0.35 : 1.0);
      dustAttr.array[i * 3] = Math.cos(blackHole.infallAngles[i]) * r;
      dustAttr.array[i * 3 + 2] = Math.sin(blackHole.infallAngles[i]) * r;
    }
    dustAttr.needsUpdate = true;

    if (state.phase === "cosmos") {
      // Gentle cosmic float on photo nodes & timeline pulses
      for (let i = 0; i < photoSystem.nodes.length; i++) {
        const n = photoSystem.nodes[i];
        n.pos.x = n.basePos.x;
        n.pos.y = n.basePos.y + Math.sin(tSec * 0.9 + i * 0.5) * 1.15;
        n.pos.z = n.basePos.z;
      }

      if (photoSystem.pulses && photoSystem.timelineCurve) {
        const pAttr = photoSystem.pulses.geometry.attributes.position;
        for (let i = 0; i < photoSystem.pulseCount; i++) {
          const u = (photoSystem.pulseOffsets[i] + tSec * 0.045) % 1;
          const pt = photoSystem.timelineCurve.getPointAt(u);
          pAttr.array[i * 3] = pt.x;
          pAttr.array[i * 3 + 1] = pt.y;
          pAttr.array[i * 3 + 2] = pt.z;
        }
        pAttr.needsUpdate = true;
      }

      // Update ambient distant shooting stars
      updateShootingStars(dt);

      // Black Hole Hover Detection
      updateBlackHoleHover();

      updatePhotoNodesProjection(0);
    } else if (state.phase === "collapsing") {
      const elapsed = (now - state.phaseStartedAt) / 1000;
      const duration = 3.7;
      const k = clamp(elapsed / duration, 0, 1);
      const easeIn = Math.pow(k, 2.2);

      blackHole.diskUniforms.uBoost.value = 1.0 + k * 2.8;
      blackHole.photonUniforms.uIntensity.value = 1.0 + k * 2.5;
      state.cameraShake = 0.25 + k * 0.85;

      // Suck background stars, Milky Way & nebulae inward in spiral vortex
      const swirlAngle = k * 5.2;
      const cosA = Math.cos(swirlAngle);
      const sinA = Math.sin(swirlAngle);
      const shrink = Math.max(0, 1 - easeIn);
      collapseParticleBuffer(starSystem, cosA, sinA, shrink);
      collapseParticleBuffer(milkyWaySystem, cosA, sinA, shrink);
      collapseParticleBuffer(nebulaSystem, cosA, sinA, shrink);

      // Suck constellations inward
      constellationSystem.clusters.forEach((cl) => {
        cl.stars.forEach((s) => {
          s.pos.set(
            (s.basePos.x * cosA - s.basePos.z * sinA) * shrink,
            s.basePos.y * shrink,
            (s.basePos.x * sinA + s.basePos.z * cosA) * shrink
          );
        });
        syncConstellationClusterBuffers(cl);
        cl.lineMat.opacity = 0.42 * (1 - k);
      });

      // Suck all 125 Drive photo nodes + timeline filament into the Black Hole
      for (let i = 0; i < photoSystem.nodes.length; i++) {
        const n = photoSystem.nodes[i];
        const r = n.collapseRadius * shrink;
        const ang = n.collapseAngle + easeIn * (6.2 + (120 / (n.collapseRadius + 10)));
        n.pos.set(
          Math.cos(ang) * r,
          n.basePos.y * shrink,
          Math.sin(ang) * r
        );
      }
      syncPhotoTimelineBuffers();

      // Pull wandering bodies inward
      collisionSystem.bodies.forEach((b) => {
        b.pos.multiplyScalar(Math.max(0.02, 1 - dt * (1.2 + k * 3.5)));
        b.mesh.position.copy(b.pos);
        b.mesh.scale.setScalar(Math.max(0.05, shrink));
      });

      updatePhotoNodesProjection(easeIn);

      if (elapsed >= duration) {
        state.phase = "singularity";
        state.phaseStartedAt = now;
        blackHole.horizon.scale.setScalar(0.15);
        blackHole.disk.scale.setScalar(0.15);
        blackHole.lensingArch.scale.setScalar(0.15);
        blackHole.singularityCore.material.opacity = 1;
        photoSystem.nodes.forEach((n) => {
          n.el.style.display = "none";
        });
      }
    } else if (state.phase === "singularity") {
      const elapsed = (now - state.phaseStartedAt) / 1000;
      const pulse = 0.8 + Math.sin(elapsed * 44) * 0.45;
      blackHole.singularityCore.scale.setScalar(pulse);
      if (elapsed >= 0.45) {
        // Trigger Big Bang Explosion!
        state.phase = "bigbang";
        state.phaseStartedAt = now;
        dom.body.classList.add("phase-bigbang");
        blackHole.group.visible = false;

        bigBangSystem.active = true;
        bigBangSystem.points.visible = true;
        bigBangSystem.points.material.opacity = 1;
        bigBangSystem.positions.fill(0);
        bigBangSystem.geo.attributes.position.needsUpdate = true;

        bigBangSystem.shockwaveSphere.visible = true;
        bigBangSystem.shockwaveSphere.scale.setScalar(1);
        bigBangSystem.shockwaveSphere.material.opacity = 0.95;

        audio.playBigBang();
        state.cameraShake = 2.6;
      }
    } else if (state.phase === "bigbang") {
      const elapsed = (now - state.phaseStartedAt) / 1000;
      const posArr = bigBangSystem.positions;
      const velArr = bigBangSystem.velocities;
      for (let i = 0; i < bigBangSystem.count; i++) {
        posArr[i * 3] += velArr[i * 3] * dt;
        posArr[i * 3 + 1] += velArr[i * 3 + 1] * dt;
        posArr[i * 3 + 2] += velArr[i * 3 + 2] * dt;
      }
      bigBangSystem.geo.attributes.position.needsUpdate = true;

      const shockScale = 1 + Math.pow(elapsed * 4.8, 2.1) * 28;
      bigBangSystem.shockwaveSphere.scale.setScalar(shockScale);

      // Flood viewport cleanly to luminous pure white after particle blast is clearly visible!
      const flashAlpha = clamp((elapsed - 0.55) / 1.05, 0, 1);
      dom.singularityFlash.style.opacity = flashAlpha.toFixed(3);

      if (elapsed >= 1.75) {
        enterWhitePhase();
      }
    }

    updateExplosionsAndComets(dt);
    renderer.render(scene, camera);
  }

  function updateShootingStars(dt) {
    for (const s of shootingStarSystem.items) {
      if (s.life < 0) {
        s.life += dt;
        if (s.life >= 0) {
          const r = 340 + Math.random() * 180;
          const a = Math.random() * Math.PI * 2;
          const y = (Math.random() - 0.5) * 260;
          s.pos.set(Math.cos(a) * r, y, Math.sin(a) * r);
          s.dir.set((Math.random() - 0.5), (Math.random() - 0.5) * 0.4, (Math.random() - 0.5)).normalize();
          s.speed = 240 + Math.random() * 140;
          s.maxLife = 0.75 + Math.random() * 0.55;
        }
        continue;
      }
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.mat.opacity = 0;
        s.life = -(2.5 + Math.random() * 6.5);
        continue;
      }
      s.pos.addScaledVector(s.dir, s.speed * dt);
      const tailLen = 28;
      s.arr[0] = s.pos.x;
      s.arr[1] = s.pos.y;
      s.arr[2] = s.pos.z;
      s.arr[3] = s.pos.x - s.dir.x * tailLen;
      s.arr[4] = s.pos.y - s.dir.y * tailLen;
      s.arr[5] = s.pos.z - s.dir.z * tailLen;
      s.line.geometry.attributes.position.needsUpdate = true;
      const p = s.life / s.maxLife;
      s.mat.opacity = Math.sin(p * Math.PI) * 0.85;
    }
  }

  function updateExplosionsAndComets(dt) {
    // Update player-launched comets
    for (let i = collisionSystem.comets.length - 1; i >= 0; i--) {
      const c = collisionSystem.comets[i];
      c.progress += dt * 2.1;
      if (c.progress >= 1) {
        spawnSupernova(c.target, new THREE.Color("#ffd48a"), new THREE.Color("#ff7bc9"), 1.25);
        scene.remove(c.mesh);
        c.mesh.material.dispose();
        collisionSystem.comets.splice(i, 1);
      } else {
        c.pos.lerpVectors(c.start, c.target, c.progress);
        c.mesh.position.copy(c.pos);
      }
    }

    // Update active supernova bursts
    for (let i = collisionSystem.explosions.length - 1; i >= 0; i--) {
      const ex = collisionSystem.explosions[i];
      ex.age += dt;
      const ratio = ex.age / ex.maxAge;
      if (ratio >= 1) {
        scene.remove(ex.points);
        scene.remove(ex.ringA);
        scene.remove(ex.ringB);
        scene.remove(ex.flashSprite);
        ex.geo.dispose();
        ex.mat.dispose();
        ex.ringA.geometry.dispose();
        ex.ringA.material.dispose();
        ex.ringB.geometry.dispose();
        ex.ringB.material.dispose();
        ex.flashSprite.material.dispose();
        collisionSystem.explosions.splice(i, 1);
        continue;
      }

      const drag = 1 - dt * 1.1;
      for (let p = 0; p < ex.count; p++) {
        ex.velocities[p * 3] *= drag;
        ex.velocities[p * 3 + 1] *= drag;
        ex.velocities[p * 3 + 2] *= drag;
        ex.positions[p * 3] += ex.velocities[p * 3] * dt;
        ex.positions[p * 3 + 1] += ex.velocities[p * 3 + 1] * dt;
        ex.positions[p * 3 + 2] += ex.velocities[p * 3 + 2] * dt;
      }
      ex.geo.attributes.position.needsUpdate = true;
      ex.mat.opacity = Math.max(0, 1 - Math.pow(ratio, 1.4));

      const ringScale = (1 + ratio * 24) * ex.scale;
      ex.ringA.scale.setScalar(ringScale);
      ex.ringB.scale.setScalar(ringScale * 0.85);
      ex.ringA.material.opacity = Math.max(0, 0.88 * (1 - ratio));
      ex.ringB.material.opacity = Math.max(0, 0.72 * (1 - ratio));

      ex.flashSprite.material.opacity = Math.max(0, 1 - ratio * 4.5);
      ex.flashSprite.scale.setScalar((14 + ratio * 28) * ex.scale);
    }
  }

  function updateBlackHoleHover() {
    if (state.pointer.type === "touch") {
      dom.bhBadge.classList.remove("is-visible");
      return;
    }
    raycaster.setFromCamera({ x: state.pointer.ndcX, y: state.pointer.ndcY }, camera);
    const hits = raycaster.intersectObject(blackHole.hitSphere, false);
    const hit = hits.length > 0;
    state.hoveringBlackHole = hit;

    dom.canvas.classList.toggle("is-hovering-bh", hit);
    dom.bhBadge.classList.toggle("is-visible", hit);
    if (hit) {
      dom.bhBadge.style.transform = `translate3d(${state.pointer.x + 16}px, ${state.pointer.y - 24}px, 0)`;
      blackHole.diskUniforms.uBoost.value = lerp(blackHole.diskUniforms.uBoost.value, 1.55, 0.12);
    } else {
      blackHole.diskUniforms.uBoost.value = lerp(blackHole.diskUniforms.uBoost.value, 1.0, 0.08);
    }
  }

  // ===========================
  // Events & Controls
  // ===========================
  function bindEvents() {
    window.addEventListener("resize", () => {
      if (camera && renderer) {
        camera.fov = window.innerWidth < window.innerHeight ? 62 : 56;
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      }
      resizeWhiteMotes();
    });

    // Pointer Orbit + Multi-Touch Pinch-to-Zoom + Click Interactions
    const getPinchDist = () => {
      const pts = Array.from(state.pointer.activePointers.values());
      if (pts.length < 2) return null;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const startDrag = (e) => {
      if (state.phase !== "cosmos" || state.modalOpen) return;
      if (e.target !== dom.canvas && !dom.photoLayer.contains(e.target)) return;

      state.pointer.type = e.pointerType || "mouse";
      state.pointer.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (state.pointer.activePointers.size === 2) {
        state.pointer.lastPinchDist = getPinchDist();
        state.pointer.dragDist = 999; // prevent accidental click during pinch
        return;
      }

      state.pointer.isDragging = true;
      state.pointer.downX = e.clientX;
      state.pointer.downY = e.clientY;
      state.pointer.lastX = e.clientX;
      state.pointer.lastY = e.clientY;
      state.pointer.dragDist = 0;
    };
    dom.canvas.addEventListener("pointerdown", startDrag);
    dom.photoLayer.addEventListener("pointerdown", startDrag);

    window.addEventListener("pointermove", (e) => {
      state.pointer.type = e.pointerType || state.pointer.type;
      state.pointer.x = e.clientX;
      state.pointer.y = e.clientY;
      state.pointer.ndcX = (e.clientX / window.innerWidth) * 2 - 1;
      state.pointer.ndcY = -(e.clientY / window.innerHeight) * 2 + 1;

      if (state.pointer.activePointers.has(e.pointerId)) {
        state.pointer.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (state.pointer.activePointers.size === 2 && state.phase === "cosmos") {
        const curDist = getPinchDist();
        if (curDist !== null && state.pointer.lastPinchDist !== null) {
          const delta = state.pointer.lastPinchDist - curDist;
          camCtrl.targetRadius = clamp(camCtrl.targetRadius + delta * 0.55, 28, 380);
          camCtrl.userInteractedRecently = performance.now();
        }
        state.pointer.lastPinchDist = curDist;
        return;
      }

      if (state.pointer.isDragging && state.phase === "cosmos") {
        const dx = e.clientX - state.pointer.lastX;
        const dy = e.clientY - state.pointer.lastY;
        state.pointer.dragDist += Math.hypot(dx, dy);
        state.pointer.lastX = e.clientX;
        state.pointer.lastY = e.clientY;

        camCtrl.targetTheta += dx * 0.0054;
        camCtrl.targetPhi = clamp(camCtrl.targetPhi - dy * 0.0046, 0.28, Math.PI - 0.28);
        camCtrl.userInteractedRecently = performance.now();
      }
    });

    const endPointer = (e) => {
      state.pointer.activePointers.delete(e.pointerId);
      if (state.pointer.activePointers.size < 2) {
        state.pointer.lastPinchDist = null;
      }
      if (state.pointer.activePointers.size === 0) {
        state.pointer.isDragging = false;
      } else if (state.pointer.activePointers.size === 1) {
        const remaining = Array.from(state.pointer.activePointers.values())[0];
        state.pointer.lastX = remaining.x;
        state.pointer.lastY = remaining.y;
      }
    };
    window.addEventListener("pointerup", endPointer);
    window.addEventListener("pointercancel", endPointer);

    dom.canvas.addEventListener("click", (e) => {
      if (state.phase !== "cosmos" || state.pointer.dragDist > 7) return;

      const ndc = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1
      };
      raycaster.setFromCamera(ndc, camera);

      // 1. Check Black Hole click first!
      const bhHit = raycaster.intersectObject(blackHole.hitSphere, false);
      if (bhHit.length > 0) {
        triggerBlackHoleCollapse();
        return;
      }

      // 2. Check Interactive 3D Constellation click (gentle glow toast without auto-explosion)
      const constHits = raycaster.intersectObjects(constellationSystem.hitMeshes, false);
      if (constHits.length > 0) {
        const hitObj = constHits[0].object;
        const cl = hitObj.userData;
        cl.lineMat.opacity = 0.9;
        setTimeout(() => { cl.lineMat.opacity = 0.42; }, 900);
        showToast(`✦ ${cl.name}`);
        return;
      }

      // 3. Touch double-tap open space to launch a collision comet
      if (state.pointer.type === "touch") {
        const nowTap = performance.now();
        if (nowTap - state.pointer.lastTapAt < 340) {
          state.pointer.lastTapAt = 0;
          launchInteractiveComet(ndc.x, ndc.y);
        } else {
          state.pointer.lastTapAt = nowTap;
        }
      }
    });

    // Double-click open space to shoot a star/comet collision!
    dom.canvas.addEventListener("dblclick", (e) => {
      if (state.phase !== "cosmos") return;
      const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
      const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
      launchInteractiveComet(ndcX, ndcY);
    });

    dom.canvas.addEventListener(
      "wheel",
      (e) => {
        if (state.phase !== "cosmos") return;
        e.preventDefault();
        camCtrl.targetRadius = clamp(camCtrl.targetRadius + e.deltaY * 0.11, 28, 380);
        camCtrl.userInteractedRecently = performance.now();
      },
      { passive: false }
    );

    // HUD Buttons
    dom.yearPills.forEach((pill) => {
      pill.addEventListener("click", () => setYearFilter(pill.dataset.year));
    });

    dom.btnSupernova.addEventListener("click", triggerRandomSupernovaPair);

    dom.btnFocusBh.addEventListener("click", () => {
      if (state.phase !== "cosmos") return;
      stopVoyage();
      camCtrl.targetLookAt.set(0, 0, 0);
      camCtrl.targetRadius = 44;
      camCtrl.targetPhi = 1.2;
      camCtrl.userInteractedRecently = performance.now();
      showToast("Đã hướng về tâm Hố Đen — nhấp thẳng vào Hố Đen để kích hoạt Big Bang!");
    });

    dom.btnResetView.addEventListener("click", () => {
      if (state.phase !== "cosmos") return;
      stopVoyage();
      camCtrl.targetLookAt.set(0, 0, 0);
      camCtrl.targetRadius = getDefaultCamRadius();
      camCtrl.targetPhi = 1.24;
    });

    dom.btnAudio.addEventListener("click", () => {
      const on = audio.toggle();
      dom.btnAudio.classList.toggle("is-active", on);
      dom.iconAudioOff.classList.toggle("hidden", on);
      dom.iconAudioOn.classList.toggle("hidden", !on);
    });

    dom.btnFullscreen.addEventListener("click", () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    // Timeline Scrubber Controls
    dom.btnPrev.addEventListener("click", () => selectMemory(state.activeIndex - 1, true, true));
    dom.btnNext.addEventListener("click", () => selectMemory(state.activeIndex + 1, true, true));
    dom.btnVoyage.addEventListener("click", () => setVoyaging(!state.isVoyaging));

    let scrubbing = false;
    const scrubToClientX = (clientX) => {
      if (!photoSystem.nodes.length) return;
      const rect = dom.scrubber.getBoundingClientRect();
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      const targetIdx = Math.round(ratio * (photoSystem.nodes.length - 1));
      selectMemory(targetIdx, true);
    };
    dom.scrubber.addEventListener("pointerdown", (e) => {
      scrubbing = true;
      dom.scrubber.setPointerCapture?.(e.pointerId);
      scrubToClientX(e.clientX);
    });
    dom.scrubber.addEventListener("pointermove", (e) => {
      if (scrubbing) scrubToClientX(e.clientX);
    });
    dom.scrubber.addEventListener("pointerup", () => { scrubbing = false; });
    dom.scrubber.addEventListener("pointercancel", () => { scrubbing = false; });

    // Modal Controls + Mobile Swipe + Video Audio Ducking
    dom.modalClose.addEventListener("click", closePhotoModal);
    dom.modalBackdrop.addEventListener("click", closePhotoModal);
    dom.modalPrev.addEventListener("click", () => selectMemory(state.activeIndex - 1, true, true));
    dom.modalNext.addEventListener("click", () => selectMemory(state.activeIndex + 1, true, true));

    dom.modalVideo.addEventListener("play", () => audio.duck(true));
    dom.modalVideo.addEventListener("pause", () => audio.duck(false));
    dom.modalVideo.addEventListener("ended", () => audio.duck(false));

    let modalSwipeX = null;
    dom.photoModal.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) modalSwipeX = e.touches[0].clientX;
    }, { passive: true });
    dom.photoModal.addEventListener("touchend", (e) => {
      if (modalSwipeX === null || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - modalSwipeX;
      modalSwipeX = null;
      if (Math.abs(dx) > 42) {
        selectMemory(state.activeIndex + (dx < 0 ? 1 : -1), true, true);
      }
    }, { passive: true });

    // White Phase Controls
    dom.btnTextPlay.addEventListener("click", () => {
      state.whiteScroll.playing = !state.whiteScroll.playing;
      dom.btnTextPlay.textContent = state.whiteScroll.playing ? "Tạm dừng chữ" : "Tiếp tục chữ";
    });

    const speeds = [0.7, 1, 1.5, 2.2];
    dom.btnTextSpeed.addEventListener("click", () => {
      const idx = speeds.indexOf(state.whiteScroll.speedMult);
      const next = speeds[(idx + 1) % speeds.length];
      state.whiteScroll.speedMult = next;
      dom.btnTextSpeed.textContent = `Tốc độ: ${next}x`;
    });

    dom.btnTextRestart.addEventListener("click", restartWhiteScroll);
    dom.btnReturnCosmos.addEventListener("click", resetCosmosFromWhite);

    dom.btnTextEdit.addEventListener("click", () => {
      dom.editorTitleInput.value = state.textConfig.title || "";
      dom.editorBodyInput.value = (state.textConfig.lines || []).join("\n");
      dom.editorModal.classList.remove("hidden");
    });

    dom.btnEditorClose.addEventListener("click", () => {
      dom.editorModal.classList.add("hidden");
    });

    dom.btnEditorApply.addEventListener("click", () => {
      state.textConfig.title = dom.editorTitleInput.value.trim() || "Lời Nhắn Vũ Trụ";
      state.textConfig.lines = dom.editorBodyInput.value.split(/\r?\n/);
      dom.editorModal.classList.add("hidden");
      renderWhiteTextContent();
      showToast("Đã cập nhật bảng text & chạy lại");
    });

    // Keyboard Shortcuts
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (state.phase === "cosmos") {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          selectMemory(state.activeIndex + 1, true, true);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          selectMemory(state.activeIndex - 1, true, true);
        } else if (e.key === " ") {
          e.preventDefault();
          setVoyaging(!state.isVoyaging);
        } else if (e.key === "n" || e.key === "N") {
          triggerRandomSupernovaPair();
        } else if (e.key === "b" || e.key === "B") {
          dom.btnFocusBh.click();
        } else if (e.key === "r" || e.key === "R") {
          dom.btnResetView.click();
        } else if (e.key === "m" || e.key === "M") {
          dom.btnAudio.click();
        } else if (e.key === "f" || e.key === "F") {
          dom.btnFullscreen.click();
        } else if (e.key === "Escape" && state.modalOpen) {
          closePhotoModal();
        }
      }
    });
  }

  // ===========================
  // Bootstrap
  // ===========================
  function init() {
    if (typeof window.THREE === "undefined") {
      showToast("Không tải được Three.js", 5000);
      return;
    }

    initThree();
    initWhiteMotes();
    bindEvents();
    selectMemory(0, false);
    requestAnimationFrame(animate);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
