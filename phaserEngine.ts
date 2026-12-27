import Phaser from 'phaser';
import { ASSETS, CHARACTERS } from './characters';
import {
  MONSTER_BG_PATH,
  MONSTER_IMAGE_PATH,
  type GamePhase,
  type MonsterGazeState,
  type MorphStage,
  type VisitorEncounter,
} from './types';

export interface EngineSnapshot {
  phase: GamePhase;
  encounter: VisitorEncounter | null;
  peekCount: number;
  morphStage: MorphStage;
  creepStep: number;
  isTalking: boolean;
  isTenseReaction: boolean;
  isScareActive: boolean;
  monsterState?: MonsterGazeState;
  isHoldingBreath?: boolean;
}

interface DustMote {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
  radiusLimit: number;
}

/** 異変専用の画像（全キャラクター分。ファイル名は {id}_{種類}） */
const ANOMALY_IMAGE_KINDS = [
  'no_shadow.jpg',
  'floating_bg.jpg',
  'person.png',
  'bg.jpg',
  'behind.jpg',
  'person_shadow.png',
  'hollow.jpg',
];

/** 事前切り抜き済みの異変画像を持つ初期9キャラクター */
const LAYERED_CHARACTER_IDS = new Set([
  'sato',
  'takahashi',
  'nakamura',
  'tanaka',
  'yamamoto',
  'suzuki',
  'watanabe',
  'kobayashi',
  'ito',
]);

/** 浮遊の高さ（元画像の一辺に対する割合） */
const FLOAT_LIFT = 0.016;

/** 接近の段階ごとの大きさと、足元が下がる量（元画像のピクセル） */
const CREEP_SCALES = [1, 1.12, 1.26, 1.42];
const CREEP_DROP = 14;
/** 写真の中の人物の位置（元画像 1024px 上）: 足元の中心と頭のてっぺん */
const PERSON_POS: Record<string, { x: number; feet: number; top: number }> = {
  sato: { x: 507, feet: 808, top: 325 },
  takahashi: { x: 518, feet: 778, top: 329 },
  nakamura: { x: 513, feet: 742, top: 390 },
  tanaka: { x: 519, feet: 834, top: 327 },
  yamamoto: { x: 519, feet: 870, top: 335 },
  suzuki: { x: 519, feet: 850, top: 310 },
  watanabe: { x: 514, feet: 860, top: 329 },
  kobayashi: { x: 518, feet: 868, top: 278 },
  ito: { x: 522, feet: 849, top: 372 },
  kato: { x: 512, feet: 832, top: 336 },
  yoshida: { x: 512, feet: 840, top: 328 },
  yamada: { x: 512, feet: 860, top: 322 },
  sasaki: { x: 512, feet: 860, top: 322 },
  yamaguchi: { x: 512, feet: 852, top: 330 },
  matsumoto: { x: 512, feet: 845, top: 336 },
  inoue: { x: 516, feet: 903, top: 315 },
  kimura: { x: 516, feet: 866, top: 326 },
  hayashi: { x: 520, feet: 880, top: 364 },
  shimizu: { x: 513, feet: 886, top: 305 },
  fujimoto: { x: 512, feet: 840, top: 325 },
  morita: { x: 512, feet: 825, top: 340 },
  okada: { x: 514, feet: 860, top: 332 },
  nakagawa: { x: 512, feet: 852, top: 336 },
  ikeda: { x: 512, feet: 892, top: 308 },
  sakurai: { x: 512, feet: 840, top: 318 },
};

const DEFAULT_SNAPSHOT: EngineSnapshot = {
  phase: 'TITLE',
  encounter: null,
  peekCount: 0,
  morphStage: 'normal',
  creepStep: 0,
  isTalking: false,
  isTenseReaction: false,
  isScareActive: false,
  monsterState: 'patrol',
  isHoldingBreath: false,
};

/**
 * Per-character safe crop zoom guaranteed to push each raw image's baked-in
 * outer peephole bezel / rainbow halo completely outside our single circular mask.
 */
const SAFE_CROP_SCALE: Record<string, number> = {
  sato: 1.4, // 足元の影が見えるように少し引き
  takahashi: 1.62,
  nakamura: 1.58,
  tanaka: 1.58,
  yamamoto: 1.48, // 足元の影が見えるように少し引き
  suzuki: 1.54,
  watanabe: 1.5,
  kobayashi: 1.5,
  ito: 1.52,
  kato: 1.56,
  yoshida: 1.56,
  yamada: 1.56,
  sasaki: 1.58,
  yamaguchi: 1.58,
  matsumoto: 1.58,
  inoue: 1.48,
  kimura: 1.54,
  hayashi: 1.52,
  shimizu: 1.5,
  fujimoto: 1.54,
  morita: 1.58,
  okada: 1.56,
  nakagawa: 1.58,
  ikeda: 1.48,
  sakurai: 1.56,
};

/** Subtle vertical crop anchor (%) so head + shoes + full floor shadow sit clearly inside the lens */
const SAFE_CROP_Y_OFFSET: Record<string, number> = {
  sato: 0.044,
  takahashi: 0.036,
  nakamura: 0.04,
  tanaka: 0.046,
  yamamoto: 0.054,
  suzuki: 0.05,
  watanabe: 0.052,
  kobayashi: 0.054,
  ito: 0.054,
  kato: 0.052,
  yoshida: 0.055,
  yamada: 0.058,
  sasaki: 0.058,
  yamaguchi: 0.056,
  matsumoto: 0.054,
  inoue: 0.058,
  kimura: 0.054,
  hayashi: 0.058,
  shimizu: 0.056,
  fujimoto: 0.054,
  morita: 0.052,
  okada: 0.056,
  nakagawa: 0.056,
  ikeda: 0.058,
  sakurai: 0.052,
};

function makeRadialCanvas(size: number, stops: Array<[number, string]>): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const r = size / 2;
    const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
    for (const [off, col] of stops) {
      grad.addColorStop(off, col);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return c;
}

function makeGrainCanvas(size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const imgData = ctx.createImageData(size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 22;
    }
    ctx.putImageData(imgData, 0, 0);
  }
  return c;
}

/** Subtle monochrome glass glare & micro dust — ZERO rainbow rings, ZERO multiple bezels */
function makeSubtleLensGlareCanvas(size = 512): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Soft upper-left curved reflection
    const g1 = ctx.createRadialGradient(
      size * 0.34,
      size * 0.25,
      size * 0.01,
      size * 0.34,
      size * 0.25,
      size * 0.3
    );
    g1.addColorStop(0, 'rgba(220, 226, 222, 0.08)');
    g1.addColorStop(0.5, 'rgba(205, 212, 208, 0.02)');
    g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, size, size);

    // Faint aged dust specks
    ctx.fillStyle = 'rgba(218, 224, 220, 0.16)';
    const specks: Array<[number, number, number]> = [
      [0.27, 0.38, 0.9],
      [0.66, 0.28, 0.8],
      [0.33, 0.69, 0.9],
      [0.62, 0.76, 0.75],
    ];
    for (const [x, y, r] of specks) {
      ctx.beginPath();
      ctx.arc(size * x, size * y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

const PEEP_CUTOUT_HOLE_RATIO = 0.42;

/**
 * Universal opaque circular aperture cutout (#030304 with an anti-aliased punched center hole).
 * Works identically in Phaser 4 WebGL, Phaser 4 Canvas, and every mobile/desktop browser
 * without relying on Canvas-only GeometryMask.
 */
function makePeepCutoutCanvas(size = 1024): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#030304';
    ctx.fillRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.5;
    const rHole = size * PEEP_CUTOUT_HOLE_RATIO;

    ctx.globalCompositeOperation = 'destination-out';
    const holeGrad = ctx.createRadialGradient(cx, cy, rHole - 3, cx, cy, rHole + 1.5);
    holeGrad.addColorStop(0, 'rgba(0,0,0,1)');
    holeGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = holeGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, rHole + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  return c;
}

function makeLightConeCanvas(w = 512, h = 512): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.16, w * 0.02, w * 0.5, h * 0.4, w * 0.46);
    grad.addColorStop(0, 'rgba(214, 228, 222, 0.2)');
    grad.addColorStop(0.36, 'rgba(186, 204, 198, 0.08)');
    grad.addColorStop(0.74, 'rgba(160, 178, 172, 0.02)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  return c;
}

function makeShadowLiftCanvas(w = 256, h = 100): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.05, w * 0.5, h * 0.5, w * 0.48);
    g.addColorStop(0, 'rgba(138, 145, 139, 0.78)');
    g.addColorStop(0.5, 'rgba(128, 134, 128, 0.42)');
    g.addColorStop(1, 'rgba(128, 134, 128, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  return c;
}

