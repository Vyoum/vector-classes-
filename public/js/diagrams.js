// Physics and drawings. Pure functions: the build uses them for the first paint and
// the browser uses them again as people drag. Nothing here touches the page.
// Drawn the way exam papers draw: thin black line, hatched ground, italic symbols.

export const g = 9.8;
const rad = (d) => (d * Math.PI) / 180;

/** Launch from level ground, no air resistance. Speed in m/s, angle in degrees. */
export function projectile(speed, angle) {
  const vx = speed * Math.cos(rad(angle));
  const vy = speed * Math.sin(rad(angle));
  const time = (2 * vy) / g;
  return { vx, vy, time, range: vx * time, height: (vy * vy) / (2 * g) };
}

/** Power sent along a line of total resistance R. Power in W, voltage in V, R in ohms. */
export function transmission(volts, power = 4000, R = 1.5) {
  const current = power / volts;
  const loss = current * current * R;
  return { current, drop: current * R, loss, share: loss / power };
}

/** Circular orbit at an altitude in km. Constants as printed on the NSW HSC data sheet. */
export function orbit(altitude) {
  const GM = 6.67e-11 * 6.0e24;
  const r = 6.371e6 + altitude * 1000;
  const v = Math.sqrt(GM / r);
  return { r, field: GM / (r * r), v, minutes: (2 * Math.PI * r) / v / 60 };
}

const n = (x) => Math.round(x * 10) / 10;

/** A thin line with a slim filled head. */
export function arrow(x1, y1, x2, y2, { both = false, cls = '' } = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const h = Math.min(12, len * 0.45);
  const head = (x, y, d) => `<path class="solid" d="M${n(x)} ${n(y)}L${n(x - d * ux * h - uy * 3.6)} ${n(y - d * uy * h + ux * 3.6)}L${n(x - d * ux * h + uy * 3.6)} ${n(y - d * uy * h - ux * 3.6)}Z"/>`;
  const cut = h * 0.8;
  return `<g class="${cls}"><path d="M${n(x1 + (both ? ux * cut : 0))} ${n(y1 + (both ? uy * cut : 0))}L${n(x2 - ux * cut)} ${n(y2 - uy * cut)}"/>${head(x2, y2, 1)}${both ? head(x1, y1, -1) : ''}</g>`;
}

const sym = (t) => `<tspan class="sym">${t}</tspan>`;
const label = (x, y, t, anchor = 'start') => `<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}">${t}</text>`;
const hatch = (x1, x2, y, step = 11) => {
  let d = `M${x1} ${y}H${x2}`;
  for (let x = x1 + 8; x <= x2; x += step) d += `M${n(x)} ${y}l-7 8`;
  return `<path d="${d}"/>`;
};

/** Figure 1: the kicked ball, with its highest point marked P. */
export function kickSVG(speed = 15, angle = 55) {
  const p = projectile(speed, angle);
  const k = 20.5;
  const x0 = 46;
  const ground = 224;
  const at = (t) => [x0 + p.vx * t * k, ground - (p.vy * t - (g * t * t) / 2) * k];
  const [ax, ay] = at(p.time / 2);
  const [ex] = at(p.time);
  const tip = [x0 + p.vx * 6.6, ground - p.vy * 6.6];
  let balls = '';
  for (let t = 0.25; t < p.time - 0.05; t += 0.25) { const [x, y] = at(t); balls += `<circle class="ball" cx="${n(x)}" cy="${n(y)}" r="4.6"/>`; }
  const r = 30;
  return `${hatch(8, 552, ground)}
<path class="dash" d="M${x0} ${ground}Q${n(ax)} ${n(2 * ay - ground)} ${n(ex)} ${ground}"/>
<path class="faint" d="M${n(ax)} ${n(ay)}H${n(ex + 34)}"/>
${balls}<circle class="solid" cx="${n(ax)}" cy="${n(ay)}" r="4.6"/>${label(ax, ay - 12, sym('P'), 'middle')}
<circle class="solid" cx="${x0}" cy="${ground}" r="5"/>
<path d="M${x0 + r} ${ground}A${r} ${r} 0 0 0 ${n(x0 + r * Math.cos(rad(angle)))} ${n(ground - r * Math.sin(rad(angle)))}"/>
${label(x0 + 36, ground - 12, `${angle}°`)}
${arrow(x0, ground, ...tip)}${label(tip[0] - 14, tip[1] - 6, `${speed} m s⁻¹`, 'middle')}
${arrow(ex + 26, ground, ex + 26, ay, { both: true })}${label(ex + 36, (ground + ay) / 2 + 6, sym('h'))}`;
}

