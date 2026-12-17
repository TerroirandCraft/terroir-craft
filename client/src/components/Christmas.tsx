import { useEffect, useRef, useState } from "react";

/**
 * Christmas decoration (snow + banner garland).
 * Shown automatically from 1 Dec to 5 Jan (Hong Kong time), then disappears with no action needed.
 * Preview outside the season: add ?xmas=on to the URL (and ?xmas=off to hide).
 */
export function isChristmasSeason(now: Date = new Date()): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get("xmas");
    if (q === "on") return true;
    if (q === "off") return false;
  } catch { /* ignore */ }
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Hong_Kong", month: "numeric", day: "numeric",
  }).formatToParts(now);
  const month = Number(parts.find(p => p.type === "month")?.value);
  const day = Number(parts.find(p => p.type === "day")?.value);
  return month === 12 || (month === 1 && day <= 5);
}

const CSS = `
.xm-deco{position:absolute;top:0;left:50%;transform:translateX(-50%);width:min(100%,1920px);height:100%;pointer-events:none;z-index:25;overflow:hidden}
.xm-deco svg{position:absolute;top:0;left:0;width:100%;height:auto;overflow:visible}
@media (max-width:700px){.xm-deco svg{width:155%;left:-27%}}
.xm-bulb{animation:xm-tw 2.6s ease-in-out infinite}
@keyframes xm-tw{0%,100%{opacity:1}50%{opacity:.35}}
.xm-swing{transform-box:fill-box;transform-origin:50% 0;animation:xm-sw 4.5s ease-in-out infinite}
@keyframes xm-sw{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
.xm-glint{animation:xm-gl 3.2s ease-in-out infinite}
@keyframes xm-gl{0%,100%{opacity:.15}50%{opacity:.95}}
@media (prefers-reduced-motion: reduce){.xm-bulb,.xm-swing,.xm-glint{animation:none}}
`;

