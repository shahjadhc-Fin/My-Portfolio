import * as THREE from 'three';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROJECTS } from '../data/portfolioData';

gsap.registerPlugin(ScrollTrigger);

export interface PortfolioEngineCallbacks {
  onOpenProject: (idx: number) => void;
}

export interface PortfolioEngineHandle {
  scrollTo: (target: string | number) => void;
  stopScroll: () => void;
  startScroll: () => void;
  destroy: () => void;
}

interface WordmarkMetrics {
  fontSize: number;
  fontWeight: string;
  fontFamily: string;
  letterSpacingPx: number;
  x: number;
  y: number;
}

const WORDMARK_FONT_FAMILY = '"Plus Jakarta Sans", "Inter", sans-serif';
const WORDMARK_TEXT = 'shahjad';

/**
 * Single source-of-truth for Preloader, Hero, Scroll Flood, and Footer "shahjad".
 * Fits wordmark dynamically to EXACTLY 92% of viewport width (4% side margins),
 * centered vertically at ~51% viewport height in Hero.
 */
function getHeroWordmarkMetrics(
  width: number,
  height: number,
  measureCtx?: CanvasRenderingContext2D
): WordmarkMetrics {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const targetWidth = safeW * 0.92;
  const probeSize = 200;

  const ctx =
    measureCtx ||
    (document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D);

  ctx.save();
  ctx.font = `700 ${probeSize}px ${WORDMARK_FONT_FAMILY}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
      `${-0.045 * probeSize}px`;
  }
  const probeWidth = Math.max(1, ctx.measureText(WORDMARK_TEXT).width);
  ctx.restore();

  const fontSize = probeSize * (targetWidth / probeWidth);
  const letterSpacingPx = -0.045 * fontSize;

  return {
    fontSize,
    fontWeight: '700',
    fontFamily: WORDMARK_FONT_FAMILY,
    letterSpacingPx,
    x: safeW / 2,
    y: safeH * 0.51,
  };
}

function applyWordmarkFont(
  ctx: CanvasRenderingContext2D,
  metrics: WordmarkMetrics
) {
  ctx.font = `${metrics.fontWeight} ${metrics.fontSize}px ${metrics.fontFamily}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
      `${metrics.letterSpacingPx}px`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
}

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(edge1 - edge0, 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Organic sculpted paraboloid / umbrella jellyfish bell geometry
 * with ~28 subtle longitudinal radial ribs and gently fluted lower margin.
 */
function buildJellyBellGeometry(radSegs = 96, heightSegs = 44): THREE.BufferGeometry {
  const verts: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const thetaProfile = v * Math.PI * 0.56;
    const baseR =
      Math.sin(thetaProfile) * (1.0 + 0.08 * Math.pow(v, 2.2)) * (1.0 - 0.04 * Math.pow(v, 6.0));
    const baseY = Math.cos(thetaProfile) * 0.96 - 0.14;

    for (let ix = 0; ix <= radSegs; ix++) {
      const u = ix / radSegs;
      const phi = u * Math.PI * 2;
      const ribs = Math.cos(phi * 28) * 0.018 * Math.sin(v * Math.PI);
      const flute = Math.sin(phi * 14) * 0.038 * Math.pow(v, 3.0);
      const r = Math.max(0.002, baseR + ribs);
      const y = baseY + flute;

      verts.push(Math.cos(phi) * r, y, Math.sin(phi) * r);
      uvs.push(u, v);
    }
  }

  const rowStride = radSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radSegs; ix++) {
      const a = iy * rowStride + ix;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Crystal-clear frosted glass cylinder texture (aspect-matched 4096×256 for
 * radius=2.25, height=0.88 -> 2πr/h = 16.06 vs 16.00 = virtually 1:1 square pixels!).
 * - Very clear wall sheen (rgba(255,255,255,0.08))
 * - Crisp glossy bevel edge rims along top & bottom 3%
 * - Bold #000000 geometric sans-serif filling ~72% of cylinder height, NO bullet dots
 */
function makeCertCylinderTexture(text: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4096;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, c.width, c.height);

  // Nearly clear glass sheen so the bright pastel sky/blush bloom shines straight through
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.22)');
  grad.addColorStop(0.08, 'rgba(255,255,255,0.08)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  grad.addColorStop(0.92, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  // Glossy specular top & bottom bevel rim bands (~3% height each)
  const topRim = ctx.createLinearGradient(0, 0, 0, 10);
  topRim.addColorStop(0, 'rgba(255,255,255,0.92)');
  topRim.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  topRim.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = topRim;
  ctx.fillRect(0, 0, c.width, 10);

  const botRim = ctx.createLinearGradient(0, c.height - 10, 0, c.height);
  botRim.addColorStop(0, 'rgba(255,255,255,0)');
  botRim.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  botRim.addColorStop(1, 'rgba(255,255,255,0.92)');
  ctx.fillStyle = botRim;
  ctx.fillRect(0, c.height - 10, c.width, 10);

  // Bold #000000 geometric sans-serif filling ~72% of cylinder height, NO bullet dots
  ctx.fillStyle = '#000000';
  ctx.font = `700 184px ${WORDMARK_FONT_FAMILY}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '-5px';
  }
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const singleWidth = ctx.measureText(text).width;
  // Choose 1 or 2 repeats depending on text length so spacing is airy and never overlaps
  const repeats = singleWidth > 1800 ? 1 : 2;
  const slotWidth = c.width / repeats;
  const xPad = Math.max(80, (slotWidth - singleWidth) / 2);

  for (let r = 0; r < repeats; r++) {
    ctx.fillText(text, r * slotWidth + xPad, c.height / 2 + 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

const CERT_LABELS = [
  'Google Data Analytics',
  'BGCC Case Consilium Finalist',
  'Youth Parliament · 2nd Best',
  'Saarang IIT Madras · 2nd',
];
const CERT_RADIUS = 2.25;
const CERT_HEIGHT = 0.88;
const CERT_SPACING_Y = 1.82; // ~0.94 open gap between rings so 2.5-3 stay comfortably visible
const CERT_FOV = 38;
const CERT_CAM_Z = 10.6;

export function initPortfolioEngine(
  callbacks: PortfolioEngineCallbacks
): PortfolioEngineHandle {
  const isSoftwareGl = detectSoftwareWebGL();
  const DPR = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

  let disposed = false;
  const rafIds: number[] = [];
  const intervalIds: number[] = [];
  const timeoutIds: number[] = [];
  const cleanups: Array<() => void> = [];

  const trackTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutIds.push(id);
    return id;
  };

  /* ------------------------------------------------------------
     1. LENIS INERTIA SCROLL + ADAPTIVE CONTRAST + WORDMARK SYNC
     ------------------------------------------------------------ */
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.stop();

  const header = document.getElementById('siteHeader')!;
  const heroTrackEl = document.getElementById('hero-track')!;
  const heroEl = document.getElementById('hero')!;
  const heroGreetingEl = document.getElementById('heroGreeting')!;
  const heroPitchEl = document.querySelector('.hero-pitch') as HTMLElement;
  const heroScrollEl = document.getElementById('heroScrollBtn')!;
  const heroCanvas = document.getElementById('hero-webgl') as HTMLCanvasElement;
  const otherSectionEl = document.getElementById('other-projects')!;
  const featuredExpEl = document.getElementById('featured-experience')!;
  const certSectionEl = document.getElementById('certificates')!;
  const certWrapEl = document.querySelector('.cert-scene-wrap') as HTMLElement;
  const certStickyEl = document.querySelector('.cert-sticky') as HTMLElement;
  const certCanvas = document.getElementById('cert-webgl') as HTMLCanvasElement;
  const contactEl = document.getElementById('contact')!;
  const footerWordmarkEl = document.getElementById('footerWordmark')!;
  const tunnelSection = document.getElementById('projects-tunnel')!;
  const tunnelCanvas = document.getElementById('tunnel-webgl') as HTMLCanvasElement;
  const tunnelHudWrap = document.getElementById('tunnelHudClick')!;
  const tunnelHudTitle = document.getElementById('tunnelTitle')!;
  const tunnelHudSub = document.getElementById('tunnelSub')!;
  const tunnelHudCounter = document.getElementById('tunnelCounter')!;
  const sharedStarfieldCanvas = document.getElementById('shared-starfield') as HTMLCanvasElement;
  const jellyCanvas = document.getElementById('jellyfish-canvas') as HTMLCanvasElement;
  const cursorDot = document.getElementById('cursor-dot')!;
  const darkSplits = Array.from(document.querySelectorAll('.dark-split-section')) as HTMLElement[];

  // Sync Footer "shahjad" wordmark dynamically to EXACT 92% viewport width
  const syncFooterWordmark = () => {
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const m = getHeroWordmarkMetrics(vw, vh);
    footerWordmarkEl.style.fontSize = `${m.fontSize}px`;
    footerWordmarkEl.style.letterSpacing = `${m.letterSpacingPx}px`;
  };
  syncFooterWordmark();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!disposed) syncFooterWordmark();
    });
  }
  window.addEventListener('resize', syncFooterWordmark);
  cleanups.push(() => window.removeEventListener('resize', syncFooterWordmark));

  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;
  let floodProgress = 0;

  const computeFloodProgress = () => {
    const rect = heroTrackEl.getBoundingClientRect();
    const scrollable = Math.max(1, heroTrackEl.offsetHeight - window.innerHeight);
    return THREE.MathUtils.clamp(-rect.top / scrollable, 0, 1);
  };

  const updateAdaptiveContrast = () => {
    floodProgress = computeFloodProgress();
    const heroTrackR = heroTrackEl.getBoundingClientRect();
    const certR = certSectionEl.getBoundingClientRect();

    // Navbar flips #000000 -> #FFFFFF cleanly as flood covers upper viewport (~0.30)
    const onWhiteHero = heroTrackR.bottom > 64 && floodProgress < 0.30;
    if (onWhiteHero) {
      header.classList.remove('is-light');
    } else {
      header.classList.add('is-light');
    }

    // Cursor dot: subtle gray on light Hero / pastel Certificates, subtle white on dark
    const inCertTop = certR.top <= window.innerHeight * 0.5 && certR.bottom >= window.innerHeight * 0.5;
    const isLightSurface = onWhiteHero || inCertTop;
    if (isLightSurface) {
      cursorDot.classList.remove('is-light');
    } else {
      cursorDot.classList.add('is-light');
    }
  };

  lenis.on('scroll', () => {
    ScrollTrigger.update();
    updateAdaptiveContrast();
  });

  const gsapTick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(gsapTick);
  gsap.ticker.lagSmoothing(0);

  window.addEventListener('scroll', updateAdaptiveContrast, { passive: true });
  window.addEventListener('resize', updateAdaptiveContrast, { passive: true });
  updateAdaptiveContrast();

  /* ------------------------------------------------------------
     2. POINTER TRACKING (DISABLED ON HERO BRUSH UNTIL POST-REVEAL)
     ------------------------------------------------------------ */
  let preloaderDone = false;
  let hasPostRevealPointer = false;
  let clearHeroTrailRequested = true;

  const pointer = {
    x: window.innerWidth * 0.65,
    y: window.innerHeight * 0.35,
    nx: 0.65,
    ny: 0.65,
    active: false,
  };
  let dotX = pointer.x;
  let dotY = pointer.y;

  const setPointer = (clientX: number, clientY: number) => {
    pointer.x = clientX;
    pointer.y = clientY;
    pointer.nx = clientX / Math.max(window.innerWidth, 1);
    pointer.ny = 1.0 - clientY / Math.max(window.innerHeight, 1);
    if (!pointer.active) {
      dotX = clientX;
      dotY = clientY;
      cursorDot.style.opacity = '1';
    }
    pointer.active = true;
    if (preloaderDone) {
      hasPostRevealPointer = true;
    }
  };

  const onMouseMove = (e: MouseEvent) => setPointer(e.clientX, e.clientY);
  const onTouchMove = (e: TouchEvent) => {
    if (e.touches[0]) setPointer(e.touches[0].clientX, e.touches[0].clientY);
  };
  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  cleanups.push(() => {
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('touchmove', onTouchMove);
  });

  /* ------------------------------------------------------------
     3. GLOBAL MASTER 3D RENDERER:
        - JELLYFISH (~14-16% vw scale, renderOrder 2)
        - FRONT-HALF CERTIFICATES GLASS CYLINDERS (renderOrder 3)
        - NEAR-FIELD BOKEH STARS IN STARFIELD TUNNEL
     ------------------------------------------------------------ */
  const jellyRenderer = new THREE.WebGLRenderer({
    canvas: jellyCanvas,
    alpha: true,
    antialias: !isSoftwareGl,
  });
  jellyRenderer.outputColorSpace = THREE.SRGBColorSpace;
  jellyRenderer.autoClear = false;
  jellyRenderer.setPixelRatio(DPR);
  jellyRenderer.setSize(window.innerWidth, window.innerHeight);

  const jellyScene = new THREE.Scene();
  const JELLY_FOV = 42;
  const JELLY_CAM_Z = 12;
  const jellyCamera = new THREE.PerspectiveCamera(
    JELLY_FOV,
    window.innerWidth / Math.max(window.innerHeight, 1),
    0.1,
    100
  );
  jellyCamera.position.set(0, 0, JELLY_CAM_Z);

  const jellyGroup = new THREE.Group();
  jellyScene.add(jellyGroup);

  const bellGeo = buildJellyBellGeometry(96, 44);
  const bellMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uBgLightness: { value: 1.0 },
      uRevealAlpha: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying float vRadialRib;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        float phi = uv.x * 6.2831853;
        vRadialRib = 0.5 + 0.5 * cos(phi * 28.0);
        float skirt = smoothstep(0.45, 1.0, uv.y);
        p.xz *= 1.0 + sin(phi * 7.0 + uTime * 1.8) * 0.025 * skirt;
        p.y += sin(phi * 14.0 - uTime * 2.2) * 0.022 * skirt;

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uBgLightness;
      uniform float uRevealAlpha;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec2 vUv;
      varying float vRadialRib;

      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewDir);
        float ndotv = abs(dot(n, v));
        float fresnel = pow(1.0 - ndotv, 2.2);
        float ribLine = smoothstep(0.68, 1.0, vRadialRib) * 0.24 * smoothstep(0.10, 0.85, vUv.y);

        vec3 iceCyan     = vec3(0.545, 0.914, 1.000); // #8BE9FF
        vec3 lavender    = vec3(0.722, 0.659, 1.000); // #B8A8FF
        vec3 softMagenta = vec3(0.957, 0.604, 0.890); // #F49AE3
        vec3 peachGold   = vec3(1.000, 0.816, 0.651); // #FFD0A6

        float band = fract(vUv.x * 1.5 + fresnel * 0.85 + uTime * 0.06);
        vec3 filmCol = mix(iceCyan, lavender, smoothstep(0.0, 0.35, band));
        filmCol = mix(filmCol, softMagenta, smoothstep(0.32, 0.68, band));
        filmCol = mix(filmCol, peachGold, smoothstep(0.65, 0.95, band));
        filmCol = mix(filmCol, iceCyan, smoothstep(0.90, 1.0, band));

        float upperSpec = pow(max(0.0, dot(reflect(-normalize(vec3(0.35, 0.85, 0.55)), n), v)), 9.0);
        filmCol = mix(filmCol, peachGold, upperSpec * 0.72);
        filmCol += vec3(1.0, 0.98, 1.0) * ribLine * (0.4 + 0.6 * fresnel);

        vec3 lightModeTint = mix(filmCol * 0.84, vec3(0.45, 0.55, 0.92), fresnel * 0.14);
        vec3 finalCol = mix(filmCol, lightModeTint, uBgLightness * 0.62);

        float skirtGlow = smoothstep(0.78, 1.0, vUv.y) * 0.28;
        float rimFade = smoothstep(0.0, 0.04, 1.0 - vUv.y) * 0.35 + 0.65;
        float baseAlpha = 0.04 + fresnel * 0.64 + ribLine * 0.22 + skirtGlow * (0.5 + 0.5 * fresnel);
        float bgAlphaBoost = mix(0.84, 1.08, uBgLightness);
        float alpha = clamp(baseAlpha * bgAlphaBoost * rimFade, 0.0, 0.78) * uRevealAlpha;

        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  });
  const bellMesh = new THREE.Mesh(bellGeo, bellMat);
  bellMesh.renderOrder = 2;
  jellyGroup.add(bellMesh);

  const lipGeo = new THREE.TorusGeometry(0.955, 0.018, 10, 84);
  lipGeo.rotateX(Math.PI / 2);
  const lipMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uBgLightness: { value: 1.0 },
      uRevealAlpha: { value: 0.0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime;
      uniform float uBgLightness;
      uniform float uRevealAlpha;
      varying vec2 vUv;
      void main() {
        float w = 0.5 + 0.5 * sin(vUv.x * 6.2831 * 2.0 + uTime * 1.4);
        vec3 col = mix(vec3(0.545, 0.914, 1.0), vec3(0.957, 0.604, 0.89), w);
        col = mix(col, col * 0.78, uBgLightness * 0.45);
        gl_FragColor = vec4(col, 0.34 * uRevealAlpha);
      }
    `,
  });
  const lipMesh = new THREE.Mesh(lipGeo, lipMat);
  lipMesh.position.y = -0.32;
  lipMesh.renderOrder = 2;
  jellyGroup.add(lipMesh);

  // 6 Lacy Translucent Oral Arms
  const ORAL_COUNT = 6;
  const ORAL_SEGS = 20;
  const ORAL_COLS = 5;
  interface OralArm {
    geo: THREE.BufferGeometry;
    mat: THREE.ShaderMaterial;
    mesh: THREE.Mesh;
    angle: number;
    phase: number;
    anchorRad: number;
    length: number;
  }
  const oralArms: OralArm[] = [];

  for (let o = 0; o < ORAL_COUNT; o++) {
    const angle = (o / ORAL_COUNT) * Math.PI * 2 + 0.25;
    const anchorRad = 0.14 + (o % 2) * 0.09;
    const positions = new Float32Array(ORAL_SEGS * ORAL_COLS * 3);
    const uvs = new Float32Array(ORAL_SEGS * ORAL_COLS * 2);
    const indices: number[] = [];

    for (let s = 0; s < ORAL_SEGS; s++) {
      const v = s / (ORAL_SEGS - 1);
      for (let c = 0; c < ORAL_COLS; c++) {
        const idx = s * ORAL_COLS + c;
        uvs[idx * 2] = c / (ORAL_COLS - 1);
        uvs[idx * 2 + 1] = v;
      }
      if (s < ORAL_SEGS - 1) {
        for (let c = 0; c < ORAL_COLS - 1; c++) {
          const a = s * ORAL_COLS + c;
          const b = a + 1;
          const d = (s + 1) * ORAL_COLS + c;
          const e = d + 1;
          indices.push(a, d, b, b, d, e);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: o * 1.1 },
        uBgLightness: { value: 1.0 },
        uRevealAlpha: { value: 0.0 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uPhase;
        uniform float uBgLightness;
        uniform float uRevealAlpha;
        varying vec2 vUv;
        void main() {
          float edge = abs(vUv.x - 0.5) * 2.0;
          float lace = 0.65 + 0.35 * sin(vUv.x * 24.0 + sin(vUv.y * 12.0 - uTime * 1.6 + uPhase) * 2.2);
          float ruffleRim = smoothstep(0.55, 1.0, edge) * 0.6;
          float taper = (1.0 - smoothstep(0.32, 1.0, vUv.y)) * smoothstep(0.0, 0.08, vUv.y);

          vec3 pearl = vec3(0.95, 0.94, 1.0);
          vec3 paleViolet = vec3(0.75, 0.67, 1.0);
          vec3 col = mix(pearl, paleViolet, edge * 0.7 + 0.3 * sin(vUv.y * 6.0 - uTime));
          col = mix(col, col * 0.72, uBgLightness * 0.45);

          float alpha = (0.18 + ruffleRim * 0.22) * lace * taper * uRevealAlpha;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.30));
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;
    mesh.frustumCulled = false;
    jellyGroup.add(mesh);
    oralArms.push({
      geo,
      mat,
      mesh,
      angle,
      phase: o * 0.95,
      anchorRad,
      length: 2.35 + (o % 3) * 0.28,
    });
  }

  // 26 World-Space Verlet Filament Tentacles
  const TENTACLE_COUNT = 26;
  const TENTACLE_NODES = 16;

  interface VerletTentacle {
    nodes: THREE.Vector3[];
    prevNodes: THREE.Vector3[];
    anchorLocal: THREE.Vector3;
    segLen: number;
    phase: number;
    baseWidth: number;
    geo: THREE.BufferGeometry;
    mat: THREE.ShaderMaterial;
    mesh: THREE.Mesh;
  }

  const verletTentacles: VerletTentacle[] = [];
  const initJellyWorld = new THREE.Vector3(7.2, -3.2, 0);

  for (let i = 0; i < TENTACLE_COUNT; i++) {
    const angle = (i / TENTACLE_COUNT) * Math.PI * 2;
    const rad = 0.88 + (i % 3) * 0.045;
    const anchorLocal = new THREE.Vector3(Math.cos(angle) * rad, -0.28, Math.sin(angle) * rad);
    const totalLen = 2.9 + (i % 4) * 0.55;
    const segLen = totalLen / (TENTACLE_NODES - 1);

    const nodes: THREE.Vector3[] = [];
    const prevNodes: THREE.Vector3[] = [];
    for (let s = 0; s < TENTACLE_NODES; s++) {
      const p = new THREE.Vector3(
        initJellyWorld.x + anchorLocal.x,
        initJellyWorld.y + anchorLocal.y - s * segLen,
        initJellyWorld.z + anchorLocal.z
      );
      nodes.push(p);
      prevNodes.push(p.clone());
    }

    const positions = new Float32Array(TENTACLE_NODES * 2 * 3);
    const uvs = new Float32Array(TENTACLE_NODES * 2 * 2);
    const indices: number[] = [];

    for (let s = 0; s < TENTACLE_NODES; s++) {
      const v = s / (TENTACLE_NODES - 1);
      uvs[s * 4 + 0] = 0;
      uvs[s * 4 + 1] = v;
      uvs[s * 4 + 2] = 1;
      uvs[s * 4 + 3] = v;
      if (s < TENTACLE_NODES - 1) {
        const a = s * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTint: {
          value: new THREE.Color(
            i % 3 === 0 ? 0x9be7ff : i % 3 === 1 ? 0xc8b6ff : 0xf4b6e6
          ),
        },
        uBgLightness: { value: 1.0 },
        uRevealAlpha: { value: 0.0 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uTint;
        uniform float uBgLightness;
        uniform float uRevealAlpha;
        varying vec2 vUv;
        void main() {
          float edge = abs(vUv.x - 0.5) * 2.0;
          float softW = 1.0 - smoothstep(0.0, 1.0, edge);
          float taper = pow(1.0 - vUv.y, 1.45) * smoothstep(0.0, 0.05, vUv.y + 0.03);
          vec3 pearl = mix(vec3(0.96, 0.96, 1.0), uTint, 0.42 + 0.35 * vUv.y);
          pearl = mix(pearl, pearl * 0.68, uBgLightness * 0.48);
          float alpha = softW * taper * mix(0.46, 0.56, uBgLightness) * uRevealAlpha;
          gl_FragColor = vec4(pearl, alpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;
    mesh.frustumCulled = false;
    jellyScene.add(mesh);

    verletTentacles.push({
      nodes,
      prevNodes,
      anchorLocal,
      segLen,
      phase: i * 0.48,
      baseWidth: 0.022 + (i % 3) * 0.005,
      geo,
      mat,
      mesh,
    });
  }

  /* ------------------------------------------------------------
     4. CLEAR-GLASS CERTIFICATES CYLINDERS (5:1 ratio, 2.5-3 visible)
        Pass 1: BackSide (0.14 alpha slate-blue) behind jellyfish
        Pass 2: Jellyfish dives straight down center axis
        Pass 3: FrontSide (#000000 + glossy specular bevels) in front
     ------------------------------------------------------------ */
  const certFrontScene = new THREE.Scene();
  const certFrontCamera = new THREE.PerspectiveCamera(CERT_FOV, 16 / 9, 0.1, 100);
  certFrontCamera.position.set(0, 0.9, CERT_CAM_Z);

  const certBackRenderer = new THREE.WebGLRenderer({
    canvas: certCanvas,
    alpha: true,
    antialias: !isSoftwareGl,
  });
  certBackRenderer.outputColorSpace = THREE.SRGBColorSpace;
  certBackRenderer.setPixelRatio(DPR);
  certBackRenderer.setSize(window.innerWidth, window.innerHeight);
  certBackRenderer.setClearColor(0x000000, 0);

  const certBackScene = new THREE.Scene();
  const certBackCamera = new THREE.PerspectiveCamera(
    CERT_FOV,
    window.innerWidth / Math.max(window.innerHeight, 1),
    0.1,
    100
  );
  certBackCamera.position.set(0, 0.9, CERT_CAM_Z);

  const certMaxAniso = Math.min(
    certBackRenderer.capabilities.getMaxAnisotropy(),
    jellyRenderer.capabilities.getMaxAnisotropy()
  );
  const certGeo = new THREE.CylinderGeometry(
    CERT_RADIUS,
    CERT_RADIUS,
    CERT_HEIGHT,
    96,
    1,
    true
  );

  interface CertRingPair {
    backMesh: THREE.Mesh;
    frontMesh: THREE.Mesh;
    texBack: THREE.CanvasTexture;
    texFront: THREE.CanvasTexture;
    matBack: THREE.ShaderMaterial;
    matFront: THREE.ShaderMaterial;
  }

  // Center 4 rings vertically around y = 0 spaced 1.82 apart (+2.73, +0.91, -0.91, -2.73)
  const certRings: CertRingPair[] = CERT_LABELS.map((lbl, idx) => {
    const texBack = makeCertCylinderTexture(lbl, certMaxAniso);
    const texFront = makeCertCylinderTexture(lbl, certMaxAniso);

    // Back-half: faint reversed inner text (0.14 alpha, soft slate-blue tint) BEHIND jellyfish
    const matBack = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      uniforms: { uMap: { value: texBack } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D uMap;
        varying vec2 vUv;
        void main() {
          vec4 texel = texture2D(uMap, vUv);
          // Reversed slate-blue interior lettering + faint clear inner rim
          vec3 slateBlue = vec3(0.32, 0.40, 0.56);
          float isDarkText = 1.0 - smoothstep(0.15, 0.65, texel.r);
          vec3 col = mix(vec3(1.0), slateBlue, isDarkText);
          float rimLine = smoothstep(0.95, 1.0, abs(vUv.y - 0.5) * 2.0);
          float alpha = mix(texel.a * 0.14, 0.22, rimLine);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    // Front-half: crisp bold #000000 text + glossy glass edge rim IN FRONT OF jellyfish
    const matFront = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      uniforms: { uMap: { value: texFront } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D uMap;
        varying vec2 vUv;
        void main() {
          vec4 texel = texture2D(uMap, vUv);
          gl_FragColor = texel;
        }
      `,
    });

    const backMesh = new THREE.Mesh(certGeo, matBack);
    backMesh.position.y = 1.5 * CERT_SPACING_Y - idx * CERT_SPACING_Y;
    backMesh.rotation.x = 0.08;
    backMesh.rotation.z = idx % 2 === 0 ? 0.018 : -0.018;
    backMesh.renderOrder = 1;
    certBackScene.add(backMesh);

    const frontMesh = new THREE.Mesh(certGeo, matFront);
    frontMesh.position.copy(backMesh.position);
    frontMesh.rotation.copy(backMesh.rotation);
    frontMesh.renderOrder = 3;
    certFrontScene.add(frontMesh);

    return { backMesh, frontMesh, texBack, texFront, matBack, matFront };
  });

  // Span ~35-38% of viewport width on desktop while fitting cleanly on mobile
  const updateCertScale = () => {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const visW = 2 * CERT_CAM_Z * Math.tan(THREE.MathUtils.degToRad(CERT_FOV / 2)) * aspect;
    const targetDiam = Math.min(visW * 0.72, visW * (window.innerWidth < 768 ? 0.68 : 0.37));
    const s = targetDiam / (CERT_RADIUS * 2);
    certRings.forEach(({ backMesh, frontMesh }) => {
      backMesh.scale.setScalar(s);
      frontMesh.scale.setScalar(s);
    });
  };
  updateCertScale();

  /* ------------------------------------------------------------
     5. SINGLE UNIFIED CRISP PINPOINT STARFIELD (#shared-starfield)
        - Visible uninterrupted behind BOTH Hero cutouts & #projects-tunnel
        - Strict small pinpoint cap (zero large blurry white bokeh orbs)
     ------------------------------------------------------------ */
  let sharedTunnelTargetProg = 0;
  let sharedTunnelProg = 0;

  {
    const starRenderer = new THREE.WebGLRenderer({
      canvas: sharedStarfieldCanvas,
      antialias: !isSoftwareGl,
      alpha: false,
    });
    starRenderer.outputColorSpace = THREE.SRGBColorSpace;
    starRenderer.setClearColor(0x000000, 1);
    starRenderer.setPixelRatio(DPR);
    starRenderer.setSize(window.innerWidth, window.innerHeight);

    const starScene = new THREE.Scene();
    const starCamera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      200
    );
    starCamera.position.set(0, 0, 8.5);

    const STAR_COUNT = 1280;
    const starPos = new Float32Array(STAR_COUNT * 3);
    const starCol = new Float32Array(STAR_COUNT * 3);
    const starSize = new Float32Array(STAR_COUNT);
    const starAlpha = new Float32Array(STAR_COUNT);
    const starPhase = new Float32Array(STAR_COUNT);

    const cWhite = new THREE.Color(0xffffff);
    const cGold = new THREE.Color(0xffb866);
    const cBlue = new THREE.Color(0x7ec0ff);
    const cViolet = new THREE.Color(0xc4a5ff);

    for (let i = 0; i < STAR_COUNT; i++) {
      // Uniform distribution across full screen width/height & deep Z range
      starPos[i * 3] = (Math.random() - 0.5) * 130;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 80;
      starPos[i * 3 + 2] = -Math.random() * 132 + 12;

      const r = Math.random();
      const col = r < 0.62 ? cWhite : r < 0.80 ? cGold : r < 0.93 ? cBlue : cViolet;
      starCol[i * 3] = col.r;
      starCol[i * 3 + 1] = col.g;
      starCol[i * 3 + 2] = col.b;

      // Crisp, clearly visible stars with natural size variation (no blurry bokeh blobs)
      const isBrighter = Math.random() < 0.25;
      starSize[i] = isBrighter ? 4.3 + Math.random() * 2.4 : 2.9 + Math.random() * 1.7;
      starAlpha[i] = isBrighter ? 0.88 + Math.random() * 0.12 : 0.68 + Math.random() * 0.26;
      starPhase[i] = Math.random() * Math.PI * 2;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
    starGeo.setAttribute('aAlpha', new THREE.BufferAttribute(starAlpha, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));

    const starMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uZOffset: { value: 0 },
        uDpr: { value: DPR },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        attribute float aPhase;
        uniform float uTime;
        uniform float uZOffset;
        uniform float uDpr;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vNearFade;
        varying float vFarFade;
        void main() {
          vColor = aColor;
          vec3 p = position;
          p.z = mod(p.z + uZOffset + 120.0, 132.0) - 120.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vNearFade = smoothstep(6.0, 20.0, -mv.z);
          vFarFade = 1.0 - smoothstep(105.0, 134.0, -mv.z);
          float twinkle = 0.84 + 0.16 * sin(uTime * 1.6 + aPhase);
          vAlpha = aAlpha * twinkle;
          gl_PointSize = clamp(aSize * (40.0 / max(-mv.z, 14.0)) * uDpr, 2.5 * uDpr, 7.6 * uDpr);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        varying float vNearFade;
        varying float vFarFade;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float disc = smoothstep(0.5, 0.22, d);
          float alpha = disc * vAlpha * vNearFade * vFarFade;
          if (alpha < 0.01) discard;
          vec3 col = mix(vColor, vec3(1.0), smoothstep(0.24, 0.03, d) * 0.28);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    starScene.add(new THREE.Points(starGeo, starMat));

    const onStarResize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      starCamera.aspect = w / h;
      starCamera.updateProjectionMatrix();
      starRenderer.setPixelRatio(DPR);
      starRenderer.setSize(w, h);
      starMat.uniforms.uDpr.value = DPR;
    };
    window.addEventListener('resize', onStarResize);

    const renderSharedStars = (now: number) => {
      if (disposed) return;
      const tunnelR = tunnelSection.getBoundingClientRect();
      const visible = tunnelR.bottom > 0;
      sharedStarfieldCanvas.style.opacity = visible ? '1' : '0';

      if (visible) {
        const t = now * 0.001;
        sharedTunnelProg += (sharedTunnelTargetProg - sharedTunnelProg) * 0.08;
        starMat.uniforms.uTime.value = t;
        starMat.uniforms.uZOffset.value = t * 1.0 + sharedTunnelProg * 28.0;

        const targetX = THREE.MathUtils.clamp((pointer.nx - 0.5) * 0.7, -0.35, 0.35);
        const targetY = THREE.MathUtils.clamp((pointer.ny - 0.5) * 0.7, -0.35, 0.35);
        starCamera.position.x += (targetX - starCamera.position.x) * 0.05;
        starCamera.position.y += (targetY - starCamera.position.y) * 0.05;
        starCamera.lookAt(0, 0, -10);

        starRenderer.render(starScene, starCamera);
      }

      rafIds.push(requestAnimationFrame(renderSharedStars));
    };
    rafIds.push(requestAnimationFrame(renderSharedStars));

    cleanups.push(() => {
      window.removeEventListener('resize', onStarResize);
      starGeo.dispose();
      starMat.dispose();
      starRenderer.dispose();
    });
  }

  /* ------------------------------------------------------------
     6. 5-STAGE CONTINUOUS PRELOADER (~5.5s, rAF delta-time)
        0→45% Matrix · 45→53% Diagonal Greeting Glide ·
        53→85% L→R Plasma Spotlight · 85→98% TV Static→Vector ·
        98→100% Zero-pop handoff + jellyfish rise from bottom-right
     ------------------------------------------------------------ */
  let jellyfishRevealTarget = 0;

  {
    const preEl = document.getElementById('preloader')!;
    const canvas = document.getElementById('preloader-canvas') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    const greetingEl = document.getElementById('preloader-greeting')!;
    const pctEl = document.getElementById('preloader-pct')!;

    const greetings = [
      'Hi', 'नमस्ते', 'নমস্কার', 'Привет', 'こんにちは', 'Hallo',
      'Merhaba', 'Γεια', 'مرحبا', 'Bonjour', 'Olá', 'Ciao',
      '你好', 'வணக்கம்', 'สวัสดี', '안녕하세요',
    ];

    const maskCanvas = document.createElement('canvas');
    const mCtx = maskCanvas.getContext('2d')!;
    const plasmaCanvas = document.createElement('canvas');
    const pCtx = plasmaCanvas.getContext('2d')!;
    let maskData: Uint8ClampedArray | null = null;
    let cssW = window.innerWidth;
    let cssH = window.innerHeight;
    let preMetrics = getHeroWordmarkMetrics(cssW, cssH, mCtx);

    const resizePre = () => {
      cssW = Math.max(1, heroEl.clientWidth || window.innerWidth);
      cssH = Math.max(1, heroEl.clientHeight || window.innerHeight);

      canvas.width = Math.max(1, Math.floor(cssW * DPR));
      canvas.height = Math.max(1, Math.floor(cssH * DPR));
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

      maskCanvas.width = Math.max(1, Math.floor(cssW));
      maskCanvas.height = Math.max(1, Math.floor(cssH));
      preMetrics = getHeroWordmarkMetrics(cssW, cssH, mCtx);

      mCtx.setTransform(1, 0, 0, 1, 0, 0);
      mCtx.fillStyle = '#000000';
      mCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
      mCtx.fillStyle = '#FFFFFF';
      applyWordmarkFont(mCtx, preMetrics);
      mCtx.fillText(WORDMARK_TEXT, preMetrics.x, preMetrics.y);
      maskData = mCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;

      plasmaCanvas.width = Math.max(1, Math.floor(cssW * DPR));
      plasmaCanvas.height = Math.max(1, Math.floor(cssH * DPR));
      pCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    };
    resizePre();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed && !preloaderDone) resizePre();
      });
    }
    window.addEventListener('resize', resizePre);
    cleanups.push(() => window.removeEventListener('resize', resizePre));

    const totalMs = 5500;
    const startTime = performance.now();
    let lastGreetSwap = 0;
    let gIndex = 0;
    let handoffStarted = false;

    const plasmaColor = (x: number, y: number, t: number) => {
      const v =
        Math.sin(x * 0.012 + t * 2.1) +
        Math.cos(y * 0.015 - t * 1.7) +
        Math.sin((x + y) * 0.007 + t);
      const r = Math.floor(128 + 127 * Math.sin(v * 1.4 + 0.0));
      const g = Math.floor(128 + 127 * Math.sin(v * 1.4 + 2.1));
      const b = Math.floor(128 + 127 * Math.sin(v * 1.4 + 4.2));
      return `rgb(${r},${g},${b})`;
    };

    const drawVectorSwirlWordmark = (t: number, blackAlpha: number) => {
      pCtx.globalCompositeOperation = 'source-over';
      pCtx.clearRect(0, 0, cssW, cssH);
      pCtx.fillStyle = '#FFFFFF';
      applyWordmarkFont(pCtx, preMetrics);
      pCtx.fillText(WORDMARK_TEXT, preMetrics.x, preMetrics.y);

      pCtx.globalCompositeOperation = 'source-in';
      const grad = pCtx.createLinearGradient(
        cssW * (0.04 + Math.sin(t * 0.9) * 0.08),
        cssH * 0.25,
        cssW * (0.96 + Math.cos(t * 0.7) * 0.08),
        cssH * 0.75
      );
      for (let i = 0; i <= 6; i++) {
        const frac = i / 6;
        grad.addColorStop(
          frac,
          plasmaColor(frac * cssW * 0.9, cssH * 0.5 + Math.sin(t + frac * 5) * 140, t)
        );
      }
      pCtx.fillStyle = grad;
      pCtx.fillRect(0, 0, cssW, cssH);
      pCtx.globalCompositeOperation = 'source-over';

      ctx.drawImage(plasmaCanvas, 0, 0, cssW, cssH);
      if (blackAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = blackAlpha;
        ctx.fillStyle = '#000000';
        applyWordmarkFont(ctx, preMetrics);
        ctx.fillText(WORDMARK_TEXT, preMetrics.x, preMetrics.y);
        ctx.restore();
      }
    };

    const frame = (now: number) => {
      if (disposed) return;
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / totalMs);
      const pct = Math.min(100, Math.floor(p * 100));
      const t = elapsed * 0.001;
      pctEl.textContent = `${pct}%`;

      if (now - lastGreetSwap > 380 && p < 0.97) {
        gIndex = (gIndex + 1) % greetings.length;
        greetingEl.textContent = greetings[gIndex];
        heroGreetingEl.textContent = greetings[gIndex];
        lastGreetSwap = now;
      }

      // Compute exact Hero greeting target position for diagonal glide (45% -> 53%)
      const heroGRect = heroGreetingEl.getBoundingClientRect();
      const targetLeft = heroGRect.width > 0 ? heroGRect.left : Math.max(20, Math.min(52, cssW * 0.033));
      const targetBottomY = heroGRect.height > 0 ? heroGRect.bottom : cssH - 80;

      const baseFontPx = 104;
      const targetScale = 15 / baseFontPx;
      const centerW = greetingEl.offsetWidth || 160;
      const centerH = greetingEl.offsetHeight || baseFontPx;
      const startX = cssW * 0.5 - centerW * 0.5;
      const startY = cssH * 0.5 + centerH * 0.34; // bottom baseline anchored around center

      if (p < 0.45) {
        greetingEl.classList.remove('is-docked');
        greetingEl.style.transform = `translate3d(${startX}px, ${startY - baseFontPx}px, 0) scale(1)`;
      } else if (p < 0.53) {
        const gProg = easeInOutCubic((p - 0.45) / 0.08);
        const curX = THREE.MathUtils.lerp(startX, targetLeft, gProg);
        const curY = THREE.MathUtils.lerp(startY, targetBottomY, gProg);
        const curS = THREE.MathUtils.lerp(1, targetScale, gProg);
        greetingEl.style.transform = `translate3d(${curX}px, ${curY - baseFontPx}px, 0) scale(${curS})`;
        if (gProg > 0.85) greetingEl.classList.add('is-docked');
      } else {
        greetingEl.classList.add('is-docked');
        greetingEl.style.transform = `translate3d(${targetLeft}px, ${targetBottomY - baseFontPx}px, 0) scale(${targetScale})`;
      }

      // Smooth greeting color lift from #FFFFFF -> #333333 during 90% -> 94%
      if (p >= 0.90) {
        const lift = smoothstep(0.90, 0.94, p);
        const c = Math.round(THREE.MathUtils.lerp(255, 51, lift));
        greetingEl.style.color = `rgb(${c},${c},${c})`;
      } else {
        greetingEl.style.color = '#FFFFFF';
      }

      // 1. Background: 0-85% black matrix (tightening denser grain after 53%), 85-90% TV static, 90-94% lift to #FFFFFF
      if (p < 0.85) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, cssW, cssH);

        const densityBase = p < 0.45 ? 0.055 : 0.09 + ((p - 0.45) / 0.40) * 0.24;
        const cell = p < 0.53 ? 12 : Math.max(5, Math.round(12 - ((p - 0.53) / 0.32) * 7));
        for (let y = 0; y < cssH; y += cell) {
          for (let x = 0; x < cssW; x += cell) {
            if (Math.random() < densityBase) {
              const lum = Math.floor(38 + Math.random() * 170);
              ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
              ctx.fillRect(x, y, cell - 1, cell - 1);
            }
          }
        }
      } else if (p < 0.90) {
        // High-contrast monochrome TV static flash (~88%)
        const staticP = (p - 0.85) / 0.05;
        const bgLum = Math.round(staticP * 190);
        ctx.fillStyle = `rgb(${bgLum},${bgLum},${bgLum})`;
        ctx.fillRect(0, 0, cssW, cssH);

        const dots = Math.floor(950 + staticP * 600);
        for (let i = 0; i < dots; i++) {
          const rx = Math.random() * cssW;
          const ry = Math.random() * cssH;
          const v = Math.random() > 0.5 ? 255 : Math.floor(Math.random() * 90);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(rx, ry, 7, 7);
        }
        if (p >= 0.875) {
          pctEl.classList.add('pill-black');
        }
      } else {
        // 90% -> 94%: Off-white paper grain (#F6F6F6) -> crisp #FFFFFF
        const lift = smoothstep(0.90, 0.94, p);
        const lum = Math.round(THREE.MathUtils.lerp(220, 255, lift));
        ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
        ctx.fillRect(0, 0, cssW, cssH);

        const grainAlpha = 1.0 - lift;
        if (grainAlpha > 0.02) {
          const grainCount = Math.floor(grainAlpha * 420);
          for (let i = 0; i < grainCount; i++) {
            const rx = Math.random() * cssW;
            const ry = Math.random() * cssH;
            const v = Math.floor(195 + Math.random() * 60);
            ctx.fillStyle = `rgba(${v},${v},${v},${grainAlpha * 0.55})`;
            ctx.fillRect(rx, ry, 6, 6);
          }
        }
        pctEl.classList.add('pill-black');
      }

      // 2. Wordmark Left-to-Right Plasma Spotlight Reveal (53% -> 85%) -> Crisp Vector (90% -> 98%)
      if (p >= 0.53 && p < 0.85 && maskData) {
        const stage = (p - 0.53) / 0.32;
        const easeOut = 1 - Math.pow(1 - stage, 3);
        // Sweeping left-to-right spotlight: sh -> ahj -> ad -> full wordmark glowing
        const sweepEdge = cssW * (0.04 + smoothstep(0.0, 0.72, stage) * 1.15);
        const block = Math.max(1.5, 20 - easeOut * 18.5);
        const step = Math.max(2, Math.round(block));

        if (step <= 3) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, sweepEdge, cssH);
          ctx.clip();
          drawVectorSwirlWordmark(t, 0);
          ctx.restore();
        }

        const gap = step > 4 ? 1 : 0;
        const maxX = Math.min(maskCanvas.width, Math.ceil(sweepEdge + 120));
        for (let y = 0; y < maskCanvas.height; y += step) {
          for (let x = 0; x < maxX; x += step) {
            const idx = (y * maskCanvas.width + x) * 4;
            if (maskData[idx] > 128) {
              const dist = x - sweepEdge;
              if (dist < 0) {
                ctx.fillStyle = plasmaColor(x, y, t);
                ctx.fillRect(x, y, step - gap, step - gap);
              } else if (dist < 90) {
                // Soft flickering spotlight lead edge
                if (Math.random() < 1 - dist / 90) {
                  ctx.fillStyle = plasmaColor(x, y, t);
                  ctx.fillRect(x, y, step, step);
                }
              }
            }
          }
        }
      } else if (p >= 0.85 && p < 0.94) {
        // Razor-sharp vector plasma with ZERO speckles
        drawVectorSwirlWordmark(t, 0);
      } else if (p >= 0.94) {
        // Smooth crossfade plasma -> pure #000000
        const blackAlpha = smoothstep(0.94, 0.98, p);
        drawVectorSwirlWordmark(t, blackAlpha);
      }

      // 3. 98% -> 100%: Seamless zero-pop handoff + Jellyfish rises from bottom-right
      if (p >= 0.98 && !handoffStarted) {
        handoffStarted = true;
        pctEl.classList.add('fade-out');

        trackTimeout(() => {
          if (disposed) return;
          clearHeroTrailRequested = true;
          heroGreetingEl.textContent = greetingEl.textContent;
          heroGreetingEl.classList.add('is-revealed');
          greetingEl.style.opacity = '0';

          preEl.classList.add('hidden');
          header.classList.add('is-revealed');
          heroPitchEl.classList.add('is-revealed');
          heroScrollEl.classList.add('is-revealed');
          jellyfishRevealTarget = 1.0;
          updateAdaptiveContrast();
        }, 110);

        trackTimeout(() => {
          if (disposed) return;
          preloaderDone = true;
          document.documentElement.classList.remove('locked');
          document.body.classList.remove('locked');
          lenis.start();
          ScrollTrigger.refresh();
          updateAdaptiveContrast();
        }, 380);
      }

      if (p < 1) {
        rafIds.push(requestAnimationFrame(frame));
      }
    };

    rafIds.push(requestAnimationFrame(frame));
  }

  /* ------------------------------------------------------------
     7. HERO SHARP GLOSSY METABALL BRUSH + REVERSIBLE SCROLL FLOOD
        - smoothstep(0.47, 0.51, field) sharp glossy liquid edge
        - Inner meniscus rim glow smoothstep(0.49, 0.62, field)
        - 8 organic expanding starfield metaball blobs driven by scroll
        - Ignites full iridescent plasma wordmark -> fades into Starfield
     ------------------------------------------------------------ */
  {
    const renderer = new THREE.WebGLRenderer({
      canvas: heroCanvas,
      alpha: true,
      premultipliedAlpha: false,
      antialias: !isSoftwareGl,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(DPR);
    renderer.setSize(heroEl.clientWidth, heroEl.clientHeight);

    const gl = renderer.getContext();
    const supportsHalfFloatLinear =
      renderer.capabilities.isWebGL2 &&
      Boolean(
        gl.getExtension('EXT_color_buffer_float') ||
          gl.getExtension('EXT_color_buffer_half_float')
      );
    const rtType = supportsHalfFloatLinear ? THREE.HalfFloatType : THREE.UnsignedByteType;

    const scene = new THREE.Scene();
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const textCanvas = document.createElement('canvas');
    const tCtx = textCanvas.getContext('2d')!;
    const textTex = new THREE.CanvasTexture(textCanvas);
    textTex.minFilter = THREE.LinearFilter;
    textTex.magFilter = THREE.LinearFilter;

    let rtA = new THREE.WebGLRenderTarget(512, 512, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      type: rtType,
      depthBuffer: false,
      stencilBuffer: false,
    });
    let rtB = rtA.clone();

    const clearTrailBuffers = () => {
      const prevTarget = renderer.getRenderTarget();
      const prevClear = renderer.getClearColor(new THREE.Color());
      const prevAlpha = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(rtA);
      renderer.clear(true, false, false);
      renderer.setRenderTarget(rtB);
      renderer.clear(true, false, false);
      renderer.setRenderTarget(prevTarget);
      renderer.setClearColor(prevClear, prevAlpha);
    };
    clearTrailBuffers();

    const fboMat = new THREE.ShaderMaterial({
      uniforms: {
        uPrev: { value: null },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uPrevMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uSpeed: { value: 0 },
        uPainting: { value: 0 },
        uAspect: { value: heroEl.clientWidth / Math.max(heroEl.clientHeight, 1) },
        uDecay: { value: rtType === THREE.HalfFloatType ? 0.985 : 0.97 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D uPrev;
        uniform vec2 uMouse;
        uniform vec2 uPrevMouse;
        uniform float uSpeed;
        uniform float uPainting;
        uniform float uAspect;
        uniform float uDecay;
        varying vec2 vUv;

        float distToSegment(vec2 p, vec2 a, vec2 b) {
          vec2 pa = p - a, ba = b - a;
          float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);
          return length(pa - ba * h);
        }

        void main() {
          vec2 off = vec2(1.0 / 512.0) * 1.45;
          float prev = texture2D(uPrev, vUv).r * 0.52;
          prev += texture2D(uPrev, vUv + vec2(off.x, 0.0)).r * 0.12;
          prev += texture2D(uPrev, vUv - vec2(off.x, 0.0)).r * 0.12;
          prev += texture2D(uPrev, vUv + vec2(0.0, off.y)).r * 0.12;
          prev += texture2D(uPrev, vUv - vec2(0.0, off.y)).r * 0.12;
          prev *= uDecay;

          vec2 p = vec2(vUv.x * uAspect, vUv.y);
          vec2 m1 = vec2(uMouse.x * uAspect, uMouse.y);
          vec2 m2 = vec2(uPrevMouse.x * uAspect, uPrevMouse.y);

          float d = distToSegment(p, m1, m2);
          float radius = 0.092 + min(0.068, uSpeed * 1.8);
          float radial = smoothstep(radius, 0.0, d);
          float brush = pow(radial, 1.25) * (0.42 + min(0.58, uSpeed * 9.0)) * uPainting;

          // Keep clean away from bottom-left bio zone when resting
          float bioSafe = 1.0 - (1.0 - smoothstep(0.0, 0.34, vUv.x)) * (1.0 - smoothstep(0.0, 0.22, vUv.y));
          float val = clamp(max(prev, prev * 0.68 + brush) * mix(0.28, 1.0, bioSafe), 0.0, 1.0);
          gl_FragColor = vec4(val, val, val, 1.0);
        }
      `,
    });

    const displayMat = new THREE.ShaderMaterial({
      uniforms: {
        uTrail: { value: null },
        uTextMask: { value: textTex },
        uTime: { value: 0 },
        uFloodProg: { value: 0 },
        uRes: { value: new THREE.Vector2(heroEl.clientWidth, heroEl.clientHeight) },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D uTrail;
        uniform sampler2D uTextMask;
        uniform float uTime;
        uniform float uFloodProg;
        uniform vec2 uRes;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.02;
            a *= 0.5;
          }
          return v;
        }

        // Domain-warped 2D oil-slick thermal plasma palette
        vec3 thermalPlasma(vec2 uv) {
          vec2 p = uv * vec2(uRes.x / max(uRes.y, 1.0), 1.0) * 2.9;
          vec2 q = vec2(
            fbm(p + vec2(0.0, 0.0) + uTime * 0.22),
            fbm(p + vec2(5.2, 1.3) - uTime * 0.18)
          );
          vec2 r = vec2(
            fbm(p + 3.2 * q + vec2(1.7, 9.2) + uTime * 0.28),
            fbm(p + 3.2 * q + vec2(8.3, 2.8) - uTime * 0.24)
          );
          float f = fbm(p + 2.6 * r);
          float swirl = sin(f * 8.0 + r.x * 4.0 + uTime * 0.6) * 0.5 + 0.5;

          vec3 cobalt   = vec3(0.114, 0.306, 0.847); // #1D4ED8
          vec3 cyan     = vec3(0.133, 0.827, 0.933); // #22D3EE
          vec3 magenta  = vec3(0.925, 0.282, 0.600); // #EC4899
          vec3 orange   = vec3(0.976, 0.451, 0.086); // #F97316
          vec3 lumYel   = vec3(1.000, 0.960, 0.720);

          vec3 col = mix(cobalt, cyan, smoothstep(0.10, 0.34, f));
          col = mix(col, magenta, smoothstep(0.32, 0.56, f));
          col = mix(col, orange, smoothstep(0.54, 0.76, f));
          col = mix(col, lumYel, smoothstep(0.74, 0.96, f));
          col = mix(col, cyan, pow(swirl, 3.0) * 0.38);
          return col * 1.18;
        }

        // 8 organic expanding starfield metaball blobs for scroll flood (0.0 -> 0.55)
        float floodMetaballs(vec2 uv, float p) {
          if (p <= 0.001) return 0.0;
          float asp = uRes.x / max(uRes.y, 1.0);
          vec2 pos = vec2(uv.x * asp, uv.y);
          float grow = smoothstep(0.0, 0.55, p);
          float sum = 0.0;

          vec2 c[8];
          c[0] = vec2(0.22 * asp, 0.78);
          c[1] = vec2(0.78 * asp, 0.72);
          c[2] = vec2(0.50 * asp, 0.48);
          c[3] = vec2(0.16 * asp, 0.24);
          c[4] = vec2(0.84 * asp, 0.22);
          c[5] = vec2(0.42 * asp, 0.88);
          c[6] = vec2(0.62 * asp, 0.14);
          c[7] = vec2(0.06 * asp, 0.52);

          for (int i = 0; i < 8; i++) {
            float delay = float(i) * 0.032;
            float bp = clamp((grow - delay) / 0.72, 0.0, 1.0);
            float rad = bp * bp * (0.34 + 0.06 * float(i % 3)) * asp;
            float wobble = (fbm(uv * 5.0 + float(i) * 3.1 + uTime * 0.15) - 0.5) * 0.12;
            float d = max(0.04, length(pos - c[i]) + wobble);
            sum += (rad * rad) / (d * d);
          }
          return clamp(sum * 0.42 + smoothstep(0.42, 0.56, p) * 0.8, 0.0, 1.0);
        }

        void main() {
          float letterMask = texture2D(uTextMask, vUv).r;
          float trailRaw = texture2D(uTrail, vUv).r;
          float wobble = (fbm(vUv * 8.0 + vec2(uTime * 0.24, -uTime * 0.2)) - 0.5) * 0.14;

          float brushField = trailRaw * 1.18 + wobble * smoothstep(0.08, 0.45, trailRaw);
          float floodField = floodMetaballs(vUv, uFloodProg);
          float field = max(brushField, floodField);

          // Sharp glossy metaball threshold (NO dusty gray halo!)
          float blobMask = smoothstep(0.47, 0.51, field);
          // Bright luminous meniscus rim tracing blob inner boundary over letters
          float meniscus = smoothstep(0.49, 0.62, field) * (1.0 - smoothstep(0.62, 0.80, field));

          vec3 baseColor = mix(vec3(1.0), vec3(0.0), letterMask);

          // Ignite all of "shahjad" as floating plasma nebula during flood (0.0 -> 0.55) then fade (0.55 -> 1.0)
          float wordFade = 1.0 - smoothstep(0.55, 0.96, uFloodProg);
          vec3 plasma = thermalPlasma(vUv) + vec3(1.0, 0.96, 0.85) * meniscus * 0.88;
          float revAlpha = clamp(letterMask * wordFade, 0.0, 1.0);

          // Transparent cutout (alpha=0) reveals unified #shared-starfield straight through
          float outAlpha = mix(1.0, revAlpha, blobMask);
          vec3 outRgb = mix(baseColor, plasma, blobMask);
          gl_FragColor = vec4(outRgb, outAlpha);
        }
      `,
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quad = new THREE.Mesh(quadGeo, fboMat);
    scene.add(quad);

    const prevMouse = new THREE.Vector2(0.5, 0.5);
    const heroMouse = new THREE.Vector2(0.5, 0.5);
    let heroMouseSeeded = false;

    const rebuildHeroBuffers = () => {
      const w = Math.max(1, heroEl.clientWidth);
      const h = Math.max(1, heroEl.clientHeight);
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      heroCanvas.style.width = `${w}px`;
      heroCanvas.style.height = `${h}px`;

      displayMat.uniforms.uRes.value.set(w, h);
      fboMat.uniforms.uAspect.value = w / h;

      textCanvas.width = Math.max(1, Math.floor(w * dpr));
      textCanvas.height = Math.max(1, Math.floor(h * dpr));
      tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      tCtx.clearRect(0, 0, w, h);
      tCtx.fillStyle = '#000000';
      tCtx.fillRect(0, 0, w, h);
      tCtx.fillStyle = '#FFFFFF';
      const metrics = getHeroWordmarkMetrics(w, h, tCtx);
      applyWordmarkFont(tCtx, metrics);
      tCtx.fillText(WORDMARK_TEXT, metrics.x, metrics.y);
      textTex.needsUpdate = true;

      clearTrailBuffers();
      heroMouseSeeded = false;
    };

    rebuildHeroBuffers();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) rebuildHeroBuffers();
      });
    }

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (!disposed) rebuildHeroBuffers();
      });
    });
    ro.observe(heroEl);

    const heroGreetings = ['नमस्ते', 'নমস্কার', 'Привет', 'Hallo', 'Merhaba', 'Γεια', 'Hi', 'Bonjour', 'Olá'];
    let hgi = 0;
    const gInterval = window.setInterval(() => {
      if (preloaderDone) {
        hgi = (hgi + 1) % heroGreetings.length;
        heroGreetingEl.textContent = heroGreetings[hgi];
      }
    }, 1200);
    intervalIds.push(gInterval);

    const tickHero = (now: number) => {
      if (disposed) return;
      const t = now * 0.001;
      const trackR = heroTrackEl.getBoundingClientRect();
      floodProgress = computeFloodProgress();

      // Fade Hero bio + Scroll out cleanly during early flood (0.0 -> 0.28)
      if (preloaderDone) {
        const uiAlpha = 1.0 - smoothstep(0.0, 0.28, floodProgress);
        heroGreetingEl.style.opacity = `${uiAlpha}`;
        heroPitchEl.style.opacity = `${uiAlpha}`;
        heroScrollEl.style.opacity = `${uiAlpha}`;
      }

      if (clearHeroTrailRequested) {
        clearHeroTrailRequested = false;
        clearTrailBuffers();
        heroMouseSeeded = false;
      }

      if (trackR.bottom > 0 && trackR.top < window.innerHeight) {
        const shouldPaint = preloaderDone && hasPostRevealPointer && floodProgress < 0.25;
        if (shouldPaint) {
          const rect = heroEl.getBoundingClientRect();
          heroMouse.set(
            pointer.x / Math.max(rect.width, 1),
            1.0 - (pointer.y - rect.top) / Math.max(rect.height, 1)
          );
          if (!heroMouseSeeded) {
            prevMouse.copy(heroMouse);
            heroMouseSeeded = true;
          }
        }

        const speed = shouldPaint ? heroMouse.distanceTo(prevMouse) : 0;
        fboMat.uniforms.uPrev.value = rtA.texture;
        fboMat.uniforms.uMouse.value.copy(heroMouse);
        fboMat.uniforms.uPrevMouse.value.copy(prevMouse);
        fboMat.uniforms.uSpeed.value = speed;
        fboMat.uniforms.uPainting.value = shouldPaint ? 1.0 : 0.0;

        quad.material = fboMat;
        renderer.setRenderTarget(rtB);
        renderer.render(scene, orthoCam);

        displayMat.uniforms.uTrail.value = rtB.texture;
        displayMat.uniforms.uTime.value = t;
        displayMat.uniforms.uFloodProg.value = floodProgress;
        quad.material = displayMat;
        renderer.setRenderTarget(null);
        renderer.render(scene, orthoCam);

        const tmp = rtA;
        rtA = rtB;
        rtB = tmp;
        if (shouldPaint) prevMouse.copy(heroMouse);
      }

      rafIds.push(requestAnimationFrame(tickHero));
    };
    rafIds.push(requestAnimationFrame(tickHero));

    cleanups.push(() => {
      ro.disconnect();
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      rtA.dispose();
      rtB.dispose();
      textTex.dispose();
      quadGeo.dispose();
      fboMat.dispose();
      displayMat.dispose();
      renderer.dispose();
    });
  }

  /* ------------------------------------------------------------
     8. STAGGERED 3D STARFIELD PROJECT TUNNEL (520vh / 100vh)
        - ~22 Z-units apart, staggered X/Y offsets easing to (0, 0)
        - ~52% viewport width at focus (16:10, 14px rounded corners)
        - Fly-past scale 1.0 -> 1.55, opacity 1 -> 0
     ------------------------------------------------------------ */
  let activeProjectIndex = 0;

  {
    const renderer = new THREE.WebGLRenderer({
      canvas: tunnelCanvas,
      alpha: true,
      antialias: !isSoftwareGl,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(DPR);
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      200
    );
    camera.position.set(0, 0, 8.5);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Preserve all 4 high-contrast project card designs verbatim (with crisp 14px-equivalent corner radius)
    const buildProjectCardTexture = (idx: number) => {
      const c = document.createElement('canvas');
      c.width = 1280;
      c.height = 800;
      const ctx = c.getContext('2d')!;

      ctx.clearRect(0, 0, c.width, c.height);
      roundRectPath(ctx, 2, 2, c.width - 4, c.height - 4, 24);
      ctx.save();
      ctx.clip();

      const bgGrad = ctx.createLinearGradient(0, 0, c.width, c.height);
      bgGrad.addColorStop(0, '#090A0F');
      bgGrad.addColorStop(1, '#11131C');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.fillStyle = '#141722';
      ctx.fillRect(0, 0, c.width, 54);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, 54, c.width, 1);
      ['#ef4444', '#f59e0b', '#22c55e'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(34 + i * 24, 27, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#A1A1AA';
      ctx.font = '600 17px Inter, sans-serif';

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;

      const drawFrameBorder = () => {
        roundRectPath(ctx, 2, 2, c.width - 4, c.height - 4, 24);
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 2;
        ctx.stroke();
      };

      const mountRealImage = (
        src: string,
        title: string,
        footerNote: string | null,
        bgFill: string,
        padX = 0,
        padTop = 0,
        padBottom = 0
      ) => {
        ctx.fillText(title, 124, 33);
        ctx.fillStyle = bgFill;
        ctx.fillRect(0, 55, c.width, c.height - 55);

        if (footerNote) {
          ctx.fillStyle = '#111319';
          ctx.fillRect(0, c.height - 62, c.width, 62);
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(0, c.height - 62, c.width, 1);
          ctx.fillStyle = '#A1A1AA';
          ctx.font = '500 15px Inter, sans-serif';
          ctx.fillText(footerNote, 40, c.height - 25);
        }

        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (disposed) return;
          ctx.restore();
          ctx.save();
          roundRectPath(ctx, 2, 2, c.width - 4, c.height - 4, 24);
          ctx.clip();

          const vx = padX;
          const vy = 55 + padTop;
          const vw = c.width - padX * 2;
          const vh = c.height - 55 - padTop - padBottom - (footerNote ? 62 : 0);

          ctx.fillStyle = bgFill;
          ctx.fillRect(0, 55, c.width, c.height - 55 - (footerNote ? 62 : 0));

          const scale = Math.min(vw / img.naturalWidth, vh / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          const dx = vx + (vw - dw) / 2;
          const dy = vy + (vh - dh) / 2;

          ctx.drawImage(img, dx, dy, dw, dh);

          if (footerNote) {
            ctx.fillStyle = '#111319';
            ctx.fillRect(0, c.height - 62, c.width, 62);
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.fillRect(0, c.height - 62, c.width, 1);
            ctx.fillStyle = '#A1A1AA';
            ctx.font = '500 15px Inter, sans-serif';
            ctx.fillText(footerNote, 40, c.height - 25);
          }

          ctx.restore();
          drawFrameBorder();
          tex.needsUpdate = true;
        };
        img.src = src;
      };

      if (idx === 0) {
        mountRealImage(
          '/assets/projects/finatlas_app.png',
          'FinAtlas  —  Equity Research & DCF Valuation Engine (Live yfinance)',
          'RELIANCE.NS · TCS.NS  ·  Share-price performance  ·  Financial analysis  ·  Compare companies  ·  DCF valuation',
          '#131416',
          12,
          14,
          14
        );
        ctx.restore();
        drawFrameBorder();
        return tex;
      } else if (idx === 1) {
        mountRealImage(
          '/assets/projects/epbl_cover.png',
          'EPBL CASE CONSILIUM 2026  ·  BITS PILANI GOA  (TOP 10 / 5,800+)',
          null,
          '#27333A',
          0,
          0,
          0
        );
        ctx.restore();
        drawFrameBorder();
        return tex;
      } else if (idx === 2) {
        mountRealImage(
          '/assets/projects/fancode_cover.png',
          'FANCODE CASE CONSILIUM 2026  ·  240M-USER ATP GROWTH ENGINE',
          null,
          '#120F0E',
          0,
          0,
          0
        );
        ctx.restore();
        drawFrameBorder();
        return tex;
      } else {
        ctx.fillText('TEAQUILLA & BRAND REELS  ·  META ADS  ·  22 VIDEO PORTFOLIO', 124, 33);
        ctx.fillStyle = '#f472b6';
        ctx.font = '700 14px Inter, sans-serif';
        ctx.fillText('PERFORMANCE CONTENT & PAID SOCIAL ENGINE', 52, 92);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 46px Inter, sans-serif';
        ctx.fillText('1 Lakh+ Reach', 52, 138);
        ctx.fillStyle = '#A1A1AA';
        ctx.font = '500 16px Inter, sans-serif';
        ctx.fillText('Click to play all 3 reels  ·  Meta Ads · Short-Form Video · SEO/GEO', 410, 132);

        const reels: [string, string, string][] = [
          ['Teaquilla Influencer', 'Dr. Stuti · Brewtiful Me · 0:54', '/assets/projects/reel_influencer.jpg'],
          ['1 Lakh+ Brand Montage', 'Performance Ad Cut · 0:31', '/assets/projects/reel_combined.jpg'],
          ['Teaquilla Podcast Cut', 'Immunity Blend Story · 0:37', '/assets/projects/reel_podcast.jpg'],
        ];

        const drawReelBadge = (bx: number, by: number, bw: number, bh: number) => {
          const px = bx + bw - 34;
          const py = by + bh - 34;
          ctx.fillStyle = 'rgba(0,0,0,0.68)';
          ctx.beginPath();
          ctx.arc(px, py, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(px - 5, py - 8);
          ctx.lineTo(px + 8, py);
          ctx.lineTo(px - 5, py + 8);
          ctx.closePath();
          ctx.fill();
        };

        reels.forEach(([rTitle, rMeta, posterUrl], k) => {
          const rx = 52 + k * 400;
          const ry = 166;
          roundRectPath(ctx, rx, ry, 376, 588, 18);
          const rGrad = ctx.createLinearGradient(rx, ry, rx + 376, ry + 588);
          rGrad.addColorStop(0, '#181A24');
          rGrad.addColorStop(1, '#101219');
          ctx.fillStyle = rGrad;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          const tx = rx + 20;
          const ty = ry + 18;
          const tw = 336;
          const th = 480;

          roundRectPath(ctx, tx, ty, tw, th, 12);
          ctx.fillStyle = '#0c0d12';
          ctx.fill();
          drawReelBadge(tx, ty, tw, th);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 19px Inter, sans-serif';
          ctx.fillText(rTitle, rx + 22, ry + 530);
          ctx.fillStyle = '#A1A1AA';
          ctx.font = '500 14px Inter, sans-serif';
          ctx.fillText(rMeta, rx + 22, ry + 558);

          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            if (disposed) return;
            ctx.save();
            roundRectPath(ctx, 2, 2, c.width - 4, c.height - 4, 24);
            ctx.clip();
            roundRectPath(ctx, tx, ty, tw, th, 12);
            ctx.clip();

            const targetAspect = tw / th;
            const imgAspect = img.naturalWidth / img.naturalHeight;
            let sx = 0;
            let sy = 0;
            let sw = img.naturalWidth;
            let sh = img.naturalHeight;
            if (imgAspect > targetAspect) {
              sw = img.naturalHeight * targetAspect;
              sx = (img.naturalWidth - sw) / 2;
            } else {
              sh = img.naturalWidth / targetAspect;
              sy = (img.naturalHeight - sh) * 0.22;
            }
            ctx.drawImage(img, sx, sy, sw, sh, tx, ty, tw, th);

            const shade = ctx.createLinearGradient(0, ty + th - 110, 0, ty + th);
            shade.addColorStop(0, 'rgba(0,0,0,0)');
            shade.addColorStop(1, 'rgba(0,0,0,0.45)');
            ctx.fillStyle = shade;
            ctx.fillRect(tx, ty + th - 110, tw, 110);

            drawReelBadge(tx, ty, tw, th);
            ctx.restore();
            drawFrameBorder();
            tex.needsUpdate = true;
          };
          img.src = posterUrl;
        });
      }

      ctx.restore();
      drawFrameBorder();
      return tex;
    };

    const cardGeo = new THREE.PlaneGeometry(1, 0.625); // 16:10 unit aspect
    const cardMeshes = PROJECTS.map((_, i) => {
      const mat = new THREE.MeshBasicMaterial({
        map: buildProjectCardTexture(i),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(cardGeo, mat);
      mesh.position.set(0, 0, -40);
      mesh.userData.index = i;
      scene.add(mesh);
      return mesh;
    });

    // Peak focus card width = ~52% viewport width on desktop
    let focusBaseWidth = 7.2;
    const updateCardScale = () => {
      const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      const visW = 2 * 8.5 * Math.tan(THREE.MathUtils.degToRad(25)) * aspect;
      focusBaseWidth = window.innerWidth < 768 ? visW * 0.86 : visW * 0.52;
    };
    updateCardScale();

    const raycaster = new THREE.Raycaster();
    const mouseNDC = new THREE.Vector2();

    const onTunnelClick = (e: MouseEvent) => {
      const rect = tunnelCanvas.getBoundingClientRect();
      mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNDC, camera);
      const hits = raycaster.intersectObjects(cardMeshes);
      if (
        hits.length > 0 &&
        (hits[0].object as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>).material.opacity > 0.25
      ) {
        callbacks.onOpenProject(hits[0].object.userData.index as number);
      } else {
        callbacks.onOpenProject(activeProjectIndex);
      }
    };
    tunnelCanvas.addEventListener('click', onTunnelClick);

    const onHudClick = () => callbacks.onOpenProject(activeProjectIndex);
    tunnelHudWrap.addEventListener('click', onHudClick);
    tunnelHudCounter.addEventListener('click', onHudClick);

    const onTunnelResize = () => {
      camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      updateCardScale();
    };
    window.addEventListener('resize', onTunnelResize);

    // 0.25s clean HUD crossfade
    const swapHud = (idx: number) => {
      const p = PROJECTS[idx];
      tunnelHudWrap.classList.add('is-swapping');
      tunnelHudCounter.classList.add('is-swapping');
      trackTimeout(() => {
        if (disposed) return;
        tunnelHudTitle.textContent = p.title;
        tunnelHudSub.textContent = p.sub;
        tunnelHudCounter.textContent = p.counter;
        tunnelHudWrap.classList.remove('is-swapping');
        tunnelHudCounter.classList.remove('is-swapping');
      }, 220);
    };

    // Staggered X/Y entry offsets easing to dead center (0, 0) at focus
    const staggerOffsets: [number, number][] = [
      [-0.55, -0.08],
      [0.60, -0.12],
      [-0.45, 0.08],
      [0.10, 0.0],
    ];
    let smoothProg = 0;

    const renderTunnel = (now: number) => {
      if (disposed) return;
      const rect = tunnelSection.getBoundingClientRect();
      const scrollable = tunnelSection.offsetHeight - window.innerHeight;
      const targetProg =
        scrollable > 0 ? THREE.MathUtils.clamp(-rect.top / scrollable, 0, 1) : 0;

      smoothProg += (targetProg - smoothProg) * 0.14;
      sharedTunnelTargetProg = smoothProg;

      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        camera.position.x = THREE.MathUtils.clamp(
          camera.position.x + ((pointer.nx - 0.5) * 0.9 - camera.position.x) * 0.06,
          -0.6,
          0.6
        );
        camera.position.y = THREE.MathUtils.clamp(
          camera.position.y + ((pointer.ny - 0.5) * 0.55 - camera.position.y) * 0.06,
          -0.4,
          0.4
        );
        camera.lookAt(0, 0, -10);

        // ~22 Z-units apart along -Z so Card i+1 (and faintly i+2) visibly drift forward!
        const spacingZ = 22;
        const focusProgress = smoothProg * 3.0 + 0.05; // 0 -> 3.05
        const activeZ = focusProgress * spacingZ;

        let closestIdx = 0;
        let closestDist = 999;

        cardMeshes.forEach((mesh, i) => {
          const z = activeZ - i * spacingZ; // z=0 -> focus, z=-22 -> next card approaching, z=+8 -> past camera
          const distAbs = Math.abs(z);
          if (distAbs < closestDist) {
            closestDist = distAbs;
            closestIdx = i;
          }

          // Smooth ease from staggered entry offset -> dead center (0, 0) at focus
          const approachFactor = smoothstep(0, 22, Math.max(0, -z));
          const [ox, oy] = staggerOffsets[i];
          const visW = focusBaseWidth / 0.52;
          mesh.position.x = ox * (visW * 0.35) * approachFactor;
          mesh.position.y = oy * (visW * 0.30) * approachFactor;
          mesh.position.z = THREE.MathUtils.clamp(z, -68, 12);
          mesh.rotation.y = ox * 0.14 * approachFactor;

          // Scale: 1.0 at focus (~52% vw) -> 1.55 flying past camera
          const flyBoost = z > 0 ? 1.0 + smoothstep(0, 8.2, z) * 0.55 : 1.0;
          const s = focusBaseWidth * flyBoost;
          mesh.scale.set(s, s, 1);
          mesh.renderOrder = Math.round(z * 10);

          // Continuous multi-card visibility (Card i+1 & faintly i+2 visible in deep space!)
          let alpha = 0;
          if (z > -66 && z < 8.4) {
            const fadeIn = smoothstep(-66, -16, z);
            const fadeOut = 1.0 - smoothstep(1.8, 7.6, z);
            alpha = fadeIn * fadeOut;
          }
          (mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
        });

        if (closestIdx !== activeProjectIndex) {
          activeProjectIndex = closestIdx;
          swapHud(activeProjectIndex);
        }

        renderer.render(scene, camera);
      }

      rafIds.push(requestAnimationFrame(renderTunnel));
    };
    rafIds.push(requestAnimationFrame(renderTunnel));

    cleanups.push(() => {
      tunnelCanvas.removeEventListener('click', onTunnelClick);
      tunnelHudWrap.removeEventListener('click', onHudClick);
      tunnelHudCounter.removeEventListener('click', onHudClick);
      window.removeEventListener('resize', onTunnelResize);
      cardGeo.dispose();
      cardMeshes.forEach((m) => {
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.dispose();
      });
      renderer.dispose();
    });
  }

  /* ------------------------------------------------------------
     9. DUAL-MODE 3D JELLYFISH (~14-16% vw SCALE) & VERLET PHYSICS
        - Free-Swim (Hero & Footer): spring-damper following cursor
        - Choreographed: Starfield upper-left, Certificates hollow axis,
          Two-column center gutter dive
        - Preloader reveal: rises smoothly from bottom-right across "d"
     ------------------------------------------------------------ */
  const jellyPos = new THREE.Vector3(7.6, -4.4, 0);
  const jellyTarget = new THREE.Vector3(7.6, -4.4, 0);
  const jellyPrevPos = jellyPos.clone();
  const jellyVel = new THREE.Vector3(0, 0, 0);
  const _heading = new THREE.Vector3(0, 1, 0);
  const _up = new THREE.Vector3(0, 1, 0);
  const _targetQuat = new THREE.Quaternion();
  const _worldAnchor = new THREE.Vector3();
  const _tangent = new THREE.Vector3();
  const _toCam = new THREE.Vector3();
  const _side = new THREE.Vector3();
  const _projVec = new THREE.Vector3();
  const _worldMat = new THREE.Matrix4();

  let pulsePhase = 0;
  let revealAlpha = 0;
  let smoothBgLightness = 1.0;
  let smoothCertProg = 0;
  let heroEntryElapsed = 0;
  let prevFrameTime = performance.now();

  const onMasterResize = () => {
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    jellyCamera.aspect = w / h;
    jellyCamera.updateProjectionMatrix();
    jellyRenderer.setSize(w, h);

    certBackCamera.aspect = w / h;
    certBackCamera.updateProjectionMatrix();
    certBackRenderer.setSize(w, h);

    updateCertScale();
  };
  window.addEventListener('resize', onMasterResize);

  const animateMaster = (now: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - prevFrameTime) * 0.001));
    prevFrameTime = now;
    const t = now * 0.001;
    const vh = Math.max(window.innerHeight, 1);
    const vw = Math.max(window.innerWidth, 1);

    const curScrollY = window.scrollY;
    const rawScrollDelta = curScrollY - lastScrollY;
    lastScrollY = curScrollY;
    scrollVelocity = THREE.MathUtils.lerp(
      scrollVelocity,
      THREE.MathUtils.clamp(rawScrollDelta / Math.max(dt * 60, 0.5), -65, 65),
      0.18
    );

    dotX += (pointer.x - dotX) * 0.24;
    dotY += (pointer.y - dotY) * 0.24;
    cursorDot.style.transform = `translate3d(${dotX - 6.5}px, ${dotY - 6.5}px, 0)`;

    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(JELLY_FOV / 2)) * JELLY_CAM_Z;
    const viewW = viewH * (vw / vh);

    // Exact ~15% viewport width bell diameter across all sections (~216px at 1440px!)
    // Bell geometry has diameter ≈ 2.04 units at scale 1.0
    const baseScale = THREE.MathUtils.clamp((viewW * 0.148) / 2.04, 0.56, 1.18);

    const heroTrackR = heroTrackEl.getBoundingClientRect();
    const tunnelR = tunnelSection.getBoundingClientRect();
    const otherR = otherSectionEl.getBoundingClientRect();
    const expR = featuredExpEl.getBoundingClientRect();
    const certR = certSectionEl.getBoundingClientRect();
    const certWrapR = certWrapEl.getBoundingClientRect();
    const certStickyR = certStickyEl.getBoundingClientRect();
    const contactR = contactEl.getBoundingClientRect();
    const footWordR = footerWordmarkEl.getBoundingClientRect();

    const certInView = certR.bottom > 0 && certR.top < vh;
    const certStickyVisible = certStickyR.bottom > 0 && certStickyR.top < vh;
    if (certWrapR.bottom > 0 && certWrapR.top < vh) {
      const total = certWrapEl.offsetHeight + vh;
      const targetCertP = THREE.MathUtils.clamp((vh - certWrapR.top) / Math.max(total, 1), 0, 1);
      smoothCertProg += (targetCertP - smoothCertProg) * 0.12;
    }
    const certCamY = THREE.MathUtils.lerp(2.0, -2.0, smoothCertProg);
    certBackCamera.position.y = certCamY;
    certFrontCamera.position.y = certCamY;

    certRings.forEach((ring, i) => {
      const speed = 0.0044 + (i % 2) * 0.0014;
      const dy = i % 2 === 0 ? speed : -speed;
      ring.backMesh.rotation.y += dy;
      ring.frontMesh.rotation.y = ring.backMesh.rotation.y;
    });

    if (jellyfishRevealTarget > 0.5) {
      heroEntryElapsed += dt;
    }

    const pointerSwayX = (pointer.nx - 0.5) * viewW * 0.06;
    const pointerSwayY = (pointer.ny - 0.5) * viewH * 0.06;
    const midY = vh * 0.5;

    let targetX = viewW * 0.34;
    let targetY = -viewH * 0.02;
    let targetZ = 0;
    let targetScale = baseScale;
    let targetBgLight = 1.0;
    let diveBiasX = 0;
    let diveBiasY = 0.7;
    let diveBiasZ = 0;
    let dampLambda = 4.0;
    let inCertZone = false;

    if (heroTrackR.bottom > midY && floodProgress < 0.72) {
      // ZONE A — HERO (Free-Swim): rises smoothly from bottom-right across letter "d",
      // then soft spring-damper following cursor anywhere!
      if (heroEntryElapsed < 1.1) {
        const ep = smoothstep(0.0, 1.0, heroEntryElapsed / 1.1);
        targetX = THREE.MathUtils.lerp(viewW * 0.44, viewW * 0.34, ep);
        targetY = THREE.MathUtils.lerp(-viewH * 0.42, viewH * 0.02, ep);
        diveBiasX = -0.35;
        diveBiasY = 0.9;
      } else if (hasPostRevealPointer && floodProgress < 0.25) {
        targetX = (pointer.nx - 0.5) * viewW * 0.82 + Math.sin(t * 0.5) * 0.45;
        targetY = (pointer.ny - 0.5) * viewH * 0.74 + Math.cos(t * 0.7) * 0.28;
        diveBiasX = (targetX - jellyPos.x) * 0.22;
        diveBiasY = 0.6 + (targetY - jellyPos.y) * 0.14;
        dampLambda = 2.8; // fluid spring-damper feel
      } else {
        targetX = viewW * 0.32 + Math.sin(t * 0.48) * 0.9;
        targetY = viewH * 0.08 + Math.cos(t * 0.62) * 0.55;
        diveBiasX = Math.cos(t * 0.48) * 0.25;
        diveBiasY = 0.72;
      }
      targetBgLight = 1.0 - smoothstep(0.18, 0.48, floodProgress);
      targetScale = baseScale;
    } else if (tunnelR.bottom > midY) {
      // ZONE B — STARFIELD TUNNEL (Choreographed upper-left corridor with stars behind & in front)
      const p = THREE.MathUtils.clamp(-tunnelR.top / Math.max(tunnelSection.offsetHeight - vh, 1), 0, 1);
      const entrySweep = smoothstep(0.0, 0.14, p);
      targetX =
        THREE.MathUtils.lerp(viewW * 0.16, -viewW * 0.33, entrySweep) +
        Math.sin(t * 0.5 + p * 6.0) * 0.35 +
        pointerSwayX;
      targetY =
        THREE.MathUtils.lerp(viewH * 0.12, viewH * 0.20, entrySweep) +
        Math.cos(t * 0.45 + p * 4.5) * 0.28 +
        pointerSwayY;
      targetZ = -1.0 * Math.sin(p * Math.PI) + Math.sin(t * 0.6) * 0.4;
      targetScale = baseScale * 0.92;
      targetBgLight = 0.0;
      diveBiasX = -0.35 + Math.sin(t * 0.7) * 0.22;
      diveBiasY = 0.35;
      diveBiasZ = -0.45 * (1.0 - entrySweep);
    } else if (otherR.bottom > midY || expR.bottom > midY) {
      // ZONE C — OTHER PROJECTS & IMPACT
      const p = THREE.MathUtils.clamp((midY - otherR.top) / Math.max(expR.bottom - otherR.top, 1), 0, 1);
      targetX = THREE.MathUtils.lerp(-viewW * 0.26, viewW * 0.22, p) + pointerSwayX * 0.5;
      targetY = THREE.MathUtils.lerp(viewH * 0.18, viewH * 0.04, p) + Math.sin(t * 0.8) * 0.2;
      targetZ = 0.15;
      targetScale = baseScale;
      targetBgLight = 0.0;
      diveBiasX = 0.42;
      diveBiasY = -0.82;
    } else if (certR.bottom > midY * 0.85) {
      // ZONE D — CERTIFICATES: enter from upper-right near heading, curve over Ring 1, dive nose-down down exact center axis!
      inCertZone = true;
      targetBgLight = 1.0;

      const certEntry = smoothstep(vh * 0.85, 0, certR.top);
      const helixX = Math.sin(smoothCertProg * Math.PI * 2.0) * 0.16;
      const cylLocalY = certCamY + 0.05;
      _projVec.set(helixX, cylLocalY, 0);
      _projVec.project(certBackCamera);

      const centerScreenX = _projVec.x * (viewW * 0.5);
      const centerScreenY = _projVec.y * (viewH * 0.5);

      targetX = THREE.MathUtils.lerp(viewW * 0.28, centerScreenX, certEntry);
      targetY = THREE.MathUtils.lerp(viewH * 0.30, centerScreenY, certEntry);
      targetZ = 0;
      targetScale = baseScale * (vw < 768 ? 0.72 : 0.88);
      diveBiasX = Math.cos(smoothCertProg * Math.PI * 2.0) * 0.22;
      diveBiasY = scrollVelocity >= -0.5 ? -1.0 : 0.85;
      diveBiasZ = Math.sin(smoothCertProg * Math.PI * 2.0) * 0.18;
      dampLambda = 7.2;
    } else if (contactR.top > midY * 1.15) {
      // ZONE E — TWO-COLUMN CENTER GUTTER DIVE
      const topY = darkSplits.length > 0 ? darkSplits[0].getBoundingClientRect().top : certR.bottom;
      const p = THREE.MathUtils.clamp((midY - topY) / Math.max(contactR.top - topY, 1), 0, 1);
      targetX = Math.sin(p * Math.PI * 2.0) * viewW * 0.03 + pointerSwayX * 0.35;
      targetY = viewH * 0.04 + Math.sin(t * 0.7) * 0.22;
      targetZ = 0.0;
      targetScale = baseScale * 0.96;
      targetBgLight = 0.0;
      diveBiasX = Math.cos(p * Math.PI * 2.0) * 0.12;
      diveBiasY = scrollVelocity >= -0.5 ? -1.0 : 0.88;
    } else {
      // ZONE F — CONTACT & FOOTER (Free-Swim): gentle spring-damper following cursor around right-middle "shahjad"
      const p = THREE.MathUtils.clamp((midY - contactR.top) / Math.max(contactR.height * 0.55, 1), 0, 1);
      const wordCenterNormY =
        footWordR.height > 0 ? 1.0 - (footWordR.top + footWordR.height * 0.42) / vh : 0.26;
      const homeY = (wordCenterNormY - 0.5) * viewH + Math.sin(t * 0.75) * 0.25;
      const homeX = viewW * 0.20 + Math.sin(t * 0.45) * 0.35;
      if (p > 0.75 && pointer.active) {
        targetX = THREE.MathUtils.lerp(homeX, (pointer.nx - 0.5) * viewW * 0.75, 0.58);
        targetY = THREE.MathUtils.lerp(homeY, (pointer.ny - 0.5) * viewH * 0.72, 0.58);
        dampLambda = 2.8;
      } else {
        targetX = THREE.MathUtils.lerp(viewW * 0.02, homeX, p);
        targetY = THREE.MathUtils.lerp(-viewH * 0.04, homeY, p);
      }
      targetZ = 0.25;
      targetScale = baseScale;
      targetBgLight = 0.0;
      diveBiasX = THREE.MathUtils.lerp(0.5, (targetX - jellyPos.x) * 0.18, p);
      diveBiasY = THREE.MathUtils.lerp(-0.25, 0.85, p);
    }

    revealAlpha += (jellyfishRevealTarget - revealAlpha) * Math.min(1, dt * 4.5);
    smoothBgLightness += (targetBgLight - smoothBgLightness) * Math.min(1, dt * 5.0);

    // Asymmetric biological pulse (~0.42 Hz)
    pulsePhase += dt * (0.42 * Math.PI * 2);
    const pulse = Math.pow(0.5 + 0.5 * Math.sin(pulsePhase), 2.4);
    const scaleXZ = targetScale * (1.0 - pulse * 0.135);
    const scaleY = targetScale * (1.0 + pulse * 0.11);

    const impulse = Math.max(0, Math.cos(pulsePhase)) * pulse * 0.16;
    jellyTarget.set(targetX, targetY, targetZ);

    jellyPrevPos.copy(jellyPos);
    const dampAlpha = 1 - Math.exp(-dampLambda * dt);
    jellyPos.x = THREE.MathUtils.lerp(jellyPos.x, jellyTarget.x, dampAlpha);
    jellyPos.y = THREE.MathUtils.lerp(jellyPos.y, jellyTarget.y, dampAlpha);
    jellyPos.z = THREE.MathUtils.lerp(jellyPos.z, jellyTarget.z, dampAlpha);
    jellyPos.addScaledVector(_heading, impulse * dt * 2.2);

    jellyVel.subVectors(jellyPos, jellyPrevPos).divideScalar(Math.max(dt, 0.001));
    jellyGroup.position.copy(jellyPos);

    _heading.set(
      jellyVel.x * 0.09 + diveBiasX,
      jellyVel.y * 0.09 + diveBiasY,
      jellyVel.z * 0.09 + diveBiasZ
    );
    if (_heading.lengthSq() < 0.001) _heading.set(0, 1, 0);
    _heading.normalize();
    _targetQuat.setFromUnitVectors(_up, _heading);
    jellyGroup.quaternion.slerp(_targetQuat, 1 - Math.exp(-3.8 * dt));

    bellMesh.scale.set(scaleXZ, scaleY, scaleXZ);
    lipMesh.scale.set(scaleXZ, 1, scaleXZ);
    lipMesh.position.y = -0.28 * scaleY;

    bellMat.uniforms.uTime.value = t;
    bellMat.uniforms.uPulse.value = pulse;
    bellMat.uniforms.uBgLightness.value = smoothBgLightness;
    bellMat.uniforms.uRevealAlpha.value = revealAlpha;
    lipMat.uniforms.uTime.value = t;
    lipMat.uniforms.uBgLightness.value = smoothBgLightness;
    lipMat.uniforms.uRevealAlpha.value = revealAlpha;

    oralArms.forEach((arm) => {
      arm.mat.uniforms.uTime.value = t;
      arm.mat.uniforms.uBgLightness.value = smoothBgLightness;
      arm.mat.uniforms.uRevealAlpha.value = revealAlpha;

      const posAttr = arm.geo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const dirX = Math.cos(arm.angle);
      const dirZ = Math.sin(arm.angle);
      const perpX = -dirZ;
      const perpZ = dirX;
      const segStep = arm.length / (ORAL_SEGS - 1);

      for (let s = 0; s < ORAL_SEGS; s++) {
        const frac = s / (ORAL_SEGS - 1);
        const swayX = Math.sin(t * 2.1 - frac * 4.2 + arm.phase) * (0.04 + frac * 0.28);
        const swayZ = Math.cos(t * 1.75 - frac * 3.8 + arm.phase) * (0.04 + frac * 0.26);
        const cx = dirX * arm.anchorRad * scaleXZ + swayX;
        const cy = 0.08 * scaleY - s * segStep;
        const cz = dirZ * arm.anchorRad * scaleXZ + swayZ;
        const halfW =
          (0.11 + 0.06 * Math.sin(frac * 9.0 - t * 2.4 + arm.phase)) * (1.0 - frac * 0.72) * targetScale;

        for (let c = 0; c < ORAL_COLS; c++) {
          const offsetN = (c / (ORAL_COLS - 1) - 0.5) * 2.0;
          const ruffleY = Math.sin(frac * 14.0 + offsetN * 2.5 - t * 2.5 + arm.phase) * 0.045 * Math.abs(offsetN);
          const idx = (s * ORAL_COLS + c) * 3;
          arr[idx] = cx + perpX * offsetN * halfW;
          arr[idx + 1] = cy + ruffleY;
          arr[idx + 2] = cz + perpZ * offsetN * halfW;
        }
      }
      posAttr.needsUpdate = true;
    });

    jellyGroup.updateMatrixWorld(true);
    _worldMat.copy(jellyGroup.matrixWorld);

    const currentY = THREE.MathUtils.clamp(scrollVelocity * 0.14 - 0.25, -2.6, 4.4);
    const drag = 0.91;

    verletTentacles.forEach((ten) => {
      ten.mat.uniforms.uBgLightness.value = smoothBgLightness;
      ten.mat.uniforms.uRevealAlpha.value = revealAlpha;

      _worldAnchor
        .set(
          ten.anchorLocal.x * scaleXZ,
          ten.anchorLocal.y * scaleY,
          ten.anchorLocal.z * scaleXZ
        )
        .applyMatrix4(_worldMat);
      ten.nodes[0].copy(_worldAnchor);
      ten.prevNodes[0].copy(_worldAnchor);

      for (let s = 1; s < TENTACLE_NODES; s++) {
        const cur = ten.nodes[s];
        const prev = ten.prevNodes[s];
        const vx = (cur.x - prev.x) * drag;
        const vy = (cur.y - prev.y) * drag;
        const vz = (cur.z - prev.z) * drag;

        prev.copy(cur);

        const frac = s / (TENTACLE_NODES - 1);
        const waveX = Math.sin(t * 2.0 - s * 0.36 + ten.phase) * (0.28 + frac * 0.52);
        const waveZ = Math.cos(t * 1.65 - s * 0.31 + ten.phase) * (0.24 + frac * 0.45);
        const flowX = -_heading.x * 0.45 + waveX;
        const flowY = -_heading.y * 0.65 + currentY * (0.55 + frac * 0.6);
        const flowZ = -_heading.z * 0.35 + waveZ;

        cur.x += vx + flowX * dt * 1.5;
        cur.y += vy + flowY * dt * 1.5;
        cur.z += vz + flowZ * dt * 1.5;
      }

      for (let iter = 0; iter < 2; iter++) {
        ten.nodes[0].copy(_worldAnchor);
        for (let s = 1; s < TENTACLE_NODES; s++) {
          const pA = ten.nodes[s - 1];
          const pB = ten.nodes[s];
          const dx = pB.x - pA.x;
          const dy = pB.y - pA.y;
          const dz = pB.z - pA.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
          const diff = (dist - ten.segLen) / dist;
          if (s === 1) {
            pB.x -= dx * diff;
            pB.y -= dy * diff;
            pB.z -= dz * diff;
          } else {
            pA.x += dx * diff * 0.25;
            pA.y += dy * diff * 0.25;
            pA.z += dz * diff * 0.25;
            pB.x -= dx * diff * 0.75;
            pB.y -= dy * diff * 0.75;
            pB.z -= dz * diff * 0.75;
          }
        }
      }

      const posAttr = ten.geo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let s = 0; s < TENTACLE_NODES; s++) {
        const cur = ten.nodes[s];
        const next = ten.nodes[Math.min(s + 1, TENTACLE_NODES - 1)];
        const prev = ten.nodes[Math.max(s - 1, 0)];
        _tangent.subVectors(next, prev);
        if (_tangent.lengthSq() < 1e-6) _tangent.set(0, -1, 0);
        _tangent.normalize();

        _toCam.subVectors(jellyCamera.position, cur).normalize();
        _side.crossVectors(_tangent, _toCam).normalize();

        const frac = s / (TENTACLE_NODES - 1);
        const halfW = ten.baseWidth * (1.0 - frac * 0.88) * targetScale;
        const idx = s * 6;
        arr[idx] = cur.x - _side.x * halfW;
        arr[idx + 1] = cur.y - _side.y * halfW;
        arr[idx + 2] = cur.z - _side.z * halfW;
        arr[idx + 3] = cur.x + _side.x * halfW;
        arr[idx + 4] = cur.y + _side.y * halfW;
        arr[idx + 5] = cur.z + _side.z * halfW;
      }
      posAttr.needsUpdate = true;
    });

    /* --- PASS 1: Back-Half Certificates Cylinders (#cert-webgl, 0.14 alpha slate-blue) --- */
    if (certInView) {
      certBackRenderer.render(certBackScene, certBackCamera);
    }

    /* --- PASS 2: Master Overlay (#jellyfish-canvas) --- */
    jellyRenderer.setScissorTest(false);
    jellyRenderer.setViewport(0, 0, vw, vh);
    jellyRenderer.setClearColor(0x000000, 0);
    jellyRenderer.clear(true, true, false);

    if (revealAlpha > 0.005) {
      jellyRenderer.render(jellyScene, jellyCamera);
    }

    /* --- PASS 3: Front-Half Certificates Cylinders (crisp #000000 + glossy edge rims) --- */
    if (certStickyVisible) {
      const vx = Math.floor(certStickyR.left);
      const vy = Math.floor(vh - certStickyR.bottom);
      const rw = Math.max(1, Math.floor(certStickyR.width));
      const rh = Math.max(1, Math.floor(certStickyR.height));
      certFrontCamera.aspect = rw / rh;
      certFrontCamera.updateProjectionMatrix();

      const sx = Math.max(0, vx);
      const sy = Math.max(0, vy);
      const scRight = Math.min(vw, vx + rw);
      const scTop = Math.min(vh, vy + rh);
      const scW = Math.max(0, scRight - sx);
      const scH = Math.max(0, scTop - sy);

      if (scW > 0 && scH > 0) {
        jellyRenderer.clearDepth();
        jellyRenderer.setScissorTest(true);
        jellyRenderer.setScissor(sx, sy, scW, scH);
        jellyRenderer.setViewport(vx, vy, rw, rh);
        jellyRenderer.render(certFrontScene, certFrontCamera);
        jellyRenderer.setScissorTest(false);
      }
    }

    rafIds.push(requestAnimationFrame(animateMaster));
  };

  rafIds.push(requestAnimationFrame(animateMaster));

  cleanups.push(() => {
    window.removeEventListener('resize', onMasterResize);
    bellGeo.dispose();
    bellMat.dispose();
    lipGeo.dispose();
    lipMat.dispose();
    oralArms.forEach((a) => {
      a.geo.dispose();
      a.mat.dispose();
    });
    verletTentacles.forEach((v) => {
      v.geo.dispose();
      v.mat.dispose();
    });
    certGeo.dispose();
    certRings.forEach((r) => {
      r.texBack.dispose();
      r.texFront.dispose();
      r.matBack.dispose();
      r.matFront.dispose();
    });
    certBackRenderer.dispose();
    jellyRenderer.dispose();
  });

  return {
    scrollTo: (target) => lenis.scrollTo(target),
    stopScroll: () => lenis.stop(),
    startScroll: () => lenis.start(),
    destroy: () => {
      disposed = true;
      rafIds.forEach((id) => cancelAnimationFrame(id));
      intervalIds.forEach((id) => clearInterval(id));
      timeoutIds.forEach((id) => clearTimeout(id));
      window.removeEventListener('scroll', updateAdaptiveContrast);
      window.removeEventListener('resize', updateAdaptiveContrast);
      gsap.ticker.remove(gsapTick);
      lenis.destroy();
      cleanups.forEach((fn) => fn());
      document.documentElement.classList.remove('locked');
      document.body.classList.remove('locked');
    },
  };
}