/** Where the launch point and scale sit in the drag-it-yourself figure. */
export function throwLayout(W, H) {
  const ground = H - 24;
  const scale = Math.min((W - 70) / 33.5, (ground - 34) / 13.6);
  return { x0: 30, ground, scale, arrowScale: scale * 0.34 + 1.6 };
}
export function throwSVG(W, H, speed, angle) {
  const { x0, ground, scale, arrowScale } = throwLayout(W, H);
  const p = projectile(speed, angle);
  const at = (t) => [x0 + p.vx * t * scale, ground - (p.vy * t - (g * t * t) / 2) * scale];
  const [ax, ay] = at(p.time / 2);
  const [ex] = at(p.time);
  let balls = '';
  for (let t = 0.2; t < p.time - 0.05; t += 0.2) { const [x, y] = at(t); balls += `<circle class="ball" cx="${n(x)}" cy="${n(y)}" r="${W < 500 ? 3.4 : 5}"/>`; }
  let ticks = '';
  for (let m = 0; m <= 30; m += 5) ticks += `<path d="M${n(x0 + m * scale)} ${ground}v6"/>${label(x0 + m * scale, ground + 21, m === 30 ? '30 m' : m, 'middle')}`;
  const tx = x0 + p.vx * arrowScale;
  const ty = ground - p.vy * arrowScale;
  return `<path d="M0 ${ground}H${W}"/>${ticks}
<path class="dash" d="M${x0} ${ground}Q${n(ax)} ${n(2 * ay - ground)} ${n(ex)} ${ground}"/>${balls}
${arrow(ax, ay, ax + p.vx * arrowScale, ay)}${arrow(ax, ay, ax, ay + g * arrowScale * 0.8)}
<circle class="solid" cx="${n(ax)}" cy="${n(ay)}" r="5"/>
${label(ax + p.vx * arrowScale + 8, ay + 5, `${sym('v')} = ${p.vx.toFixed(1)} m s⁻¹`)}
${label(ax + 10, ay + g * arrowScale * 0.5 + 6, W < 500 ? sym('g') : `${sym('g')} = 9.8 m s⁻²`)}
${arrow(x0, ground, tx, ty)}
<g class="grip"><circle class="hit" cx="${n(tx)}" cy="${n(ty)}" r="26"/><circle class="ring" cx="${n(tx)}" cy="${n(ty)}" r="13"/></g>`;
}

/** Generator, line and farmhouse. Heat rises off the wire when power is being wasted. */
export function lineSVG(volts) {
  const { loss } = transmission(volts);
  const y = 74;
  const poles = [120, 262, 404, 546];
  const pole = (x) => `<path d="M${x} 206V54M${x - 22} ${y - 8}H${x + 22}M${x - 16} ${y - 8}v8M${x + 16} ${y - 8}v8M${x} ${y + 12}L${x - 18} ${y - 8}M${x} ${y + 12}L${x + 18} ${y - 8}"/>`;
  const wire = (o) => poles.slice(1).map((x, i) => `M${poles[i] + o} ${y}Q${(poles[i] + x) / 2 + o} ${y + 26} ${x + o} ${y}`).join('');
  let heat = '';
  if (loss > 50) for (const m of [191, 333, 475]) for (const o of [-26, 0, 26]) heat += `M${m + o} ${y - 2}c-5 -6 5 -10 0 -16s5 -10 0 -16`;
  return `${hatch(6, 634, 206)}${poles.map(pole).join('')}
<path d="${wire(-16)}${wire(16)}M52 150C64 110 88 84 ${poles[0] - 16} ${y}M52 150C76 118 108 92 ${poles[0] + 16} ${y}M${poles[3] - 16} ${y}C574 86 588 106 594 134M${poles[3] + 16} ${y}C582 86 596 106 600 131"/>
<path class="heat" d="${heat}"/>
<circle cx="40" cy="172" r="24"/>${label(40, 179, 'G', 'middle')}<path d="M40 196V206"/>
<path d="M568 206V152L600 126L632 152V206M592 206V178H608V206M576 160h10v10h-10z"/>
${label(40, 238, `${volts} V`, 'middle')}${label(333, 238, 'line resistance 1.5 Ω in total', 'middle')}`;
}