/** Garland + lights + ornaments laid over a hero banner. Never blocks clicks. */
export function ChristmasGarland() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host || host.firstChild) return;
    const NS = "http://www.w3.org/2000/svg", W = 1600, H = 300;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("aria-hidden", "true");
    const el = (n: string, a: Record<string, any>, p?: Element) => {
      const e = document.createElementNS(NS, n);
      for (const k in a) e.setAttribute(k, String(a[k]));
      (p || svg).appendChild(e);
      return e;
    };
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const defs = el("defs", {});
    const glow = el("filter", { id: "xm-gl", x: "-100%", y: "-100%", width: "300%", height: "300%" }, defs);
    el("feGaussianBlur", { stdDeviation: "4" }, glow);
    const sh = el("filter", { id: "xm-ds", x: "-30%", y: "-30%", width: "160%", height: "170%" }, defs);
    el("feDropShadow", { dx: "0", dy: "3", stdDeviation: "2.5", "flood-color": "#000", "flood-opacity": ".45" }, sh);
    const grad = (id: string, stops: [string, string][]) => {
      const g = el("radialGradient", { id, cx: "35%", cy: "30%", r: "75%" }, defs);
      stops.forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, g));
    };
    grad("xm-gold", [["0", "#fff3c4"], [".45", "#e3b85c"], ["1", "#8f6a22"]]);
    grad("xm-red", [["0", "#ff8a8a"], [".45", "#c0262d"], ["1", "#6d0f18"]]);
    grad("xm-grn", [["0", "#8fd1a2"], [".45", "#2a7a4b"], ["1", "#0f3d25"]]);
    const GR: Record<string, string> = { gold: "url(#xm-gold)", red: "url(#xm-red)", grn: "url(#xm-grn)" };

    const swags: [number, number, number][] = [[-40, 330, 30], [330, 720, 24], [720, 1110, 22], [1110, 1500, 24], [1500, 1650, 28]];
    const y0 = -6;
    const gLayer = el("g", { filter: "url(#xm-ds)" });
    const needles = el("g", {});
    const pts: { x: number; y: number }[] = [];
    swags.forEach(([a, b, sag]) => {
      const mx = (a + b) / 2;
      el("path", { d: `M${a},${y0} Q${mx},${y0 + sag * 2} ${b},${y0}`, fill: "none", stroke: "#173f2a", "stroke-width": 12, "stroke-linecap": "round" }, gLayer);
      for (let i = 0; i <= 120; i++) {
        const t = i / 120;
        const x = (1 - t) * (1 - t) * a + 2 * (1 - t) * t * mx + t * t * b;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * y0;
        const dx = 2 * (1 - t) * (mx - a) + 2 * t * (b - mx);
        const dy = 2 * (1 - t) * (sag * 2) + 2 * t * (-sag * 2);
        const ang = Math.atan2(dy, dx);
        for (let k = 0; k < 2; k++) {
          const off = (rnd() - .5) * 7, len = 6 + rnd() * 6, th = ang + Math.PI / 2 + (rnd() - .5) * 1.5;
          const px = x + Math.cos(ang + Math.PI / 2) * off, py = y + Math.sin(ang + Math.PI / 2) * off;
          el("line", { x1: px, y1: py, x2: px + Math.cos(th) * len, y2: py + Math.sin(th) * len, stroke: rnd() > .5 ? "#2f7d4d" : "#1f5a37", "stroke-width": 2.4, "stroke-linecap": "round" }, needles);
        }
        if (i % 6 === 3) pts.push({ x, y: y + 8 });
      }
    });
    gLayer.appendChild(needles);

    const deco = el("g", {});
    swags.forEach(([a, b, sag]) => {
      const mx = (a + b) / 2;
      for (let i = 0; i < 7; i++) {
        const t = .1 + i * .13 + rnd() * .05;
        const x = (1 - t) * (1 - t) * a + 2 * (1 - t) * t * mx + t * t * b;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * y0;
        if (i % 2 === 0) {
          [[0, 0], [7, 3], [-6, 5]].forEach(([dx, dy]) => el("circle", { cx: x + dx, cy: y + dy + 4, r: 4, fill: "#c0262d" }, deco));
          el("circle", { cx: x - 1, cy: y + 3, r: 1.2, fill: "#ffb3b3" }, deco);
        } else {
          el("circle", { cx: x, cy: y + 4, r: 5, fill: "url(#xm-gold)" }, deco);
        }
      }
    });

    const lights = el("g", {});
    const cols = ["#ff4d4d", "#ffd36b", "#fff2cf", "#5ee08a", "#ff8ad0"];
    let li = 0;
    pts.forEach((p, idx) => {
      if (idx % 2) return;
      const c = cols[li % cols.length], dl = (li * 0.37) % 2.6; li++;
      const len = 9 + ((li * 7) % 6);
      el("line", { x1: p.x, y1: p.y, x2: p.x, y2: p.y + len, stroke: "#143626", "stroke-width": 1.6 }, lights);
      const g = el("g", { class: "xm-bulb", style: `animation-delay:-${dl}s` }, lights);
      el("circle", { cx: p.x, cy: p.y + len + 7, r: 13, fill: c, opacity: .55, filter: "url(#xm-gl)" }, g);
      el("ellipse", { cx: p.x, cy: p.y + len + 7, rx: 5, ry: 7.5, fill: c }, g);
      el("ellipse", { cx: p.x - 1.6, cy: p.y + len + 4, rx: 1.4, ry: 2.4, fill: "#fff", opacity: .85 }, g);
      el("rect", { x: p.x - 2.6, y: p.y + len - 1, width: 5.2, height: 4, rx: 1, fill: "#2c2c2c" }, lights);
    });

    const bow = (x: number, y: number, sc: number) => {
      const g = el("g", { transform: `translate(${x},${y}) scale(${sc})`, filter: "url(#xm-ds)" });
      el("path", { d: "M0,0 C-30,-26 -48,-6 -34,12 C-24,22 -8,10 0,0Z", fill: "#b3202a" }, g);
      el("path", { d: "M0,0 C30,-26 48,-6 34,12 C24,22 8,10 0,0Z", fill: "#b3202a" }, g);
      el("path", { d: "M-4,6 L-20,44 L-8,38 L-2,50 L4,10Z", fill: "#8e1520" }, g);
      el("path", { d: "M4,6 L20,44 L8,38 L2,50 L-4,10Z", fill: "#8e1520" }, g);
      el("path", { d: "M-28,-3 C-20,-8 -12,-4 -4,2", stroke: "#e8434d", "stroke-width": 2, fill: "none" }, g);
      el("path", { d: "M28,-3 C20,-8 12,-4 4,2", stroke: "#e8434d", "stroke-width": 2, fill: "none" }, g);
      el("circle", { cx: 0, cy: 2, r: 8, fill: "#8e1520" }, g);
      el("circle", { cx: -2, cy: 0, r: 2.4, fill: "#e8434d" }, g);
    };
    [330, 720, 1110, 1500].forEach(x => bow(x, y0 + 2, .7));

    const orn = (x: number, y: number, len: number, r: number, fill: string, delay: number, band: number) => {
      const g = el("g", { class: "xm-swing", style: `animation-delay:-${delay}s` });
      el("line", { x1: x, y1: y, x2: x, y2: y + len, stroke: "#d9b866", "stroke-width": 1.5 }, g);
      el("rect", { x: x - 4, y: y + len - 3, width: 8, height: 7, rx: 1.5, fill: "#c9a05a" }, g);
      el("circle", { cx: x, cy: y + len + r + 2, r, fill: GR[fill], filter: "url(#xm-ds)" }, g);
      el("ellipse", { cx: x - r * .35, cy: y + len + r * .55, rx: r * .18, ry: r * .28, fill: "#fff", opacity: .7 }, g);
      if (band) el("path", { d: `M${x - r * .82},${y + len + r + 2} Q${x},${y + len + r + 2 + r * .45} ${x + r * .82},${y + len + r + 2}`, stroke: "#f5dc9a", "stroke-width": 2.2, fill: "none", opacity: .85 }, g);
    };
    ([[60, 22, 46, 14, "gold", 1.4, 0], [150, 34, 40, 17, "red", 0, 1], [262, 38, 22, 13, "grn", .8, 0], [1470, 36, 30, 14, "gold", .3, 0], [1540, 30, 56, 17, "red", 1.9, 1], [1600, 20, 30, 12, "grn", 2.4, 0]] as [number, number, number, number, string, number, number][])
      .forEach(a => orn(...a));

    const gl = el("g", {});
    [[262, 92], [150, 120], [1540, 150], [60, 95]].forEach(([x, y], i) => {
      el("path", { class: "xm-glint", style: `animation-delay:-${i * .7}s`, d: `M${x},${y - 9} L${x + 2},${y - 2} L${x + 9},${y} L${x + 2},${y + 2} L${x},${y + 9} L${x - 2},${y + 2} L${x - 9},${y} L${x - 2},${y - 2}Z`, fill: "#fff" }, gl);
    });

    host.appendChild(svg);
  }, []);
  return (
    <>
      <style>{CSS}</style>
      <div ref={ref} className="xm-deco" aria-hidden="true" />
    </>
  );
}

