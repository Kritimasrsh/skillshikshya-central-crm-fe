/**
 * Confetti for the CRM's wins: a confirmed enrollment ("big") or a recorded
 * payment ("small"). Drawn on a canvas over the page that clicks pass through,
 * removed when the last piece has fallen. Nothing with reduced motion.
 */

/** SkillShikshya greens, with gold for the money. */
const COLORS = ["#1da077", "#1a926c", "#1daa7e", "#6fcbaa", "#b9e2d5", "#facc15", "#fde68a"];

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  spin: number;
  angle: number;
  /** Ribbons flutter: their width swings as they turn. */
  wobble: number;
  wobbleSpeed: number;
  round: boolean;
  life: number;
}

const GRAVITY = 0.32;
const DRAG = 0.985;
const LIFE_MS = 2200;

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** A cannon of pieces from (x, y), aimed at `aim` radians (0 = right, -π/2 = up). */
function cannon(x: number, y: number, aim: number, count: number, power: number): Piece[] {
  return Array.from({ length: count }, () => {
    const angle = aim + (Math.random() - 0.5) * 0.9;
    const speed = power * (0.55 + Math.random() * 0.6);
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 7,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      spin: (Math.random() - 0.5) * 0.3,
      angle: Math.random() * Math.PI * 2,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.08 + Math.random() * 0.12,
      round: Math.random() < 0.3,
      life: LIFE_MS * (0.75 + Math.random() * 0.25),
    };
  });
}

export function celebrate(size: "big" | "small" = "big") {
  if (typeof document === "undefined" || reducedMotion()) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:90";
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);

  const power = Math.max(18, Math.min(31, h / 26));
  const pieces =
    size === "big"
      ? [
          // Two cannons from the bottom corners, curving in towards the middle.
          ...cannon(0, h, -Math.PI / 3, 80, power),
          ...cannon(w, h, (-2 * Math.PI) / 3, 80, power),
        ]
      : cannon(w / 2, h, -Math.PI / 2, 50, power * 0.9);

  const start = performance.now();
  let last = start;

  function frame(now: number) {
    const dt = Math.min(2, (now - last) / 16.7);
    last = now;
    const age = now - start;
    ctx!.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of pieces) {
      if (age > p.life) continue;
      alive++;
      p.vx *= DRAG;
      p.vy = p.vy * DRAG + GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      p.wobble += p.wobbleSpeed * dt;
      // Fade out over the last third of each piece's life.
      const left = 1 - age / p.life;
      ctx!.globalAlpha = Math.min(1, left * 3);
      ctx!.fillStyle = p.color;
      ctx!.save();
      ctx!.translate(p.x, p.y);
      ctx!.rotate(p.angle);
      if (p.round) {
        ctx!.beginPath();
        ctx!.arc(0, 0, p.size / 2.6, 0, Math.PI * 2);
        ctx!.fill();
      } else {
        const width = p.size * Math.abs(Math.cos(p.wobble));
        ctx!.fillRect(-width / 2, -p.size / 4, width, p.size / 2);
      }
      ctx!.restore();
    }
    if (alive > 0) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}