/** Earth and a spacecraft, drawn to scale. */
export function orbitSVG(altitude) {
  const o = orbit(altitude);
  const px = 400 / 6371;
  const top = 172;
  const y = top - altitude * px;
  const R = 6371 * px;
  let shade = '';
  for (let a = -27; a <= 27; a += 1.5) { const t = rad(a); shade += `M${n(320 + R * Math.sin(t))} ${n(top + R - R * Math.cos(t))}L${n(320 + (R - 10) * Math.sin(t - 0.012))} ${n(top + R - (R - 10) * Math.cos(t - 0.012))}`; }
  return `<path d="${shade}"/><circle cx="320" cy="${n(top + R)}" r="${n(R)}"/>
<circle class="dash" cx="320" cy="${n(top + R)}" r="${n(R + altitude * px)}"/>
${label(196, top + 66, 'Earth, to scale', 'middle')}
${arrow(332, y, 320 + o.v / 48, y)}${arrow(320, y + 7, 320, y + 7 + o.field * 6.6)}
<g class="craft"><rect x="308" y="${n(y - 7)}" width="24" height="14" rx="3"/><path d="M308 ${n(y)}H300M300 ${n(y - 9)}H262V${n(y + 9)}H300ZM${n(271.5)} ${n(y - 9)}v18M281 ${n(y - 9)}v18M290.5 ${n(y - 9)}v18"/></g>
${label(326 + o.v / 48, y + 6, sym('v'))}${label(332, y + 18 + o.field * 6.6, sym('g'))}`;
}

/** A block on a slope, with its weight. */
export function slopeSVG(angle, mass) {
  const a = rad(angle);
  const x = 214;
  const y0 = 150;
  const top = y0 - (x - 20) * Math.tan(a);
  const cx = 20 + (x - 20) * 0.56;
  const cy = y0 - (cx - 20) * Math.tan(a);
  const u = [Math.cos(a), -Math.sin(a)];
  const v = [-Math.sin(a), -Math.cos(a)];
  const pt = (i, j) => `${n(cx + u[0] * i + v[0] * j)} ${n(cy + u[1] * i + v[1] * j)}`;
  const mid = [cx + v[0] * 15, cy + v[1] * 15];
  return `<path d="M20 ${y0}H${x}V${n(top)}Z"/><path class="ball" d="M${pt(-21, 0)}L${pt(-21, 30)}L${pt(21, 30)}L${pt(21, 0)}Z"/>
<path d="M${20 + 40} ${y0}A40 40 0 0 0 ${n(20 + 40 * Math.cos(a))} ${n(y0 - 40 * Math.sin(a))}"/>${label(66, y0 - 7, `${angle}°`)}
${label(...[mid[0] + v[0] * 42, mid[1] + v[1] * 42 + 6], `${mass} kg`, 'middle')}`;
}

/** The table from above: three seats to begin, five at most, the sixth waits. */
export function tableSVG() {
  const seats = [[-90, 1], [-138, 2], [-42, 3], [170, 4], [10, 5]];
  const chair = ([deg, no]) => {
    const t = rad(deg);
    const x = 260 + 170 * Math.cos(t);
    const y = 170 + 112 * Math.sin(t);
    const turn = (Math.atan2((y - 170) * 2.2, x - 260) * 180) / Math.PI + 90;
    return `<g transform="translate(${n(x)} ${n(y)})"><g transform="rotate(${n(turn)})"><path class="${no <= 3 ? 'solid' : 'ball'}" d="M-23 14V-6Q-23 -19 0 -19T23 -6V14Z"/></g><text class="${no <= 3 ? 'rev' : ''}" y="6" text-anchor="middle">${no}</text></g>`;
  };
  return `<ellipse cx="260" cy="170" rx="128" ry="74"/><path d="M196 146l44 -8 9 48 -44 8zM274 140l45 4 -4 48 -45 -4zM206 156l26 -5M208 165l26 -5M283 153l26 2M282 162l26 2M281 171l16 1"/>
${seats.map(chair).join('')}
<path d="M224 262h72v26h-72z"/>${label(260, 281, 'tutor', 'middle')}
<g transform="translate(494 60)"><path class="wait" d="M-23 14V-6Q-23 -19 0 -19T23 -6V14Z"/><text y="6" text-anchor="middle">6</text></g>${label(494, 96, 'waitlist', 'middle')}`;
}

/* Chemistry */

/** pH as 0.100 mol/L NaOH runs into 25.0 mL of 0.100 mol/L HCl, at 25 °C. */
export function titration(added) {
  const total = 25 + added;
  const excess = (0.1 * (25 - added)) / total; // mol/L of H⁺ left over; negative means spare OH⁻
  if (Math.abs(excess) < 1e-9) return { pH: 7, acidLeft: 0 };
  return { pH: excess > 0 ? -Math.log10(excess) : 14 + Math.log10(-excess), acidLeft: Math.max(0, 1 - added / 25) };
}