/** Falling snow over the whole viewport, with an on/off switch. */
export function ChristmasSnow() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !on) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, raf = 0, last = performance.now();
    type F = { x: number; y: number; r: number; vy: number; vx: number; ph: number; sw: number; a: number };
    let flakes: F[] = [];
    const mk = (init: boolean): F => {
      const z = Math.random();
      return { x: Math.random() * w, y: init ? Math.random() * h : -10, r: 1.4 + z * 3.6, vy: 22 + z * 55, vx: (Math.random() - .5) * 14, ph: Math.random() * 6.28, sw: .4 + Math.random() * .9, a: .55 + z * .4 };
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(120, Math.max(45, w / 14)));
      flakes = Array.from({ length: n }, () => mk(true));
    };
    const draw = (t: number) => {
      const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
      ctx.clearRect(0, 0, w, h);
      const wind = Math.sin(t / 4200) * 14;
      for (const f of flakes) {
        f.y += f.vy * dt; f.x += (f.vx + wind) * dt + Math.sin(t / 900 * f.sw + f.ph) * .35;
        if (f.y > h + 10 || f.x < -20 || f.x > w + 20) { Object.assign(f, mk(false)); f.x = Math.random() * w; }
        ctx.shadowColor = "rgba(90,120,170,.65)"; ctx.shadowBlur = 4;
        ctx.fillStyle = `rgba(255,255,255,${f.a})`; ctx.strokeStyle = `rgba(140,165,200,${f.a * .7})`; ctx.lineWidth = .8;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill(); ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    size();
    window.addEventListener("resize", size);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, [on]);

  return (
    <>
      {on && <canvas ref={canvasRef} aria-hidden="true" style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 45 }} />}
      <button
        type="button"
        onClick={() => setOn(v => !v)}
        aria-pressed={on}
        className="fixed left-3 bottom-3 z-[46] flex items-center gap-2 rounded-full border bg-white/95 px-3 py-2 text-xs font-medium shadow-md backdrop-blur"
        style={{ color: on ? "#5c1a24" : "#8a8083", borderColor: "#d9d0c6" }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 2v20M4 6.5l16 11M20 6.5l-16 11M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" /></svg>
        <span>飄雪 {on ? "On" : "Off"}</span>
      </button>
    </>
  );
}

