import { useEffect, useRef } from "react";
import type { TreeStyle } from "@/lib/treeStyles";
import { buildQrMatrix, type QrMatrix } from "@/lib/qr";

export type ViewMode = "front" | "top";

interface Props {
  style: TreeStyle;
  url: string;
  view: ViewMode;
  showBaubles: boolean;
  snowfall: boolean;
  onMorphSettled?: (mode: ViewMode) => void;
}

/* ---------- deterministic rng ---------- */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- geometry helpers ---------- */
interface Pt { x: number; y: number }

const TIERS = [
  { top: 0.16, bot: 0.46, hw: 0.21 },
  { top: 0.36, bot: 0.66, hw: 0.29 },
  { top: 0.56, bot: 0.86, hw: 0.37 },
];

function tierHalfWidthAt(tier: (typeof TIERS)[number], yN: number) {
  const t = (yN - tier.top) / (tier.bot - tier.top);
  return tier.hw * (0.12 + 0.88 * Math.max(0, Math.min(1, t)));
}

function inTree(xN: number, yN: number): boolean {
  for (const tier of TIERS) {
    if (yN >= tier.top && yN <= tier.bot) {
      if (Math.abs(xN - 0.5) <= tierHalfWidthAt(tier, yN)) return true;
    }
  }
  return false;
}

function edgePoint(rng: () => number): Pt {
  const tier = TIERS[Math.floor(rng() * TIERS.length)];
  const t = 0.55 + rng() * 0.45;
  const yN = tier.top + (tier.bot - tier.top) * t;
  const hw = tierHalfWidthAt(tier, yN);
  const side = rng() < 0.5 ? -1 : 1;
  return { x: 0.5 + side * hw * (0.82 + rng() * 0.18), y: yN };
}

function garlandPoint(t: number, tierIdx: number): Pt {
  const tier = TIERS[tierIdx];
  const yN = tier.top + (tier.bot - tier.top) * (0.25 + 0.6 * t);
  const hw = tierHalfWidthAt(tier, yN);
  return { x: 0.5 - hw * 0.9 + 1.8 * hw * 0.9 * t, y: yN + Math.sin(t * Math.PI) * 0.035 };
}

function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/* ---------- particle model ---------- */
type Kind = "foliage" | "light" | "bauble" | "sparkle";

interface Particle {
  kind: Kind;
  /** front-view normalized position (relative to canvas box) */
  fx: number; fy: number;
  /** target QR module center in QR-grid coords (incl. quiet zone), -1 if unused */
  gx: number; gy: number;
  color: string;
  radiusN: number;
  phase: number;
  delay: number;
  baubleIdx: number;
}

interface SnowFlake { x: number; y: number; r: number; sp: number; ph: number; drift: number }
interface StarDot { x: number; y: number; r: number; ph: number }

const MORPH_MS = 1650;