/** Figure 1: a burette over a conical flask, on a stand. */
export function buretteSVG() {
  let marks = '';
  for (let i = 0; i <= 20; i++) marks += `M216 ${30 + i * 7}h${i % 5 ? 6 : 12}`;
  return `${hatch(96, 396, 300)}
<path d="M120 300V284H176V300M148 284V12M148 74H206M148 128H206"/><path d="M204 68h36M204 80h36M204 122h36M204 134h36"/>
<path d="M210 14V186L219 200V226L222 238L225 226V200L234 186V14"/><path d="${marks}"/><path d="M210 86Q222 92 234 86"/>
<path class="ball" d="M212 206h20v9h-20z"/><path d="M232 210.500h15"/><circle class="solid" cx="222" cy="247" r="2"/>
<path d="M210 254V262L176 294Q174 300 182 300H262Q270 300 268 294L234 262V254M206 254H238"/><path d="M191 280H253"/>
${label(262, 52, '0.100 mol L⁻¹ NaOH')}${label(262, 73, '20.0 mL used')}${label(284, 274, '25.0 mL of H₂SO₄')}`;
}

/** Figure 2: the titration curve, with the point the visitor has reached. */
export function curveSVG(added) {
  const X = (v) => 60 + v * 13.5;
  const Y = (p) => 262 - p * 17;
  const pts = [];
  for (let v = 0; v <= 40.001; v += v > 24 && v < 26 ? 0.05 : 0.5) pts.push([v, titration(+v.toFixed(2)).pH]);
  const path = (list) => list.map(([v, p], i) => `${i ? 'L' : 'M'}${n(X(v))} ${n(Y(p))}`).join('');
  const now = titration(added).pH;
  let grid = '';
  for (let p = 0; p <= 14; p += 2) grid += `<path d="M54 ${Y(p)}h6"/>${label(48, Y(p) + 6, p, 'end')}`;
  for (let v = 0; v <= 40; v += 10) grid += `<path d="M${X(v)} 262v6"/>${label(X(v), 286, v, 'middle')}`;
  return `<path d="M60 14V262H616"/>${grid}<path class="faint" d="${path(pts)}"/><path class="bold" d="${path([...pts.filter(([v]) => v < added), [added, now]])}"/>
<circle class="solid" cx="${n(X(added))}" cy="${n(Y(now))}" r="5.5"/>${label(72, 26, 'pH')}${label(616, 306, 'NaOH added (mL)', 'end')}`;
}

/* Maths */

/** y = x² − 4x + 3 from 0 to b: the integral, and the area it's easy to mistake for it. */
export function parabola(b) {
  const F = (x) => x ** 3 / 3 - 2 * x * x + 3 * x;
  const upTo = (lo, hi) => (b > lo ? Math.abs(F(Math.min(b, hi)) - F(lo)) : 0);
  return { integral: F(b), area: upTo(0, 1) + upTo(1, 3) + upTo(3, 4) };
}
export function parabolaSVG(b) {
  const X = (x) => 150 + x * 88;
  const Y = (y) => 196 - y * 52;
  const f = (x) => x * x - 4 * x + 3;
  let shade = '';
  for (let x = 0.045; x < b - 0.01; x += 0.09) if (Math.abs(f(x)) > 0.03) shade += `M${n(X(x))} ${Y(0)}V${n(Y(f(x)))}`;
  let curve = '';
  for (let x = -0.12; x <= 4.121; x += 0.08) curve += `${curve ? 'L' : 'M'}${n(X(x))} ${n(Y(f(x)))}`;
  return `<path class="thin" d="${shade}"/>${arrow(96, Y(0), 556, Y(0))}${arrow(X(0), 268, X(0), 12)}<path class="bold" d="${curve}"/>
${Math.abs(f(b)) < 0.15 ? '' : `<path d="M${n(X(b))} ${Y(0)}V${n(Y(f(b)))}"/>`}
${[1, 2, 3, 4].map((x) => `<path d="M${X(x)} ${Y(0) - 4}v8"/>${x === 2 ? '' : label(X(x) + (x === 1 ? -11 : 11), Y(0) + 22, x, 'middle')}`).join('')}${label(X(0) - 12, Y(3) + 6, '3', 'end')}${label(X(0) - 12, Y(0) + 20, '0', 'end')}
${label(566, Y(0) + 6, sym('x'))}${label(X(0) + 12, 22, sym('y'))}${label(X(3.6), Y(2.5), `${sym('y')} = ${sym('x')}² − 4${sym('x')} + 3`, 'end')}`;
}
