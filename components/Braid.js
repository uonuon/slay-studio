// The site's signature: an ombré braid that hangs down the page like a real
// one. Built from the same alternating leaf-shaped lobes as the Slay Studio
// "S" logo. Pure SVG, deterministic (safe for SSR), purely decorative.
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const STOPS = [
  [0, [58, 34, 48]],     // natural dark root
  [0.3, [122, 32, 82]],  // berry
  [0.62, [255, 46, 136]],// neon pink
  [1, [250, 214, 226]],  // petal tip
];
const colorAt = (t) => {
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [t0, c0] = STOPS[i - 1], [t1, c1] = STOPS[i];
      return `rgb(${mix(c0, c1, (t - t0) / (t1 - t0)).join(",")})`;
    }
  }
  return "rgb(250,214,226)";
};

export default function Braid({ lobes = 34, className = "" }) {
  const step = 19, top = 26, W = 120;
  const items = [];
  for (let i = 0; i < lobes; i++) {
    const t = i / (lobes - 1);
    const taper = 1 - 0.42 * t * t;                 // thins toward the tip
    const sway = Math.sin(t * Math.PI * 1.6) * 9;   // gentle S, like it's hanging
    const side = i % 2 ? 1 : -1;
    items.push({ i, y: top + i * step, cx: W / 2 + sway, side, taper, fill: colorAt(t) });
  }
  const last = items[items.length - 1];
  const tieY = last.y + 34 * last.taper;
  const H = tieY + 96;
  return (
    <svg className={"braid " + className} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      {/* the clip it hangs from */}
      <rect className="braid-clip" x={W / 2 - 17} y="4" width="34" height="20" rx="7" />
      {items.map(({ i, y, cx, side, taper, fill }) => (
        <g key={i} transform={`translate(${cx + side * 15 * taper} ${y}) rotate(${side * 38}) scale(${taper})`}>
          <path className="braid-lobe" style={{ animationDelay: `${0.5 + i * 0.035}s` }} fill={fill}
            d="M0 0C13 11 13 31 0 44C-13 31 -13 11 0 0Z" />
        </g>
      ))}
      {/* tie + loose ends */}
      <g className="braid-end" style={{ animationDelay: `${0.5 + lobes * 0.035}s` }}>
        <rect x={last.cx - 8} y={tieY} width="16" height="9" rx="4.5" fill="#FF2E88" />
        {[-10, -4, 2, 8].map((dx, k) => (
          <path key={k} d={`M${last.cx + dx * 0.4} ${tieY + 9}q${dx * 0.9} 34 ${dx * 1.7} ${62 + (k % 2) * 14}`}
            fill="none" stroke="#FAD6E2" strokeWidth="2.6" strokeLinecap="round" opacity={0.9 - k * 0.08} />
        ))}
      </g>
    </svg>
  );
}