export default function ChristmasTreeCanvas({ style, url, view, showBaubles, snowfall, onMorphSettled }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef({
    style, url, view, showBaubles, snowfall,
    matrix: null as QrMatrix | null,
    particles: [] as Particle[],
    morphT: 0, morphFrom: 0, morphTo: 0, morphStart: 0,
    settledMode: "front" as ViewMode,
    snow: [] as SnowFlake[],
    bgStars: [] as StarDot[],
    t0: performance.now(),
    lastFrame: 0,
  });

  const cbRef = useRef(onMorphSettled);
  cbRef.current = onMorphSettled;

  /* keep latest props in ref */
  useEffect(() => {
    const s = stateRef.current;
    s.style = style; s.showBaubles = showBaubles; s.snowfall = snowfall;
  }, [style, showBaubles, snowfall]);

  /* rebuild particles when style/url changes */
  useEffect(() => {
    const s = stateRef.current;
    s.style = style; s.url = url;
    let cancelled = false;
    (async () => {
      let matrix: QrMatrix | null = null;
      try { matrix = await buildQrMatrix(url); } catch { matrix = null; }
      if (cancelled) return;
      s.matrix = matrix;
      s.particles = buildParticles(style, matrix, showBaubles);
      // snap current morph progress to the active view with new particles
      s.morphT = s.view === "top" ? 1 : 0;
      s.morphFrom = s.morphT; s.morphTo = s.morphT;
      s.settledMode = s.view;
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [style.id, url]);

  /* baubles toggle: rebuild (keeps positions of other particles stable) */
  useEffect(() => {
    const s = stateRef.current;
    if (!s.matrix || s.particles.length === 0) return;
    s.particles = buildParticles(s.style, s.matrix, showBaubles);
    s.morphT = s.view === "top" ? 1 : 0;
    s.morphFrom = s.morphT; s.morphTo = s.morphT;
  }, [showBaubles]);

  /* view changes: start morph */
  useEffect(() => {
    const s = stateRef.current;
    const target = view === "top" ? 1 : 0;
    if (s.morphTo !== target) {
      s.morphFrom = s.morphT;
      s.morphTo = target;
      s.morphStart = performance.now();
    }
    s.view = view;
  }, [view]);

  /* ---------- main loop ---------- */
  useEffect(() => {
    const canvas = canvasRef.current!;
    const wrap = wrapRef.current!;
    const ctx = canvas.getContext("2d")!;
    const s = stateRef.current;
    let raf = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(280, rect.width);
      const h = Math.max(320, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const rng = mulberry32(42);
    s.bgStars = Array.from({ length: 90 }, () => ({ x: rng(), y: rng() * 0.7, r: 0.6 + rng() * 1.4, ph: rng() * Math.PI * 2 }));
    s.snow = Array.from({ length: 170 }, () => ({ x: rng(), y: rng(), r: 1 + rng() * 2.4, sp: 0.02 + rng() * 0.05, ph: rng() * Math.PI * 2, drift: 0.4 + rng() * 1.2 }));

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const rect = wrap.getBoundingClientRect();
      const W = rect.width, H = rect.height;
      if (W < 10 || H < 10) return;
      const st = s.style;
      const t = (now - s.t0) / 1000;

      /* morph progress */
      if (s.morphFrom !== s.morphTo) {
        const p = Math.min(1, (now - s.morphStart) / MORPH_MS);
        const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        s.morphT = s.morphFrom + (s.morphTo - s.morphFrom) * eased;
        if (p >= 1) {
          s.morphFrom = s.morphTo;
          const mode: ViewMode = s.morphTo === 1 ? "top" : "front";
          if (s.settledMode !== mode) { s.settledMode = mode; cbRef.current?.(mode); }
        }
      }
      const mt = s.morphT;
      const topness = mt; // 0 front, 1 top

      /* sky */
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, st.sky[0]); sky.addColorStop(1, st.sky[1]);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

      /* background stars fade as we go top-down */
      ctx.save();
      ctx.globalAlpha = 1 - topness * 0.85;
      for (const b of s.bgStars) {
        const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4 + b.ph));
        ctx.globalAlpha = tw * (1 - topness * 0.85);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(b.x * W, b.y * H, b.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      /* moon */
      ctx.save();
      ctx.globalAlpha = 1 - topness;
      const mx = W * 0.82, my = H * 0.12;
      ctx.fillStyle = "rgba(255,244,214,0.16)";
      ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fdf3d0";
      ctx.beginPath(); ctx.arc(mx, my, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = st.sky[0];
      ctx.beginPath(); ctx.arc(mx + 10, my - 5, 18, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const treeCx = W * 0.5;
      const treeTop = H * 0.04;
      const treeH = H * 0.9;
      const treeW = Math.min(W * 0.86, treeH * 0.92);
      const unit = Math.min(W, H);
      const X = (n: number) => treeCx + (n - 0.5) * treeW;
      const Y = (n: number) => treeTop + n * treeH;

      /* ground shadow / snow ground */
      ctx.save();
      ctx.globalAlpha = 1 - topness;
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      ctx.beginPath(); ctx.ellipse(treeCx, Y(0.93), treeW * 0.44, H * 0.028, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      /* ---------- QR geometry ---------- */
      const qrBox = Math.min(W, H) * 0.92;
      const qrX = (W - qrBox) / 2;
      const qrY = (H - qrBox) / 2;

      /* ---------- particles ---------- */
      const matrix = s.matrix;
      const quiet = 2;
      const gridSize = matrix ? matrix.size + quiet * 2 : 0;
      const cell = matrix ? qrBox / gridSize : 0;

      /* plate shadow + plate (fades in near the end of morph) */
      if (matrix) {
        const plateA = Math.max(0, (topness - 0.55) / 0.45);
        ctx.save();
        ctx.globalAlpha = plateA * 0.35;
        ctx.fillStyle = "#000000";
        roundRect(ctx, qrX + 6, qrY + 10, qrBox, qrBox, 14); ctx.fill();
        ctx.globalAlpha = plateA;
        ctx.fillStyle = "#ffffff";
        roundRect(ctx, qrX, qrY, qrBox, qrBox, 14); ctx.fill();
        ctx.restore();
      }

      /* per-particle positions */
      const pScale = Math.max(0.5, Math.min(1.2, Math.min(W, H) / 760));
      const pos = s.particles.map((p) => particlePos(p, mt, X, Y, qrX, qrY, cell, quiet, t, pScale));

      /* tree silhouette (front) */
      if (topness < 0.98) {
        ctx.save();
        ctx.globalAlpha = 1 - topness;
        drawTreeBody(ctx, st, X, Y, treeW, unit, t, s.showBaubles);
        ctx.restore();
      }

      /* garland + baubles (front, under particles lightly) */
      if (topness < 0.6) {
        ctx.save();
        ctx.globalAlpha = (1 - topness) * (topness > 0.25 ? (0.6 - topness) / 0.35 : 1);
        drawGarland(ctx, st, X, Y, t);
        ctx.restore();
      }

      /* particles */
      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        const pt = pos[i];
        const r = pt.r;
        if (r < 0.3) continue;
        ctx.save();
        if (p.kind === "light") {
          const tw = 0.55 + 0.45 * Math.sin(t * 3 + p.phase);
          ctx.globalAlpha = pt.alpha * (topness > 0.85 ? Math.max(0, 1 - (topness - 0.85) / 0.15) : 1);
          const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r * 3.2);
          grad.addColorStop(0, p.color);
          grad.addColorStop(0.35, hexA(p.color, 0.55 * tw));
          grad.addColorStop(1, hexA(p.color, 0));
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(0.7, r * 0.45), 0, Math.PI * 2); ctx.fill();
        } else if (p.kind === "bauble") {
          ctx.globalAlpha = pt.alpha;
          const g = ctx.createRadialGradient(pt.x - r * 0.35, pt.y - r * 0.35, r * 0.1, pt.x, pt.y, r);
          g.addColorStop(0, lighten(p.color, 0.55));
          g.addColorStop(0.45, p.color);
          g.addColorStop(1, darken(p.color, 0.35));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.beginPath(); ctx.arc(pt.x - r * 0.32, pt.y - r * 0.34, r * 0.22, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.globalAlpha = pt.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      /* crisp QR modules drawn last so the settled code is pure */
      if (matrix) {
        const crisp = Math.max(0, (topness - 0.72) / 0.28);
        if (crisp > 0) {
          ctx.save();
          ctx.globalAlpha = crisp;
          ctx.fillStyle = "#000000";
          for (let gy = 0; gy < matrix.size; gy++) {
            const row = matrix.modules[gy];
            for (let gx = 0; gx < matrix.size; gx++) {
              if (row[gx]) ctx.fillRect(qrX + (gx + quiet) * cell, qrY + (gy + quiet) * cell, cell + 0.5, cell + 0.5);
            }
          }
          ctx.restore();
        }
      }

      /* star (front) */
      if (topness < 0.7) {
        ctx.save();
        ctx.globalAlpha = 1 - topness / 0.7;
        const sx = X(0.5), sy = Y(0.115);
        const pulse = 1 + 0.06 * Math.sin(t * 2.2);
        const R = unit * 0.045 * pulse;
        const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * 3);
        glow.addColorStop(0, hexA(st.star, 0.5));
        glow.addColorStop(1, hexA(st.star, 0));
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(sx, sy, R * 3, 0, Math.PI * 2); ctx.fill();
        starPath(ctx, sx, sy, R);
        ctx.fillStyle = st.star; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.stroke();
        ctx.restore();
      }

      /* presents (front) */
      if (topness < 0.5) {
        ctx.save();
        ctx.globalAlpha = 1 - topness / 0.5;
        drawPresents(ctx, X, Y, treeW);
        ctx.restore();
      }

      /* glitch slices */
      if (st.glitch && topness < 0.9) {
        ctx.save();
        ctx.globalAlpha = (1 - topness) * 0.5;
        const sliceY = Y(0.3 + 0.4 * ((t * 0.7) % 1));
        ctx.fillStyle = "#ff2fd6";
        ctx.fillRect(X(0.2), sliceY, treeW * 0.6, 3);
        ctx.fillStyle = "#00e5ff";
        ctx.fillRect(X(0.3), sliceY + 6, treeW * 0.5, 3);
        ctx.restore();
      }

      /* snowfall */
      if (s.snowfall) {
        ctx.save();
        ctx.globalAlpha = 1 - topness * 0.9;
        ctx.fillStyle = "#ffffff";
        const dt = Math.min(0.05, (now - s.lastFrame) / 1000 || 0.016);
        for (const f of s.snow) {
          f.y += f.sp * dt;
          f.x += Math.sin(t * 0.8 + f.ph) * 0.0006 * f.drift;
          if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
          if (f.x < -0.02) f.x = 1.02; if (f.x > 1.02) f.x = -0.02;
          ctx.globalAlpha = (0.35 + 0.6 * (f.r / 3.4)) * (1 - topness * 0.9);
          ctx.beginPath(); ctx.arc(f.x * W, f.y * H, f.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      s.lastFrame = now;
    };

    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={wrapRef} className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-label="Christmas tree that transforms into a QR code" />
    </div>
  );
}

/* ================= particle construction ================= */
function buildParticles(style: TreeStyle, matrix: QrMatrix | null, showBaubles: boolean): Particle[] {
  const rng = mulberry32(1337);
  const particles: Particle[] = [];

  const darkCells: { gx: number; gy: number }[] = [];
  if (matrix) {
    for (let y = 0; y < matrix.size; y++)
      for (let x = 0; x < matrix.size; x++)
        if (matrix.modules[y][x]) darkCells.push({ gx: x, gy: y });
  }
  // deterministic shuffle of targets
  for (let i = darkCells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [darkCells[i], darkCells[j]] = [darkCells[j], darkCells[i]];
  }
  let targetIdx = 0;
  const nextTarget = () => {
    if (targetIdx >= darkCells.length) return null;
    return darkCells[targetIdx++];
  };

  const add = (kind: Kind, fx: number, fy: number, color: string, radiusN: number, delay: number) => {
    const tg = nextTarget();
    particles.push({
      kind, fx, fy,
      gx: tg ? tg.gx : -1, gy: tg ? tg.gy : -1,
      color, radiusN, phase: rng() * Math.PI * 2, delay, baubleIdx: -1,
    });
  };

  /* foliage sparkle particles inside the silhouette */
  let placed = 0, guard = 0;
  const foliageTarget = Math.floor(darkCells.length * 0.62);
  while (placed < foliageTarget && guard++ < foliageTarget * 30) {
    const x = 0.08 + rng() * 0.84;
    const y = 0.14 + rng() * 0.72;
    if (!inTree(x, y)) continue;
    const depth = rng();
    const color = style.sparkle[Math.floor(rng() * style.sparkle.length)];
    add("foliage", x, y + Math.sin(rng() * 6) * 0.004, color, 0.003 + depth * 0.005, rng() * 0.35);
    placed++;
  }

  /* garland lights */
  for (let tier = 0; tier < 3; tier++) {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const p = garlandPoint((i + 0.5) / n, tier);
      const color = style.lights[i % style.lights.length];
      add("light", p.x, p.y, color, 0.0075, 0.1 + (i / n) * 0.4 + tier * 0.08);
    }
  }

  /* baubles */
  if (showBaubles) {
    const spots: Pt[] = [];
    for (let i = 0; i < 26; i++) {
      const e = edgePoint(rng);
      spots.push({ x: e.x * 0.92 + 0.04, y: e.y });
    }
    // a few inner ones too
    for (let i = 0; i < 10; i++) {
      const tier = TIERS[Math.floor(rng() * 3)];
      const yN = tier.top + (tier.bot - tier.top) * (0.45 + rng() * 0.45);
      const hw = tierHalfWidthAt(tier, yN);
      spots.push({ x: 0.5 + (rng() * 2 - 1) * hw * 0.7, y: yN });
    }
    spots.forEach((sp, i) => {
      const color = style.baubles[i % style.baubles.length];
      add("bauble", sp.x, sp.y, color, 0.0105 + rng() * 0.005, rng() * 0.45);
      particles[particles.length - 1].baubleIdx = i;
    });
  }

  /* extra sparkles near edges */
  for (let i = 0; i < 60; i++) {
    const e = edgePoint(rng);
    add("sparkle", e.x, e.y, style.sparkle[Math.floor(rng() * style.sparkle.length)], 0.005 + rng() * 0.005, rng() * 0.5);
  }

  return particles;
}

function particlePos(
  p: Particle, mt: number,
  X: (n: number) => number, Y: (n: number) => number,
  qrX: number, qrY: number, cell: number, quiet: number,
  t: number,
  pScale: number,
): { x: number; y: number; r: number; alpha: number } {
  const fx = X(p.fx), fy = Y(p.fy);
  const baseR = Math.max(1.2, p.radiusN * 900 * pScale);
  if (p.gx < 0 || cell <= 0) {
    // no QR target: drift away and fade during morph
    const drift = mt * 60;
    return { x: fx + Math.sin(p.phase) * drift * 0.4, y: fy - drift * 0.3, r: baseR * (1 - mt * 0.6), alpha: 1 - mt };
  }
  const tx = qrX + (p.gx + quiet + 0.5) * cell;
  const ty = qrY + (p.gy + quiet + 0.5) * cell;

  // per-particle staggered local progress
  const local = Math.max(0, Math.min(1, (mt - p.delay * 0.55) / Math.max(0.05, 1 - p.delay * 0.55)));
  const e = local < 0.5 ? 4 * local * local * local : 1 - Math.pow(-2 * local + 2, 3) / 2;

  const arc = Math.sin(e * Math.PI) * 46;
  const x = fx + (tx - fx) * e;
  const y = fy + (ty - fy) * e - arc;
  const targetR = cell * 0.52;
  const r = baseR + (targetR - baseR) * e;
  const twinkle = p.kind === "light" ? 0.75 + 0.25 * Math.sin(t * 3 + p.phase) : 1;
  // dissolve as the particle lands so the crisp module grid takes over
  const landFade = e < 0.78 ? 1 : Math.max(0, 1 - (e - 0.78) / 0.22);
  const alpha = (1 - e * 0.15) * (p.kind === "light" ? twinkle : 1) * landFade;
  return { x, y, r: Math.max(0.8, r), alpha: Math.min(1, alpha) };
}

/* ================= drawing helpers ================= */
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexA(hex: string, a: number) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}
function shade(hex: string, amt: number) {
  const h = hex.replace("#", "");
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (amt > 0 ? (255 - v) * amt : v * amt))));
  const r = f(parseInt(h.slice(0, 2), 16)), g = f(parseInt(h.slice(2, 4), 16)), b = f(parseInt(h.slice(4, 6), 16));
  return `rgb(${r},${g},${b})`;
}
const lighten = (c: string, a: number) => shade(c, a);
const darken = (c: string, a: number) => shade(c, -a);

function drawTreeBody(ctx: CanvasRenderingContext2D, st: TreeStyle, X: (n: number) => number, Y: (n: number) => number, treeW: number, unit: number, t: number, _baubles: boolean) {
  const grad = ctx.createLinearGradient(0, Y(0.12), 0, Y(0.88));
  grad.addColorStop(0, st.foliage[0]); grad.addColorStop(0.55, st.foliage[1]); grad.addColorStop(1, st.foliage[2]);

  // trunk
  ctx.fillStyle = "#6b4423";
  ctx.fillRect(X(0.5) - treeW * 0.035, Y(0.85), treeW * 0.07, Y(0.93) - Y(0.85));

  for (const tier of TIERS) {
    const topX = X(0.5), topY = Y(tier.top);
    const botY = Y(tier.bot);
    const hwPx = tier.hw * treeW;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    // scalloped bottom edge
    const scallops = 7;
    for (let i = 0; i <= scallops; i++) {
      const fx = 0.5 - tier.hw + (2 * tier.hw * i) / scallops;
      const edge = tierHalfWidthAt(tier, tier.bot) ;
      const px = X(0.5) + (fx - 0.5) * treeW * (edge / tier.hw) * (tier.hw / Math.max(0.001, tier.hw));
      const dip = Math.sin((i / scallops) * Math.PI * scallops) * 0;
      void dip; void px;
    }
    // simpler: straight sides then scalloped hem
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(X(0.5) - hwPx * 0.12, Y(tier.top + (tier.bot - tier.top) * 0.12));
    ctx.lineTo(X(0.5) - hwPx, botY);
    const hemY = botY;
    const n = 8;
    for (let i = 1; i <= n; i++) {
      const px = X(0.5) - hwPx + (2 * hwPx * i) / n;
      const py = hemY + (i % 2 === 0 ? unit * 0.012 : unit * 0.028);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(X(0.5) + hwPx * 0.12, Y(tier.top + (tier.bot - tier.top) * 0.12));
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    // soft inner shading
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(X(0.5) + hwPx, botY);
    ctx.lineTo(X(0.5) + hwPx * 0.35, botY);
    ctx.closePath(); ctx.fill();

    if (st.neonOutline) {
      ctx.strokeStyle = st.garland;
      ctx.lineWidth = 2;
      ctx.shadowColor = st.garland; ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    if (st.snowCaps) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      const capY = tier.top + (tier.bot - tier.top) * 0.22;
      const capHW = tierHalfWidthAt(tier, capY) * treeW * 0.92;
      ctx.beginPath();
      ctx.moveTo(X(0.5) - capHW, Y(capY));
      ctx.lineTo(X(0.5), topY);
      ctx.lineTo(X(0.5) + capHW, Y(capY));
      ctx.lineTo(X(0.5) + capHW * 0.55, Y(capY + 0.018));
      ctx.lineTo(X(0.5), Y(capY + 0.008));
      ctx.lineTo(X(0.5) - capHW * 0.55, Y(capY + 0.018));
      ctx.closePath(); ctx.fill();
    }
    if (st.lace) {
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      for (let i = 0; i < 14; i++) {
        const lx = X(0.5) - hwPx + (2 * hwPx * i) / 13;
        ctx.beginPath(); ctx.arc(lx, botY + unit * 0.018, unit * 0.006, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // sparkle dust
  ctx.save();
  for (let i = 0; i < 40; i++) {
    const ph = i * 1.7;
    const yy = 0.2 + ((i * 37) % 60) / 100;
    const tier = TIERS.find((tr) => yy >= tr.top && yy <= tr.bot) || TIERS[1];
    const hw = tierHalfWidthAt(tier, yy) * treeW * 0.8;
    const xx = X(0.5) + Math.sin(i * 12.9898) * hw;
    const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2 + ph));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = st.sparkle[i % st.sparkle.length];
    ctx.beginPath(); ctx.arc(xx, Y(yy), 1 + (i % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawGarland(ctx: CanvasRenderingContext2D, st: TreeStyle, X: (n: number) => number, Y: (n: number) => number, t: number) {
  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = hexA(st.garland.startsWith("#") ? st.garland : "#f5c451", 0.85);
  for (let tier = 0; tier < 3; tier++) {
    ctx.beginPath();
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const p = garlandPoint(i / n, tier);
      if (i === 0) ctx.moveTo(X(p.x), Y(p.y)); else ctx.lineTo(X(p.x), Y(p.y));
    }
    ctx.stroke();
  }
  // bulbs
  for (let tier = 0; tier < 3; tier++) {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const p = garlandPoint((i + 0.5) / n, tier);
      const tw = 0.5 + 0.5 * Math.sin(t * 3.2 + i * 1.3 + tier * 2);
      const c = st.lights[i % st.lights.length];
      ctx.fillStyle = hexA(c, 0.35 + 0.4 * tw);
      ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 5.5 + 2.5 * tw, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawPresents(ctx: CanvasRenderingContext2D, X: (n: number) => number, Y: (n: number) => number, treeW: number) {
  const gifts = [
    { x: 0.31, w: 0.13, h: 0.09, box: "#c0392b", rib: "#f5c451" },
    { x: 0.67, w: 0.16, h: 0.11, box: "#1d6fb8", rib: "#ffffff" },
    { x: 0.57, w: 0.1, h: 0.07, box: "#27ae60", rib: "#f9e79f" },
    { x: 0.41, w: 0.09, h: 0.06, box: "#8e44ad", rib: "#f5c451" },
  ];
  ctx.save();
  for (const g of gifts) {
    const bw = g.w * treeW, bh = g.h * treeW;
    const bx = X(g.x) - bw / 2, by = Y(0.915) - bh;
    ctx.fillStyle = g.box;
    roundRect(ctx, bx, by, bw, bh, 3); ctx.fill();
    ctx.fillStyle = g.rib;
    ctx.fillRect(bx + bw / 2 - 2, by, 4, bh);
    ctx.fillRect(bx, by + bh * 0.32, bw, 3);
    ctx.fillStyle = hexA(g.rib, 0.9);
    ctx.beginPath(); ctx.arc(bx + bw / 2 - 4, by - 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx + bw / 2 + 4, by - 2, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