/** Snow bank along the bottom edge of the hero banner + "Merry Christmas" ribbon. */
export function ChristmasSnowBank() {
  return (
    <>
      <div className="xm-deco" aria-hidden="true" style={{ zIndex: 26 }}>
        <svg viewBox="0 0 1600 60" preserveAspectRatio="none" style={{ position: "absolute", bottom: 0, top: "auto", left: 0, width: "100%", height: "clamp(22px, 4.2vw, 56px)" }}>
          <defs>
            <linearGradient id="xm-bank" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#e3ebf5" />
            </linearGradient>
            <filter id="xm-bank-sh" x="-5%" y="-40%" width="110%" height="180%"><feDropShadow dx="0" dy="-2" stdDeviation="3" floodColor="#000" floodOpacity=".25" /></filter>
          </defs>
          <path filter="url(#xm-bank-sh)" fill="url(#xm-bank)" d="M0,60 L0,30 C60,10 110,14 170,26 C240,40 300,6 380,12 C460,18 500,40 590,30 C680,20 720,4 810,10 C900,16 950,42 1040,32 C1130,22 1180,6 1260,12 C1340,18 1400,38 1480,26 C1530,18 1570,14 1600,22 L1600,60 Z" />
          <g fill="#ffffff" opacity=".9">
            <ellipse cx="250" cy="22" rx="42" ry="7" /><ellipse cx="700" cy="16" rx="55" ry="8" /><ellipse cx="1150" cy="18" rx="48" ry="7" /><ellipse cx="1450" cy="26" rx="40" ry="6" />
          </g>
        </svg>
      </div>
      <div className="xm-ribbon" aria-hidden="true">
        <span>Merry Christmas</span><i>聖誕快樂</i>
      </div>
      <style>{`
.xm-ribbon{display:none;position:absolute;left:clamp(16px,2.4vw,40px);bottom:clamp(6px,.9vw,12px);z-index:27;pointer-events:none;align-items:center;gap:10px;padding:5px 30px 5px 26px;color:#fff6dc;background:linear-gradient(#b3202a,#8e1520);font:italic 600 15px 'Cormorant Garamond',serif;letter-spacing:.04em;clip-path:polygon(0 0,100% 0,calc(100% - 12px) 50%,100% 100%,0 100%,12px 50%);filter:drop-shadow(0 3px 4px rgba(0,0,0,.4));box-shadow:inset 0 0 0 1px #e3b85c}
.xm-ribbon i{font:500 12px 'Noto Sans TC','DM Sans',sans-serif;font-style:normal;color:#ffe3a3}
@media (min-width:1024px){.xm-ribbon{display:flex}}
`}</style>
    </>
  );
}

/** Santa hat resting on the corner of the header logo. */
export function ChristmasHat() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 80" style={{ position: "absolute", left: "6%", top: "-27%", width: "19%", height: "auto", pointerEvents: "none", transform: "rotate(-14deg)", transformOrigin: "50% 100%", filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,.35))" }}>
      <path d="M10,66 C14,28 34,6 62,10 C74,12 80,24 86,34 C92,44 94,56 92,66 Z" fill="#c0262d" />
      <path d="M10,66 C14,28 34,6 62,10 C58,30 40,52 10,66Z" fill="#d93a42" opacity=".55" />
      <rect x="4" y="62" width="94" height="16" rx="8" fill="#ffffff" />
      <circle cx="88" cy="32" r="9" fill="#ffffff" />
    </svg>
  );
}