function makeHorizontalFadeCanvas(
  w = 256,
  h = 64,
  colorRgb = '6,7,8',
  peakAlpha = 0.55
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.04, w * 0.5, h * 0.5, w * 0.5);
    g.addColorStop(0, `rgba(${colorRgb}, ${peakAlpha})`);
    g.addColorStop(0.55, `rgba(${colorRgb}, ${peakAlpha * 0.42})`);
    g.addColorStop(1, `rgba(${colorRgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  return c;
}

function makeNoiseBandCanvas(w = 512, h = 28): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() > 0.5 ? 210 : 30;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = Math.floor(Math.random() * 55);
    }
    ctx.putImageData(img, 0, 0);
  }
  return c;
}

class MainHorrorScene extends Phaser.Scene {
  private snap: EngineSnapshot = { ...DEFAULT_SNAPSHOT };
  private failedKeys = new Set<string>();

  // Room (Genkan) layer
  private genkanContainer!: Phaser.GameObjects.Container;
  private genkanSprite!: Phaser.GameObjects.Image;
  private genkanFallbackGfx!: Phaser.GameObjects.Graphics;
  private genkanDoorLight!: Phaser.GameObjects.Image;
  private genkanScrim!: Phaser.GameObjects.Graphics;
  private genkanDawnWash!: Phaser.GameObjects.Rectangle;
  private genkanDust: DustMote[] = [];

  // Single clean circular peephole aperture (universal opaque cutout — ZERO WebGL mask leaks, ZERO duplicate rings!)
  private peepBg!: Phaser.GameObjects.Rectangle;
  private peepRoot!: Phaser.GameObjects.Container;
  private peepWorld!: Phaser.GameObjects.Container;
  private peepCutoutImg!: Phaser.GameObjects.Image;
  private matteTop!: Phaser.GameObjects.Rectangle;
  private matteBottom!: Phaser.GameObjects.Rectangle;
  private matteLeft!: Phaser.GameObjects.Rectangle;
  private matteRight!: Phaser.GameObjects.Rectangle;

  // Inside the single circular aperture (strict depth ordering: background -> visitor -> light -> dust -> optical lens -> cutout -> single bezel)
  private visitorContainer!: Phaser.GameObjects.Container;
  private visitorSprite!: Phaser.GameObjects.Image;
  private visitorFallbackGfx!: Phaser.GameObjects.Graphics;
  private silhouetteGfx!: Phaser.GameObjects.Graphics;
  private behindGfx!: Phaser.GameObjects.Graphics;
  private floatPerson!: Phaser.GameObjects.Image;
  private monsterShadow!: Phaser.GameObjects.Ellipse;
  private monsterSprite!: Phaser.GameObjects.Image;
  private monsterEyeGlowL!: Phaser.GameObjects.Ellipse;
  private monsterEyeGlowR!: Phaser.GameObjects.Ellipse;
  private shownCreepStep = 0;
  private floorShadowLift!: Phaser.GameObjects.Image;
  private hollowEyeLeft!: Phaser.GameObjects.Ellipse;
  private hollowEyeRight!: Phaser.GameObjects.Ellipse;
  private splitMouthGfx!: Phaser.GameObjects.Ellipse;
  private browShade!: Phaser.GameObjects.Image;
  private blinkLeft!: Phaser.GameObjects.Rectangle;
  private blinkRight!: Phaser.GameObjects.Rectangle;
  private corridorLightBeam!: Phaser.GameObjects.Image;
  private bloodTintRect!: Phaser.GameObjects.Rectangle;
  private corridorDarken!: Phaser.GameObjects.Rectangle;
  private hallwayDust: DustMote[] = [];
  private noiseBand!: Phaser.GameObjects.Image;
  private grainTile!: Phaser.GameObjects.TileSprite;
  private lensGlareImg!: Phaser.GameObjects.Image;
  private vignetteImg!: Phaser.GameObjects.Image;
  private singleBezelGfx!: Phaser.GameObjects.Graphics;

  // Global shutter blackout
  private blackoutRect!: Phaser.GameObjects.Rectangle;

  // Dynamic motion state
  private peepCurrentRadius = 220;
  private peepTargetRadius = 220;
  private peepCurrentY = 300;
  private peepTargetY = 300;
  private peepCenterX = 400;
  private blinkTimer = 0;
  private nextBlinkDelay = 3.5;
  private isBlinkingNow = false;
  private flickerTimer = 0;
  private flickerAlpha = 0;
  private tensionFlickerBoost = 0;
  private knockOffsetX = 0;
  private knockOffsetY = 0;
  private noiseBandTimer = 0;
  private ambientNoiseTimer = 0;
  private scareShakeIntensity = 0;
  private scareZoomMultiplier = 1;
  private scareDarkness = 0;
  private scareActiveRunning = false;
  private scareTimers: Phaser.Time.TimerEvent[] = [];
  private lastCharacterKey = '';
  private grainFrameAccum = 0;
  private smoothZoom = 1;
  private onScareComplete?: () => void;

  constructor() {
    super({ key: 'MainHorrorScene' });
  }

  public preload(): void {
    this.load.on('loaderror', (file: { key?: string }) => {
      if (file.key) {
        this.failedKeys.add(file.key);
      }
    });

    this.load.image('genkan_door', ASSETS.genkanDoor);
    this.load.image('monster_bg', MONSTER_BG_PATH);
    this.load.image('monster_nail', MONSTER_IMAGE_PATH);
    for (const ch of CHARACTERS) {
      this.load.image(`char_${ch.id}`, ch.image);
    }
    for (const ch of CHARACTERS) {
      if (!LAYERED_CHARACTER_IDS.has(ch.id)) continue;
      for (const file of ANOMALY_IMAGE_KINDS) {
        this.load.image(`${ch.id}_${file.split('.')[0]}`, `/src/assets/images/${ch.id}_${file}`);
      }
    }
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('#030304');

    // Procedural optical & articulated shadow textures
    if (!this.textures.exists('proc_peep_cutout')) {
      this.textures.addCanvas('proc_peep_cutout', makePeepCutoutCanvas(1024));
    }
    if (!this.textures.exists('proc_vignette')) {
      this.textures.addCanvas(
        'proc_vignette',
        makeRadialCanvas(512, [
          [0.0, 'rgba(0,0,0,0)'],
          [0.72, 'rgba(0,0,0,0.01)'],
          [0.85, 'rgba(0,0,0,0.16)'],
          [0.94, 'rgba(0,0,0,0.46)'],
          [1.0, 'rgba(3,3,4,0.88)'],
        ])
      );
    }
    if (!this.textures.exists('proc_dust')) {
      this.textures.addCanvas(
        'proc_dust',
        makeRadialCanvas(32, [
          [0, 'rgba(224,230,226,0.8)'],
          [0.4, 'rgba(198,208,204,0.28)'],
          [1, 'rgba(198,208,204,0)'],
        ])
      );
    }
    if (!this.textures.exists('proc_door_slit')) {
      this.textures.addCanvas(
        'proc_door_slit',
        makeRadialCanvas(256, [
          [0, 'rgba(150,198,224,0.48)'],
          [0.42, 'rgba(105,158,194,0.16)'],
          [1, 'rgba(0,0,0,0)'],
        ])
      );
    }
    if (!this.textures.exists('proc_grain')) {
      this.textures.addCanvas('proc_grain', makeGrainCanvas(256));
    }
    if (!this.textures.exists('proc_lens_glare')) {
      this.textures.addCanvas('proc_lens_glare', makeSubtleLensGlareCanvas(512));
    }
    if (!this.textures.exists('proc_light_cone')) {
      this.textures.addCanvas('proc_light_cone', makeLightConeCanvas(512, 512));
    }
    if (!this.textures.exists('proc_shadow_lift')) {
      this.textures.addCanvas('proc_shadow_lift', makeShadowLiftCanvas());
    }
    if (!this.textures.exists('proc_brow_shade')) {
      this.textures.addCanvas(
        'proc_brow_shade',
        makeHorizontalFadeCanvas(256, 80, '8,9,10', 0.56)
      );
    }
    if (!this.textures.exists('proc_noise_band')) {
      this.textures.addCanvas('proc_noise_band', makeNoiseBandCanvas());
    }

    // --- 1. GENKAN APARTMENT ROOM LAYER ---
    this.genkanContainer = this.add.container(0, 0);
    this.genkanFallbackGfx = this.add.graphics();
    this.genkanSprite = this.add.image(
      0,
      0,
      this.textures.exists('genkan_door') ? 'genkan_door' : 'proc_grain'
    );
    this.genkanDoorLight = this.add
      .image(0, 0, 'proc_door_slit')
      .setBlendMode(Phaser.BlendModes.ADD);
    this.genkanScrim = this.add.graphics();
    this.genkanDawnWash = this.add.rectangle(0, 0, 100, 100, 0xeef0e4, 0);

    this.genkanContainer.add([
      this.genkanFallbackGfx,
      this.genkanSprite,
      this.genkanDoorLight,
      this.genkanScrim,
      this.genkanDawnWash,
    ]);

    for (let i = 0; i < 16; i++) {
      const m = this.add.image(0, 0, 'proc_dust').setBlendMode(Phaser.BlendModes.ADD);
      m.setScale(0.24 + Math.random() * 0.42);
      const baseAlpha = 0.08 + Math.random() * 0.2;
      m.setAlpha(baseAlpha);
      this.genkanContainer.add(m);
      this.genkanDust.push({
        sprite: m,
        vx: (Math.random() - 0.5) * 9,
        vy: -5 - Math.random() * 10,
        baseAlpha,
        phase: Math.random() * Math.PI * 2,
        radiusLimit: 1,
      });
    }

    // --- 2. PEEPHOLE SINGLE CIRCULAR LENS LAYER ---
    this.peepBg = this.add.rectangle(0, 0, 100, 100, 0x030304, 1);
    this.peepRoot = this.add.container(0, 0);
    this.peepWorld = this.add.container(0, 0);

    // Strictly ONE unmodified character photo inside visitorContainer
    this.visitorContainer = this.add.container(0, 0);
    this.visitorFallbackGfx = this.add.graphics();
    this.visitorSprite = this.add.image(0, 0, 'proc_grain');
    this.behindGfx = this.add.graphics();
    this.silhouetteGfx = this.add.graphics();

    // 浮遊の異変: 影を描いた背景の上に、人物だけを重ねる
    this.floatPerson = this.add.image(0, 0, 'proc_grain').setVisible(false);

    // 化け物レイヤー（透明PNGを暗い廊下写真の上に自然に合成）
    this.monsterShadow = this.add.ellipse(0, 0, 140, 34, 0x030404, 0.82).setVisible(false);
    this.monsterSprite = this.add
      .image(0, 0, this.textures.exists('monster_nail') ? 'monster_nail' : 'proc_grain')
      .setVisible(false);
    this.monsterEyeGlowL = this.add.ellipse(0, 0, 6, 4, 0xf2eee4, 0).setVisible(false);
    this.monsterEyeGlowR = this.add.ellipse(0, 0, 6, 4, 0xf2eee4, 0).setVisible(false);

    // Natural static shadow erasure lift (only shown for no_shadow anomaly)
    this.floorShadowLift = this.add.image(0, 0, 'proc_shadow_lift').setAlpha(0);

    this.hollowEyeLeft = this.add.ellipse(0, 0, 8, 6, 0x050506, 0);
    this.hollowEyeRight = this.add.ellipse(0, 0, 8, 6, 0x050506, 0);
    this.splitMouthGfx = this.add.ellipse(0, 0, 12, 5, 0x050405, 0);
    this.browShade = this.add.image(0, 0, 'proc_brow_shade').setAlpha(0);
    this.blinkLeft = this.add.rectangle(0, 0, 6, 2, 0x8f7968, 0);
    this.blinkRight = this.add.rectangle(0, 0, 6, 2, 0x8f7968, 0);

    this.visitorContainer.add([
      this.visitorFallbackGfx,
      this.visitorSprite,
      this.behindGfx,
      this.silhouetteGfx,
      this.floatPerson,
      this.monsterShadow,
      this.monsterSprite,
      this.monsterEyeGlowL,
      this.monsterEyeGlowR,
      this.floorShadowLift,
      this.browShade,
      this.hollowEyeLeft,
      this.hollowEyeRight,
      this.splitMouthGfx,
      this.blinkLeft,
      this.blinkRight,
    ]);

    // Volumetric fluorescent ceiling light cone & darkening shutter
    this.corridorLightBeam = this.add
      .image(0, 0, 'proc_light_cone')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.52);

    this.bloodTintRect = this.add.rectangle(0, 0, 1000, 1000, 0x6e0e0e, 0);
    this.corridorDarken = this.add.rectangle(0, 0, 1000, 1000, 0x040505, 0);

    this.peepWorld.add([
      this.visitorContainer,
      this.corridorLightBeam,
      this.bloodTintRect,
      this.corridorDarken,
    ]);

    for (let i = 0; i < 22; i++) {
      const m = this.add.image(0, 0, 'proc_dust').setBlendMode(Phaser.BlendModes.ADD);
      m.setScale(0.18 + Math.random() * 0.36);
      const baseAlpha = 0.06 + Math.random() * 0.18;
      m.setAlpha(baseAlpha);
      this.peepWorld.add(m);
      this.hallwayDust.push({
        sprite: m,
        vx: (Math.random() - 0.5) * 10,
        vy: 2.5 + Math.random() * 7,
        baseAlpha,
        phase: Math.random() * Math.PI * 2,
        radiusLimit: 1,
      });
    }

    this.noiseBand = this.add.image(0, 0, 'proc_noise_band').setAlpha(0);
    this.grainTile = this.add.tileSprite(0, 0, 600, 600, 'proc_grain').setAlpha(0.24);
    this.lensGlareImg = this.add
      .image(0, 0, 'proc_lens_glare')
      .setBlendMode(Phaser.BlendModes.SCREEN);
    this.vignetteImg = this.add.image(0, 0, 'proc_vignette');

    // Universal opaque circular cutout + 4 outer edge matte panels (strictly masks WebGL + Canvas!)
    this.peepCutoutImg = this.add.image(0, 0, 'proc_peep_cutout');
    this.matteTop = this.add.rectangle(0, 0, 100, 100, 0x030304, 1).setOrigin(0, 0);
    this.matteBottom = this.add.rectangle(0, 0, 100, 100, 0x030304, 1).setOrigin(0, 0);
    this.matteLeft = this.add.rectangle(0, 0, 100, 100, 0x030304, 1).setOrigin(0, 0);
    this.matteRight = this.add.rectangle(0, 0, 100, 100, 0x030304, 1).setOrigin(0, 0);

    // ONE single understated aged-metal lens edge
    this.singleBezelGfx = this.add.graphics();

    this.peepWorld.add([this.noiseBand, this.grainTile, this.lensGlareImg, this.vignetteImg]);
    this.peepRoot.add([
      this.peepWorld,
      this.peepCutoutImg,
      this.matteTop,
      this.matteBottom,
      this.matteLeft,
      this.matteRight,
      this.singleBezelGfx,
    ]);

    // --- 3. GLOBAL SHUTTER BLACKOUT ---
    this.blackoutRect = this.add.rectangle(0, 0, 100, 100, 0x020203, 0).setDepth(50);

    this.scale.on('resize', this.handleResize, this);
    this.handleResize({ width: this.scale.width, height: this.scale.height });
    this.applySnapshot(this.snap);
  }

  public applySnapshot(next: EngineSnapshot): void {
    const prevPhase = this.snap.phase;
    const prevEncounterId = this.snap.encounter?.id;
    this.snap = next;

    if (!this.genkanContainer) return;

    const showRoom =
      next.phase === 'TITLE' ||
      next.phase === 'KNOCKING' ||
      next.phase === 'ROOM' ||
      next.phase === 'VICTORY';

    const showPeep = next.phase === 'PEEPHOLE' || next.phase === 'JUMPSCARE';

    this.genkanContainer.setVisible(showRoom);
    this.peepBg.setVisible(showPeep);
    this.peepRoot.setVisible(showPeep);

    this.computePeepTargets(this.scale.width, this.scale.height);

    if ((prevPhase !== next.phase && showPeep) || prevEncounterId !== next.encounter?.id) {
      this.peepCurrentRadius = this.peepTargetRadius;
      this.peepCurrentY = this.peepTargetY;
      this.blinkTimer = 0;
      this.nextBlinkDelay = 2.6 + Math.random() * 2.4;
      this.isBlinkingNow = false;
      this.ambientNoiseTimer = 0;
      this.smoothZoom = this.getDesiredZoom();
      this.redrawPeepMask();
    }

    if (next.encounter) {
      const key = this.getVisitorTextureKey(next.encounter);
      if (this.lastCharacterKey !== key) {
        this.lastCharacterKey = key;
        this.shownCreepStep = 0;
        if (this.textures.exists(key) && !this.failedKeys.has(key)) {
          this.visitorSprite.setTexture(key);
          this.visitorSprite.setVisible(true);
          this.visitorFallbackGfx.clear();
        } else {
          this.visitorSprite.setVisible(false);
          this.drawCorridorFallback(next.encounter);
        }
      }
      this.configureVisualCueLayers(next);
    }

    if (next.phase === 'VICTORY') {
      this.tweens.add({
        targets: this.genkanDawnWash,
        alpha: 0.24,
        duration: 2400,
        ease: 'Cubic.easeOut',
      });
    } else {
      this.genkanDawnWash.setAlpha(0);
    }

    this.updateGenkanLayout();
  }

  public triggerKnockImpact(): void {
    this.knockOffsetX = (Math.random() > 0.5 ? 1 : -1) * 5;
    this.knockOffsetY = 2.2;
  }

  public triggerTensionFlicker(): void {
    this.tensionFlickerBoost = 1.0;
    this.flickerAlpha = 0.65;
    // Brief subtle noise band during tense dialogue replies
    this.noiseBandTimer = 0.22;
  }

  public triggerBlackoutBlink(durationMs = 115): void {
    if (!this.blackoutRect) return;
    this.blackoutRect.setAlpha(1);
    this.time.delayedCall(durationMs, () => {
      if (this.blackoutRect) {
        this.blackoutRect.setAlpha(0);
      }
    });
  }

  /**
   * Restrained cinematic failure sequence using Phaser lighting stutters,
   * authentic shadows, and measured framing — ZERO red circles, ZERO warped faces.
   */
  public playCinematicScare(encounter: VisitorEncounter, onComplete: () => void): void {
    this.clearScareTimers();
    this.scareActiveRunning = true;
    this.onScareComplete = onComplete;

    const isMonster = Boolean(encounter.isMonster);
    const key = isMonster ? 'monster_bg' : `char_${encounter.character.id}`;
    if (this.textures.exists(key) && !this.failedKeys.has(key)) {
      this.visitorSprite.setTexture(key);
      this.visitorSprite.setVisible(true);
      this.visitorFallbackGfx.clear();
    } else {
      this.visitorSprite.setVisible(false);
      this.drawCorridorFallback(encounter);
    }

    if (isMonster && this.textures.exists('monster_nail') && !this.failedKeys.has('monster_nail')) {
      this.monsterSprite.setTexture('monster_nail').setVisible(true);
      this.monsterShadow.setVisible(true);
      this.monsterEyeGlowL.setVisible(true);
      this.monsterEyeGlowR.setVisible(true);
      this.snap.monsterState = 'staring';
    } else {
      this.monsterSprite.setVisible(false);
      this.monsterShadow.setVisible(false);
      this.monsterEyeGlowL.setVisible(false);
      this.monsterEyeGlowR.setVisible(false);
    }

    this.floatPerson.setVisible(false);
    this.behindGfx.clear();
    this.hollowEyeLeft.setAlpha(0);
    this.hollowEyeRight.setAlpha(0);
    this.splitMouthGfx.setAlpha(0);
    this.bloodTintRect.setAlpha(isMonster ? 0.34 : 0);
    this.visitorContainer.setRotation(0);
    this.lastCharacterKey = ''; // 次の覗きで画像を選び直す

    this.blinkLeft.setAlpha(0);
    this.blinkRight.setAlpha(0);
    this.genkanContainer.setVisible(false);
    this.peepBg.setVisible(true);
    this.peepRoot.setVisible(true);
    this.peepCurrentRadius = Math.min(this.scale.width * 0.42, this.scale.height * 0.4, 320);
    this.peepTargetRadius = this.peepCurrentRadius;
    this.peepCurrentY = this.scale.height * 0.5;
    this.peepTargetY = this.peepCurrentY;
    this.redrawPeepMask();

    // Start dark
    this.blackoutRect.setAlpha(1);
    this.scareZoomMultiplier = isMonster ? 1.12 : 1.02;
    this.scareDarkness = isMonster ? 0.14 : 0.2;
    this.scareShakeIntensity = 0;

    // Stutter 1: cold closer reveal
    this.scareTimers.push(
      this.time.delayedCall(isMonster ? 80 : 100, () => {
        this.blackoutRect.setAlpha(0);
        this.scareZoomMultiplier = isMonster ? 1.24 : 1.06;
        this.scareDarkness = isMonster ? 0.12 : 0.14;
        this.scareShakeIntensity = isMonster ? 14 : 5;
        this.browShade.setAlpha(isMonster ? 0 : 0.5);
        if (isMonster) this.noiseBandTimer = 0.26;
      })
    );

    this.scareTimers.push(
      this.time.delayedCall(320, () => {
        this.blackoutRect.setAlpha(1);
      })
    );

    // Stutter 2: tighter framing, darker brow shadow, subtle noise band
    this.scareTimers.push(
      this.time.delayedCall(430, () => {
        this.blackoutRect.setAlpha(0);
        this.scareZoomMultiplier = 1.16;
        this.scareDarkness = 0.24;
        this.scareShakeIntensity = 8;
        this.browShade.setAlpha(0.65);
        this.noiseBandTimer = 0.18;
      })
    );

    this.scareTimers.push(
      this.time.delayedCall(640, () => {
        this.blackoutRect.setAlpha(1);
      })
    );

    // Stutter 3: stark stillness & slight tremor
    this.scareTimers.push(
      this.time.delayedCall(730, () => {
        this.blackoutRect.setAlpha(0);
        this.scareZoomMultiplier = 1.24;
        this.scareDarkness = 0.18;
        this.scareShakeIntensity = 10;
      })
    );

    this.scareTimers.push(
      this.time.delayedCall(1180, () => {
        this.blackoutRect.setAlpha(1);
        this.scareShakeIntensity = 0;
      })
    );

    this.scareTimers.push(
      this.time.delayedCall(1420, () => {
        this.scareActiveRunning = false;
        this.scareZoomMultiplier = 1;
        this.scareDarkness = 0;
        this.blackoutRect.setAlpha(0);
        const cb = this.onScareComplete;
        this.onScareComplete = undefined;
        cb?.();
      })
    );
  }

  private clearScareTimers(): void {
    for (const ev of this.scareTimers) {
      ev.remove(false);
    }
    this.scareTimers = [];
    this.scareActiveRunning = false;
  }

  private handleResize = ({ width, height }: { width: number; height: number }): void => {
    this.peepCenterX = width * 0.5;
    this.computePeepTargets(width, height);
    this.peepCurrentRadius = this.peepTargetRadius;
    this.peepCurrentY = this.peepTargetY;

    this.blackoutRect.setPosition(width * 0.5, height * 0.5).setSize(width + 20, height + 20);
    this.peepBg.setPosition(width * 0.5, height * 0.5).setSize(width + 20, height + 20);
    this.genkanDawnWash.setPosition(width * 0.5, height * 0.5).setSize(width + 20, height + 20);

    this.updateGenkanLayout();
    this.redrawPeepMask();
  };

  private computePeepTargets(width: number, height: number): void {
    const isNarrow = width < 640;
    if (this.snap.isTalking) {
      this.peepTargetRadius = Math.min(width * 0.32, height * 0.225, 200);
      this.peepTargetY = isNarrow ? height * 0.265 : height * 0.285;
    } else if (this.snap.phase === 'JUMPSCARE') {
      this.peepTargetRadius = Math.min(width * 0.44, height * 0.43, 360);
      this.peepTargetY = height * 0.5;
    } else {
      // Generously sized circular peephole so floor shadows and subtle anomalies are clearly readable
      this.peepTargetRadius = isNarrow
        ? Math.min(width * 0.46, height * 0.34, 210)
        : Math.min(width * 0.44, height * 0.405, 340);
      this.peepTargetY = isNarrow ? height * 0.42 : height * 0.442;
    }
  }

  private updateGenkanLayout(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (!this.genkanSprite) return;

    if (this.textures.exists('genkan_door') && !this.failedKeys.has('genkan_door')) {
      const tex = this.textures.get('genkan_door').getSourceImage() as HTMLImageElement;
      const scale = Math.max(w / tex.width, h / tex.height) * 1.04;
      this.genkanSprite.setDisplaySize(tex.width * scale, tex.height * scale);
      this.genkanSprite.setPosition(w * 0.5 + this.knockOffsetX, h * 0.5 + this.knockOffsetY);
      this.genkanSprite.setVisible(true);
      this.genkanFallbackGfx.clear();
    } else {
      this.genkanSprite.setVisible(false);
      this.genkanFallbackGfx.clear();
      this.genkanFallbackGfx.fillStyle(0x0b0b0c, 1);
      this.genkanFallbackGfx.fillRect(0, 0, w, h);
      const dw = Math.min(w * 0.46, 400);
      this.genkanFallbackGfx.fillStyle(0x1a1612, 1);
      this.genkanFallbackGfx.fillRect((w - dw) / 2, h * 0.04, dw, h * 0.8);
    }

    this.genkanDoorLight.setPosition(w * 0.5 + this.knockOffsetX, h * 0.835 + this.knockOffsetY);
    this.genkanDoorLight.setDisplaySize(Math.min(w * 0.42, 460), 68);

    this.genkanScrim.clear();
    const scrimAlpha = this.snap.phase === 'TITLE' ? 0.52 : 0.22;
    this.genkanScrim.fillStyle(0x030304, scrimAlpha);
    this.genkanScrim.fillRect(0, 0, w, h);

    for (const d of this.genkanDust) {
      if (d.sprite.x === 0 && d.sprite.y === 0) {
        d.sprite.setPosition(
          w * 0.32 + Math.random() * w * 0.36,
          h * 0.55 + Math.random() * h * 0.32
        );
      }
    }
  }

  private redrawPeepMask(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = this.peepCenterX;
    const cy = this.peepCurrentY;
    const r = Math.max(40, this.peepCurrentRadius);

    // Universal opaque circular cutout: hole radius equals r (hole diameter = rHoleRatio * 2 * cutoutSize = 2 * r)
    const cutoutSize = r / PEEP_CUTOUT_HOLE_RATIO;
    const cutoutHalf = cutoutSize * 0.5;
    this.peepCutoutImg.setPosition(cx, cy).setDisplaySize(cutoutSize, cutoutSize);

    // 4 solid #030304 edge matte panels overlapping inside the cutout's solid border
    const overlap = Math.min(8, Math.max(2, (cutoutHalf - r) * 0.4));
    const leftEdge = cx - cutoutHalf + overlap;
    const rightEdge = cx + cutoutHalf - overlap;
    const topEdge = cy - cutoutHalf + overlap;
    const botEdge = cy + cutoutHalf - overlap;

    this.matteTop.setVisible(topEdge > 0).setPosition(0, 0).setSize(w + 4, Math.max(0, topEdge));
    this.matteBottom
      .setVisible(botEdge < h)
      .setPosition(0, botEdge)
      .setSize(w + 4, Math.max(0, h - botEdge + 4));
    this.matteLeft
      .setVisible(leftEdge > 0)
      .setPosition(0, 0)
      .setSize(Math.max(0, leftEdge), h + 4);
    this.matteRight
      .setVisible(rightEdge < w)
      .setPosition(rightEdge, 0)
      .setSize(Math.max(0, w - rightEdge + 4), h + 4);

    // ONE subtle aged dark-metal lens edge right on the single circular opening
    this.singleBezelGfx.clear();
    this.singleBezelGfx.lineStyle(2, 0x3a342a, 0.52);
    this.singleBezelGfx.strokeCircle(cx, cy, r);

    const diam = r * 2;
    this.vignetteImg.setPosition(cx, cy).setDisplaySize(diam * 1.01, diam * 1.01);
    this.lensGlareImg.setPosition(cx, cy).setDisplaySize(diam, diam);
    this.grainTile.setPosition(cx, cy).setSize(diam * 1.04, diam * 1.04);
    this.bloodTintRect.setPosition(cx, cy).setSize(diam * 1.1, diam * 1.1);
    this.corridorDarken.setPosition(cx, cy).setSize(diam * 1.1, diam * 1.1);
    this.corridorLightBeam.setPosition(cx, cy - r * 0.18).setDisplaySize(diam * 1.02, diam * 1.02);

    for (const d of this.hallwayDust) {
      if (d.sprite.x === 0 && d.sprite.y === 0) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * r * 0.8;
        d.sprite.setPosition(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist);
      }
      d.radiusLimit = r * 0.88;
    }
  }

  private drawCorridorFallback(encounter: VisitorEncounter): void {
    const r = this.peepCurrentRadius;
    const g = this.visitorFallbackGfx;
    g.clear();
    g.fillStyle(0x1b201d, 1);
    g.fillRect(-r, -r, r * 2, r * 2);
    g.fillStyle(0x3a403c, 1);
    g.fillRect(-r, r * 0.35, r * 2, r * 0.65);
    g.fillStyle(0x141718, 1);
    g.fillRoundedRect(-r * 0.16, -r * 0.12, r * 0.32, r * 0.56, 12);
    g.fillEllipse(0, -r * 0.25, r * 0.19, r * 0.24);
    if (this.getVisualAnomaly(encounter) !== 'no_shadow') {
      g.fillStyle(0x060706, 0.68);
      g.fillEllipse(0, r * 0.44, r * 0.36, r * 0.1);
    }
  }

  /** Returns the anomaly ONLY when anomalyMode === 'visual' (dialogue-only ghosts stay 100% visually normal). */
  private getVisualAnomaly(encounter: VisitorEncounter | null) {
    if (!encounter || !encounter.isGhost || encounter.anomalyMode !== 'visual') {
      return null;
    }
    return encounter.anomaly;
  }

  /** 専用画像があればそれを、なければ通常の写真を使う */
  private getVisitorTextureKey(encounter: VisitorEncounter): string {
    if (encounter.isMonster) {
      return this.textures.exists('monster_bg') && !this.failedKeys.has('monster_bg')
        ? 'monster_bg'
        : `char_sato`;
    }
    const { character } = encounter;
    const anomaly = this.getVisualAnomaly(encounter);
    if (character.isSilhouette) {
      return `char_${character.id}`;
    }
    const usable = (k: string) => this.textures.exists(k) && !this.failedKeys.has(k);
    const own = (kind: string) => `${character.id}_${kind}`;
    if (anomaly === 'no_shadow' && usable(own('no_shadow'))) return own('no_shadow');
    if (anomaly === 'floating' && usable(own('floating_bg')) && usable(own('person'))) {
      return own('floating_bg');
    }
    // 黒い目は、覗いた最初からそうなっている
    const blackEyes =
      anomaly === 'hollow_eyes' ||
      (anomaly === 'second_peek' && this.snap.peekCount >= 2) ||
      (anomaly === 'morph_face' && this.snap.morphStage === 'revealed');
    if (blackEyes && usable(own('hollow'))) return own('hollow');
    // 背後の人影は、覗いた最初から立っている
    if (anomaly === 'behind_figure' && usable(own('behind'))) return own('behind');
    if (anomaly === 'creeping_closer' && usable(own('bg')) && usable(own('person_shadow'))) {
      return own('bg');
    }
    return `char_${character.id}`;
  }

  private getSafeScale(characterId: string): number {
    return SAFE_CROP_SCALE[characterId] ?? 1.6;
  }

  private getDesiredZoom(): number {
    if (!this.snap.encounter) return 1.6;
    const { character } = this.snap.encounter;
    const anomaly = this.getVisualAnomaly(this.snap.encounter);
    const base = this.getSafeScale(character.id);

    if (this.scareActiveRunning) {
      return base * this.scareZoomMultiplier;
    }
    if (anomaly === 'second_peek' && this.snap.peekCount >= 2) {
      return base * 1.24;
    }
    if (anomaly === 'morph_face' && this.snap.morphStage === 'distorting') {
      return base * 1.07;
    }
    if (anomaly === 'morph_face' && this.snap.morphStage === 'revealed') {
      return base * 1.18;
    }
    // 専用画像がある場合は、画面全体ではなく人物だけを近づける
    if (anomaly === 'creeping_closer' && this.snap.creepStep > 0 && !this.floatPerson.visible && !character.isSilhouette) {
      return base * (1 + Math.min(this.snap.creepStep, 3) * 0.085);
    }
    // Keep full feet + natural floor shadow cleanly visible inside circular lens
    return base;
  }

  private configureVisualCueLayers(snap: EngineSnapshot): void {
    const enc = snap.encounter;
    if (!enc) return;
    const { character } = enc;
    const anomaly = this.getVisualAnomaly(enc);

    const isNoShadow = anomaly === 'no_shadow';
    const isSecondPeekRevealed = anomaly === 'second_peek' && snap.peekCount >= 2;
    const isMorphRevealed = anomaly === 'morph_face' && snap.morphStage !== 'normal';

    const textureKey = this.getVisitorTextureKey(enc);
    const isMonster = Boolean(enc.isMonster);
    const hasMonsterTex =
      isMonster && this.textures.exists('monster_nail') && !this.failedKeys.has('monster_nail');
    this.monsterSprite.setVisible(hasMonsterTex);
    this.monsterShadow.setVisible(hasMonsterTex);
    this.monsterEyeGlowL.setVisible(hasMonsterTex);
    this.monsterEyeGlowR.setVisible(hasMonsterTex);
    if (hasMonsterTex) {
      this.monsterSprite.setTexture('monster_nail');
    }

    const personKey =
      !isMonster && !character.isSilhouette && textureKey === `${character.id}_floating_bg`
        ? `${character.id}_person`
        : !isMonster && !character.isSilhouette && textureKey === `${character.id}_bg`
        ? `${character.id}_person_shadow`
        : null;
    this.floatPerson.setVisible(personKey !== null);
    if (personKey) this.floatPerson.setTexture(personKey);

    // 専用画像がないキャラクターはぼかしで影を消す（シルエットは描画側で影を消す）
    const needsLift =
      !isMonster &&
      !character.isSilhouette &&
      isNoShadow &&
      character.nativeHasShadow &&
      textureKey !== `${character.id}_no_shadow`;
    this.floorShadowLift.setAlpha(needsLift ? 0.96 : 0);

    // Subtle photographic brow shadow during uncanny stare shifts (never on dialogue-only ghosts!)
    const browAlpha = isMonster
      ? 0
      : isSecondPeekRevealed
      ? 0.58
      : isMorphRevealed
      ? 0.45
      : anomaly === 'hollow_eyes' && textureKey !== `${character.id}_hollow`
      ? 0.34
      : 0;
    this.browShade.setAlpha(browAlpha);
  }

  private drawSilhouetteVisitor(
    character: VisitorEncounter['character'],
    anomaly: VisitorEncounter['anomaly'],
    baseDisp: number,
    breatheY: number,
    creepScale: number,
    secondPeekZoom: boolean
  ): void {
    const g = this.silhouetteGfx;
    g.clear();
    if (!character.isSilhouette) return;

    const variant = character.silhouetteVariant ?? 'newspaper';
    const cx = 0;
    const feetY = ((character.feetY / 100) - 0.5) * baseDisp;
    const unit = baseDisp * 0.001 * (secondPeekZoom ? 1.18 : 1) * creepScale;
    const liftY = anomaly === 'floating' ? -FLOAT_LIFT * baseDisp * 1.15 : 0;
    const bodyBaseY = feetY + liftY + breatheY;

    // 1. Natural floor shadow (hidden for no_shadow!)
    if (anomaly !== 'no_shadow') {
      g.fillStyle(0x040505, anomaly === 'floating' ? 0.36 : 0.68);
      g.fillEllipse(cx, feetY + unit * 20, unit * 145, unit * 36);
    }

    // 2. Behind second figure (strictly on behind_figure visual anomaly!)
    if (anomaly === 'behind_figure') {
      const side = character.behindSide === 'left' ? -1 : 1;
      const bx = cx + side * unit * 68;
      g.fillStyle(0x070809, 0.86);
      g.fillEllipse(bx, bodyBaseY - unit * 380, unit * 52, unit * 64);
      g.fillRoundedRect(bx - unit * 42, bodyBaseY - unit * 340, unit * 84, unit * 260, unit * 24);
      g.fillRect(bx - unit * 32, bodyBaseY - unit * 90, unit * 22, unit * 90);
      g.fillRect(bx + unit * 10, bodyBaseY - unit * 90, unit * 22, unit * 90);
    }

    const col = 0x0b0d0e;
    const edgeCol = 0x202624;

    // Legs & shoes
    g.fillStyle(col, 0.96);
    g.fillRoundedRect(cx - unit * 38, bodyBaseY - unit * 168, unit * 30, unit * 160, unit * 6);
    g.fillRoundedRect(cx + unit * 8, bodyBaseY - unit * 168, unit * 30, unit * 160, unit * 6);
    g.fillEllipse(cx - unit * 24, bodyBaseY - unit * 6, unit * 38, unit * 18);
    g.fillEllipse(cx + unit * 24, bodyBaseY - unit * 6, unit * 38, unit * 18);

    // Torso / Coat / Shoulders
    const shoulderW = variant === 'guard' ? 128 : variant === 'stylist' ? 102 : 114;
    const torsoH = variant === 'stylist' ? 215 : 185;
    g.fillStyle(col, 0.97);
    g.lineStyle(Math.max(1, unit * 1.4), edgeCol, 0.55);
    g.fillRoundedRect(cx - unit * (shoulderW / 2), bodyBaseY - unit * (150 + torsoH), unit * shoulderW, unit * torsoH, unit * 24);
    g.strokeRoundedRect(cx - unit * (shoulderW / 2), bodyBaseY - unit * (150 + torsoH), unit * shoulderW, unit * torsoH, unit * 24);

    // Subtle arms + prop silhouette per role
    if (variant === 'newspaper') {
      g.fillRoundedRect(cx + unit * 36, bodyBaseY - unit * 255, unit * 34, unit * 82, unit * 8);
    } else if (variant === 'postal') {
      g.fillRoundedRect(cx - unit * 62, bodyBaseY - unit * 242, unit * 44, unit * 56, unit * 8);
    } else if (variant === 'stylist') {
      g.fillRoundedRect(cx + unit * 32, bodyBaseY - unit * 228, unit * 26, unit * 72, unit * 6);
    } else if (variant === 'guard') {
      g.fillRoundedRect(cx + unit * 52, bodyBaseY - unit * 220, unit * 16, unit * 58, unit * 5);
    }

    // Neck & Head (unnatural tilt when head_tilt anomaly!)
    const headBaseY = bodyBaseY - unit * 368;
    const tiltRad = anomaly === 'head_tilt' ? (character.behindSide === 'left' ? -0.44 : 0.44) : 0;
    const hx = cx + Math.sin(tiltRad) * unit * 28;
    const hy = headBaseY + (1 - Math.cos(tiltRad)) * unit * 18;

    g.fillStyle(col, 0.98);
    g.fillRect(cx - unit * 13, bodyBaseY - unit * 350, unit * 26, unit * 24);
    g.fillEllipse(hx, hy, unit * 62, unit * 76);

    // Role cap silhouette
    if (variant === 'newspaper' || variant === 'postal' || variant === 'guard') {
      g.fillEllipse(hx, hy - unit * 26, unit * (variant === 'guard' ? 76 : 66), unit * 26);
      g.fillRect(hx - unit * 28, hy - unit * 22, unit * 56, unit * 8);
    }

    // Subtle rim-light glint on eyes/hollows only during hollow_eyes / split_mouth visual anomalies
    if (anomaly === 'hollow_eyes' || (anomaly === 'second_peek' && this.snap.peekCount >= 2)) {
      g.fillStyle(0x010101, 1);
      g.fillEllipse(hx - unit * 12, hy - unit * 4, unit * 11, unit * 13);
      g.fillEllipse(hx + unit * 12, hy - unit * 4, unit * 11, unit * 13);
    }
    if (anomaly === 'split_mouth') {
      g.fillStyle(0x010101, 1);
      g.fillEllipse(hx, hy + unit * 14, unit * 26, unit * 14);
    }
  }

  public update(time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    const tSec = time / 1000;

    // Smooth knock recoil decay
    if (Math.abs(this.knockOffsetX) > 0.05 || Math.abs(this.knockOffsetY) > 0.05) {
      this.knockOffsetX *= Math.pow(0.001, dt);
      this.knockOffsetY *= Math.pow(0.001, dt);
      this.updateGenkanLayout();
    }

    // Room view dust motes & streetlight under door
    if (this.genkanContainer.visible) {
      const w = this.scale.width;
      const h = this.scale.height;
      const isHold = Boolean(this.snap.isHoldingBreath);
      const isMonsterHere = Boolean(this.snap.encounter?.isMonster);
      const doorPulse = 0.76 + Math.sin(tSec * (isMonsterHere ? 2.4 : 1.1)) * 0.14 + Math.sin(tSec * 6.8) * 0.03;
      this.genkanDoorLight.setAlpha(
        this.snap.phase === 'VICTORY'
          ? 0.14
          : isHold
          ? doorPulse * 0.38
          : this.snap.monsterState === 'staring' && isMonsterHere
          ? doorPulse * 0.25
          : doorPulse * 0.7
      );
      this.genkanScrim.clear();
      const baseScrim = this.snap.phase === 'TITLE' ? 0.52 : isHold ? 0.62 : 0.22;
      this.genkanScrim.fillStyle(0x030304, baseScrim);
      this.genkanScrim.fillRect(0, 0, w, h);

      for (const d of this.genkanDust) {
        d.sprite.x += d.vx * dt + Math.sin(tSec * 0.85 + d.phase) * 3.5 * dt;
        d.sprite.y += d.vy * dt;
        d.sprite.setAlpha(d.baseAlpha * (0.65 + 0.35 * Math.sin(tSec * 1.7 + d.phase)));
        if (d.sprite.y < h * 0.36 || d.sprite.x < w * 0.24 || d.sprite.x > w * 0.76) {
          d.sprite.setPosition(w * 0.32 + Math.random() * w * 0.36, h * 0.84 + Math.random() * 14);
        }
      }
    }

    if (!this.peepRoot.visible || !this.snap.encounter) return;

    // Smooth aperture shrink/shift when opening Door-Through Dialogue
    const lerpSpeed = Math.min(1, dt * 8.5);
    if (
      Math.abs(this.peepCurrentRadius - this.peepTargetRadius) > 0.4 ||
      Math.abs(this.peepCurrentY - this.peepTargetY) > 0.4
    ) {
      this.peepCurrentRadius = Phaser.Math.Linear(
        this.peepCurrentRadius,
        this.peepTargetRadius,
        lerpSpeed
      );
      this.peepCurrentY = Phaser.Math.Linear(this.peepCurrentY, this.peepTargetY, lerpSpeed);
      this.redrawPeepMask();
    }

    const r = this.peepCurrentRadius;
    const diam = r * 2;
    const enc = this.snap.encounter;
    const { character } = enc;
    const anomaly = this.getVisualAnomaly(enc);

    const shakeX =
      this.scareShakeIntensity > 0 ? (Math.random() - 0.5) * this.scareShakeIntensity * 2 : 0;
    const shakeY =
      this.scareShakeIntensity > 0 ? (Math.random() - 0.5) * this.scareShakeIntensity * 2 : 0;

    // Clamp handheld drift tightly so baked-in raw image borders can NEVER enter the circular mask
    const maxSafeDrift = r * 0.018;
    const camDriftX = Phaser.Math.Clamp(Math.sin(tSec * 0.82) * 1.6, -maxSafeDrift, maxSafeDrift) + shakeX;
    const camDriftY = Phaser.Math.Clamp(Math.cos(tSec * 0.68) * 1.6, -maxSafeDrift, maxSafeDrift) + shakeY;

    const desiredZoom = this.getDesiredZoom();
    this.smoothZoom = Phaser.Math.Linear(this.smoothZoom, desiredZoom, Math.min(1, dt * 6.0));
    const baseDisp = diam * this.smoothZoom;

    // Subtle natural movement — ONLY freeze breathing/blinking on visual-mode ghosts!
    const isRigidGhost =
      this.scareActiveRunning ||
      anomaly === 'no_shadow' ||
      anomaly === 'split_mouth' ||
      anomaly === 'hollow_eyes' ||
      anomaly === 'head_tilt' ||
      anomaly === 'floating' ||
      anomaly === 'behind_figure' ||
      anomaly === 'creeping_closer' ||
      anomaly === 'blood_tint' ||
      (anomaly === 'morph_face' && this.snap.morphStage !== 'normal') ||
      (anomaly === 'second_peek' && this.snap.peekCount >= 2);

    // Subtle human breathing via micro vertical float (NO warping/stretching of face photo!)
    const breatheY = isRigidGhost ? 0 : Math.sin(tSec * 1.4) * 1.15;
    const personShiftX = isRigidGhost ? 0 : Math.sin(tSec * 0.8) * 1.5;

    // Center vertically slightly lower so head + shoes + floor shadow sit naturally inside the lens
    const cropShiftY = (SAFE_CROP_Y_OFFSET[character.id] ?? 0.015) * baseDisp;
    const vx = this.peepCenterX + camDriftX + personShiftX;
    const vy = this.peepCurrentY + camDriftY + breatheY - cropShiftY;

    this.visitorContainer.setPosition(vx, vy);
    // Keep visitorSprite 100% undistorted 1:1 square aspect ratio (subtle eerie tilt for non-silhouette head_tilt!)
    const headTiltAngle =
      !character.isSilhouette && anomaly === 'head_tilt'
        ? character.behindSide === 'left'
          ? -0.065
          : 0.065
        : 0;
    this.visitorContainer.setRotation(headTiltAngle);
    this.visitorSprite.setDisplaySize(baseDisp, baseDisp);

    // Handle silhouette visitors cleanly inside empty corridor backgrounds
    if (character.isSilhouette) {
      const step = anomaly === 'creeping_closer' ? Math.min(this.snap.creepStep, CREEP_SCALES.length - 1) : 0;
      if (step > this.shownCreepStep) this.triggerBlackoutBlink(140);
      this.shownCreepStep = step;
      this.drawSilhouetteVisitor(
        character,
        anomaly,
        baseDisp,
        breatheY,
        CREEP_SCALES[step],
        anomaly === 'second_peek' && this.snap.peekCount >= 2
      );
    } else {
      this.silhouetteGfx.clear();
    }

    // Handle nail monster rendering seamlessly inside sato_bg corridor
    const isMonster = Boolean(enc.isMonster);
    if (isMonster && this.monsterSprite.visible) {
      const mState: MonsterGazeState = this.scareActiveRunning
        ? 'staring'
        : this.snap.monsterState ?? 'patrol';
      const cropShiftBase = (SAFE_CROP_Y_OFFSET[character.id] ?? 0.044) * baseDisp;
      if (this.scareActiveRunning) {
        // Horrifying close-up lunge filling the peephole lens with nail-studded face
        const lungeSize = baseDisp * (0.98 + Math.min(0.65, (this.scareZoomMultiplier - 1) * 1.4));
        const faceOffsetY = 0.28 * lungeSize;
        const jx = (Math.random() - 0.5) * this.scareShakeIntensity * 1.8;
        const jy = (Math.random() - 0.5) * this.scareShakeIntensity * 1.8;
        this.monsterSprite
          .setDisplaySize(lungeSize, lungeSize)
          .setPosition(jx, cropShiftBase + faceOffsetY + jy)
          .setTint(0xd29c98)
          .setRotation((Math.random() - 0.5) * 0.05)
          .setFlipX(false);
        this.monsterShadow.setVisible(false);
        this.monsterEyeGlowL
          .setPosition(jx - lungeSize * 0.022, cropShiftBase + faceOffsetY - lungeSize * 0.27 + jy)
          .setSize(lungeSize * 0.016, lungeSize * 0.011)
          .setAlpha(0.75);
        this.monsterEyeGlowR
          .setPosition(jx + lungeSize * 0.022, cropShiftBase + faceOffsetY - lungeSize * 0.27 + jy)
          .setSize(lungeSize * 0.016, lungeSize * 0.011)
          .setAlpha(0.75);
      } else if (mState === 'staring') {
        const sSize = baseDisp * 0.78;
        const mx = (Math.random() - 0.5) * 3.5;
        const my = baseDisp * 0.08 + (Math.random() - 0.5) * 2.5;
        this.monsterSprite
          .setDisplaySize(sSize, sSize)
          .setPosition(mx, my + baseDisp * 0.14)
          .setTint(0xc88d8a)
          .setRotation(0)
          .setFlipX(false);
        this.monsterShadow
          .setVisible(true)
          .setPosition(0, my + sSize * 0.44 + baseDisp * 0.12)
          .setSize(sSize * 0.55, sSize * 0.12)
          .setAlpha(0.88);
        this.monsterEyeGlowL
          .setPosition(mx - sSize * 0.022, my + baseDisp * 0.14 - sSize * 0.278)
          .setSize(Math.max(4, sSize * 0.015), Math.max(3, sSize * 0.01))
          .setAlpha(0.68);
        this.monsterEyeGlowR
          .setPosition(mx + sSize * 0.022, my + baseDisp * 0.14 - sSize * 0.278)
          .setSize(Math.max(4, sSize * 0.015), Math.max(3, sSize * 0.01))
          .setAlpha(0.68);
      } else if (mState === 'warning') {
        const wSize = baseDisp * 0.56;
        const twitchX = Math.sin(tSec * 29) * 3.5;
        const feetLocalY = baseDisp * 0.295;
        this.monsterSprite
          .setDisplaySize(wSize, wSize)
          .setPosition(twitchX, feetLocalY - wSize * 0.45)
          .setTint(0xb59592)
          .setRotation(Math.sin(tSec * 16) * 0.025)
          .setFlipX(false);
        this.monsterShadow
          .setVisible(true)
          .setPosition(twitchX, feetLocalY - baseDisp * 0.004)
          .setSize(wSize * 0.48, wSize * 0.1)
          .setAlpha(0.84);
        this.monsterEyeGlowL.setAlpha(0.28).setPosition(
          twitchX - wSize * 0.022,
          feetLocalY - wSize * 0.728
        );
        this.monsterEyeGlowR.setAlpha(0.28).setPosition(
          twitchX + wSize * 0.022,
          feetLocalY - wSize * 0.728
        );
      } else {
        // Patrol state: hulking silently in cold green-grey shadow, slow heavy breathing
        const pSize = baseDisp * 0.49;
        const swayX = Math.sin(tSec * 0.7) * baseDisp * 0.026;
        const breath = Math.sin(tSec * 1.15) * baseDisp * 0.005;
        const feetLocalY = baseDisp * 0.28;
        this.monsterSprite
          .setDisplaySize(pSize, pSize * (1 + Math.sin(tSec * 1.15) * 0.012))
          .setPosition(swayX, feetLocalY - pSize * 0.45 + breath)
          .setTint(0x95a094)
          .setRotation(Math.sin(tSec * 0.55) * 0.018)
          .setFlipX(Math.sin(tSec * 0.25) > 0.65);
        this.monsterShadow
          .setVisible(true)
          .setPosition(swayX, feetLocalY)
          .setSize(pSize * 0.46, pSize * 0.095)
          .setAlpha(0.78);
        this.monsterEyeGlowL.setAlpha(0);
        this.monsterEyeGlowR.setAlpha(0);
      }
    }

    // Extra visual anomaly overlay for non-layered photographic visitors (6 new characters)
    this.behindGfx.clear();
    const hasOwnBehind =
      !isMonster &&
      !character.isSilhouette &&
      this.textures.exists(`${character.id}_behind`) &&
      !this.failedKeys.has(`${character.id}_behind`);
    // コードで描く仮の人影は使わない（専用画像がある人だけがこの異変になる）
    if (false as boolean && !hasOwnBehind) {
      const side = character.behindSide === 'left' ? -1 : 1;
      const sx = ((character.faceX / 100) - 0.5) * baseDisp + side * baseDisp * 0.068;
      const headY = ((character.faceY / 100) - 0.5) * baseDisp - baseDisp * 0.018;
      const feetY = ((character.feetY / 100) - 0.5) * baseDisp;
      this.behindGfx.fillStyle(0x060708, 0.78);
      this.behindGfx.fillEllipse(sx, headY, baseDisp * 0.056, baseDisp * 0.072);
      this.behindGfx.fillRoundedRect(
        sx - baseDisp * 0.044,
        headY + baseDisp * 0.036,
        baseDisp * 0.088,
        Math.max(20, feetY - headY - baseDisp * 0.05),
        baseDisp * 0.02
      );
    }

    if (this.floatPerson.visible) {
      if (anomaly === 'creeping_closer') {
        const step = Math.min(this.snap.creepStep, CREEP_SCALES.length - 1);
        const k = CREEP_SCALES[step];
        // 暗転の瞬間に一歩近づく
        if (step > this.shownCreepStep) this.triggerBlackoutBlink(140);
        this.shownCreepStep = step;
        const pos = PERSON_POS[character.id];
        const feetAfter = pos.feet + step * CREEP_DROP;
        let shift = (feetAfter - pos.feet) + (pos.feet - 512) * (1 - k);
        // 背の高い人は、近づいても頭がレンズの外に切れないように下げる（佐藤は調整済みのまま）
        if (step > 0 && character.id !== 'sato') {
          const viewTop =
            (0.5 + (SAFE_CROP_Y_OFFSET[character.id] ?? 0.015) - 0.5 / this.smoothZoom) * 1024;
          const headTop = 512 + (pos.top - 512) * k + shift;
          shift += Math.max(0, viewTop + 16 - headTop);
        }
        this.floatPerson
          .setDisplaySize(baseDisp * k, baseDisp * k)
          .setPosition(((pos.x - 512) / 1024) * baseDisp * (1 - k), (shift / 1024) * baseDisp);
      } else {
        this.floatPerson
          .setDisplaySize(baseDisp, baseDisp)
          .setPosition(0, anomaly === 'floating' ? -FLOAT_LIFT * baseDisp : 0);
      }
    }

    const toLocalX = (pct: number) => (pct / 100 - 0.5) * baseDisp;
    const toLocalY = (pct: number) => (pct / 100 - 0.5) * baseDisp;

    // Static floor shadow erasure lift (only visible on non-layered no_shadow anomaly)
    this.floorShadowLift
      .setPosition(toLocalX(character.faceX), toLocalY(character.feetY + 3.2))
      .setDisplaySize(
        baseDisp * ((character.shadowWidth + 12) / 100),
        baseDisp * ((character.shadowHeight + 6.5) / 100)
      );

    // Floating visual hint for new photographic characters without layered floating_bg
    if (!character.isSilhouette && anomaly === 'floating' && !this.floatPerson.visible) {
      this.floorShadowLift
        .setAlpha(0.75)
        .setPosition(toLocalX(character.faceX), toLocalY(character.feetY + 1.2))
        .setDisplaySize(baseDisp * (character.shadowWidth / 100), baseDisp * 0.032);
    }

    // ぼかしを重ねる仮の影消しは使わない
    this.floorShadowLift.setAlpha(0);

    // Hollow eyes & split mouth photographic darkness overlays (strictly on visual mode!)
    // 丸を重ねる仮の黒目は使わず、専用画像だけを使う
    const showHollowEyes =
      (false as boolean) &&
      !character.isSilhouette &&
      (anomaly === 'hollow_eyes' ||
        (anomaly === 'morph_face' && this.snap.morphStage === 'revealed') ||
        (anomaly === 'second_peek' && this.snap.peekCount >= 2));
    if (showHollowEyes) {
      const eSize = Math.max(4, baseDisp * (character.eyeSize / 100) * 1.15);
      this.hollowEyeLeft
        .setPosition(toLocalX(character.eyeLeftX), toLocalY(character.eyeY))
        .setSize(eSize, eSize * 0.92)
        .setAlpha(anomaly === 'hollow_eyes' ? 0.92 : 0.72);
      this.hollowEyeRight
        .setPosition(toLocalX(character.eyeRightX), toLocalY(character.eyeY))
        .setSize(eSize, eSize * 0.92)
        .setAlpha(anomaly === 'hollow_eyes' ? 0.92 : 0.72);
    } else {
      this.hollowEyeLeft.setAlpha(0);
      this.hollowEyeRight.setAlpha(0);
    }

    if ((false as boolean) && anomaly === 'split_mouth') {
      const mw = Math.max(8, baseDisp * (character.mouthWidth / 100) * 1.25);
      this.splitMouthGfx
        .setPosition(toLocalX(character.mouthX), toLocalY(character.mouthY))
        .setSize(mw, mw * 0.56)
        .setAlpha(0.92);
    } else {
      this.splitMouthGfx.setAlpha(0);
    }

    // Subtle brief analog noise burst during creeping_closer
    if (anomaly === 'creeping_closer' && !this.scareActiveRunning && !this.floatPerson.visible && !character.isSilhouette) {
      this.ambientNoiseTimer += dt;
      if (this.ambientNoiseTimer >= 3.2) {
        this.ambientNoiseTimer = 0;
        this.noiseBandTimer = 0.16;
        this.flickerAlpha = 0.28;
      }
    }

    // Subtle photographic brow shadow (NO painted blobs)
    this.browShade
      .setPosition(toLocalX(character.faceX), toLocalY(character.eyeY + 0.1))
      .setDisplaySize(baseDisp * 0.08, baseDisp * 0.028);

    // Subtle delicate blinking ONLY on living normal people & dialogue-only ghosts!
    const canBlink = !isMonster && !character.isSilhouette && !isRigidGhost && !this.scareActiveRunning;
    if (canBlink) {
      this.blinkTimer += dt;
      if (!this.isBlinkingNow && this.blinkTimer >= this.nextBlinkDelay) {
        this.isBlinkingNow = true;
        this.blinkTimer = 0;
      } else if (this.isBlinkingNow && this.blinkTimer >= 0.13) {
        this.isBlinkingNow = false;
        this.blinkTimer = 0;
        this.nextBlinkDelay = 3.4 + Math.random() * 3.8;
      }
      const bAlpha = this.isBlinkingNow ? 0.54 : 0;
      const eyeW = Math.max(4, baseDisp * (character.eyeSize / 100) * 0.85);
      const eyeH = Math.max(1.5, baseDisp * 0.0045);
      this.blinkLeft
        .setPosition(toLocalX(character.eyeLeftX), toLocalY(character.eyeY))
        .setSize(eyeW, eyeH)
        .setAlpha(bAlpha);
      this.blinkRight
        .setPosition(toLocalX(character.eyeRightX), toLocalY(character.eyeY))
        .setSize(eyeW, eyeH)
        .setAlpha(bAlpha);
    } else {
      this.blinkLeft.setAlpha(0);
      this.blinkRight.setAlpha(0);
    }

    // Realistic fluorescent light flicker simulation (NEVER triggered on dialogue-only ghosts!)
    this.flickerTimer += dt;
    this.tensionFlickerBoost = Math.max(0, this.tensionFlickerBoost - dt * 1.4);

    if (
      anomaly === 'blood_tint' ||
      (isMonster && this.snap.monsterState === 'warning') ||
      (isMonster && this.snap.monsterState === 'staring') ||
      this.tensionFlickerBoost > 0.1
    ) {
      if (this.flickerTimer > 0.08 + Math.random() * 0.18) {
        this.flickerTimer = 0;
        const dip = Math.random() < (isMonster ? 0.44 : 0.34);
        this.flickerAlpha = dip ? 0.3 + Math.random() * 0.3 : 0.03;
      }
    } else if (
      isMonster ||
      (anomaly === 'second_peek' && this.snap.peekCount >= 2) ||
      (anomaly === 'morph_face' && this.snap.morphStage !== 'normal')
    ) {
      if (this.flickerTimer > 0.16 + Math.random() * 0.36) {
        this.flickerTimer = 0;
        this.flickerAlpha = Math.random() < 0.28 ? 0.24 : 0.06;
      }
    } else {
      if (this.flickerTimer > 0.4 + Math.random() * 1.4) {
        this.flickerTimer = 0;
        this.flickerAlpha = Math.random() < 0.08 ? 0.11 : 0.015;
      }
    }

    const bloodAlpha =
      this.scareActiveRunning && isMonster
        ? 0.28 + Math.sin(tSec * 14) * 0.08
        : isMonster && this.snap.monsterState === 'staring'
        ? 0.32 + Math.sin(tSec * 6) * 0.08
        : isMonster && this.snap.monsterState === 'warning'
        ? 0.14 + Math.sin(tSec * 10) * 0.05
        : anomaly === 'blood_tint' && !this.scareActiveRunning
        ? 0.22 + Math.sin(tSec * 2.4) * 0.06
        : 0;
    this.bloodTintRect.setAlpha(bloodAlpha);

    const baseDark = this.scareActiveRunning ? this.scareDarkness : this.flickerAlpha;
    this.corridorDarken.setAlpha(Math.min(0.68, baseDark));
    this.corridorLightBeam.setAlpha(Math.max(0.08, 0.52 - baseDark * 0.85));

    // Brief restrained horizontal analog noise band during tense moments
    if (this.noiseBandTimer > 0) {
      this.noiseBandTimer = Math.max(0, this.noiseBandTimer - dt);
      this.noiseBand
        .setAlpha(0.28 + Math.random() * 0.2)
        .setPosition(
          this.peepCenterX,
          this.peepCurrentY + (Math.random() - 0.5) * r * 1.4
        )
        .setDisplaySize(diam * 1.04, 18 + Math.random() * 20);
    } else {
      this.noiseBand.setAlpha(0);
    }

    // Air dust motes drifting lazily through overhead light
    const cx = this.peepCenterX;
    const cy = this.peepCurrentY;
    for (const d of this.hallwayDust) {
      d.sprite.x += d.vx * dt + Math.sin(tSec * 0.78 + d.phase) * 3 * dt;
      d.sprite.y += d.vy * dt;
      const dx = d.sprite.x - cx;
      const dy = d.sprite.y - cy;
      if (dx * dx + dy * dy > d.radiusLimit * d.radiusLimit) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * d.radiusLimit * 0.65;
        d.sprite.setPosition(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist);
      }
      d.sprite.setAlpha(
        d.baseAlpha * (0.55 + 0.45 * Math.sin(tSec * 2 + d.phase)) * (1 - baseDark * 0.6)
      );
    }

    // Subtle analog film grain shift
    this.grainFrameAccum += dt;
    if (this.grainFrameAccum >= 0.085) {
      this.grainFrameAccum = 0;
      this.grainTile.tilePositionX = Math.floor(Math.random() * 256);
      this.grainTile.tilePositionY = Math.floor(Math.random() * 256);
    }
  }

  public destroyScene(): void {
    this.clearScareTimers();
    this.scale.off('resize', this.handleResize, this);
  }
}

export class KnockPhaserEngine {
  private game: Phaser.Game | null = null;
  private scene: MainHorrorScene | null = null;
  private pendingSnapshot: EngineSnapshot = { ...DEFAULT_SNAPSHOT };

  constructor(container: HTMLElement) {
    // Guarantee only a single Phaser canvas ever mounts inside host container
    container.replaceChildren();
    const scene = new MainHorrorScene();
    this.scene = scene;

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: container.clientWidth || window.innerWidth,
      height: container.clientHeight || window.innerHeight,
      backgroundColor: '#030304',
      antialias: true,
      banner: false,
      audio: { noAudio: true },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });

    this.game.events.once('ready', () => {
      window.setTimeout(() => {
        this.scene?.applySnapshot(this.pendingSnapshot);
      }, 40);
    });
  }

  public updateState(snapshot: EngineSnapshot): void {
    this.pendingSnapshot = snapshot;
    try {
      this.scene?.applySnapshot(snapshot);
    } catch {
      // Scene still booting; pendingSnapshot applies on ready
    }
  }

  public triggerKnockImpact(): void {
    try {
      this.scene?.triggerKnockImpact();
    } catch {
      // Ignore
    }
  }

  public triggerTensionFlicker(): void {
    try {
      this.scene?.triggerTensionFlicker();
    } catch {
      // Ignore
    }
  }

  public triggerBlackoutBlink(durationMs = 115): void {
    try {
      this.scene?.triggerBlackoutBlink(durationMs);
    } catch {
      // Ignore
    }
  }

  public playCinematicScare(encounter: VisitorEncounter, onComplete: () => void): void {
    if (!this.scene) {
      window.setTimeout(onComplete, 900);
      return;
    }
    try {
      this.scene.playCinematicScare(encounter, onComplete);
    } catch {
      window.setTimeout(onComplete, 900);
    }
  }

  public destroy(): void {
    try {
      this.scene?.destroyScene();
      this.game?.destroy(true);
    } catch {
      // Ignore cleanup errors
    }
    this.scene = null;
    this.game = null;
  }
}
