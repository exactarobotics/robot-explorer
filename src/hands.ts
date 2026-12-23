// The history of the hand, drawn as four hands on a rising path: a stone, a
// tool, a phone with AI, and a robot's gripper.
// Drawing from WebRobot (MIT, Copyright (c) 2026 ailab-kr contributors).
const INK = '#1f2638', LINE = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`, SKIN = '#f5d0a9', SHADE = '#e0b083';
const HAND = `<path d="M8 96 C 6 70, 10 52, 22 44 L 58 40 C 66 40, 70 46, 68 54 L 66 74 C 64 88, 52 98, 34 100 Z" fill="${SKIN}" ${LINE}/>
  <path d="M22 44 C 30 30, 44 26, 52 34 L 56 42 Z" fill="${SHADE}"/>
  ${[0, 1, 2, 3].map((i) => `<rect x="58" y="${44 + i * 12}" width="26" height="11" rx="5.5" fill="${i % 2 ? SHADE : SKIN}" ${LINE}/>`).join('')}
  <path d="M30 46 C 36 30, 52 22, 62 28 C 66 31, 64 37, 58 38 C 50 39, 44 44, 40 52 Z" fill="${SKIN}" ${LINE}/>`;
const NET = [[72, 18], [86, 24], [76, 36], [88, 44], [70, 48]];

export function drawHands(el: HTMLElement, accent: string, labels: string[]) {
  const pictures = [
    `${HAND}<polygon points="80,30 104,40 98,70 78,62" fill="#9ca3af" ${LINE}/>`,
    `${HAND}<rect x="74" y="-10" width="8" height="74" rx="3" fill="#b45309" ${LINE}/><rect x="58" y="-18" width="40" height="16" rx="3" fill="#fff" ${LINE}/>`,
    `${HAND}<rect x="62" y="4" width="34" height="56" rx="6" fill="#fff" ${LINE}/>` + NET.map(([x, y], i) => (i ? `<line x1="${NET[i - 1][0]}" y1="${NET[i - 1][1]}" x2="${x}" y2="${y}" stroke="${INK}" stroke-width="1.6"/>` : '') + `<circle cx="${x}" cy="${y}" r="3" fill="${INK}"/>`).join(''),
    `<circle cx="70" cy="30" r="58" fill="${accent}" opacity=".18"/><rect x="-6" y="70" width="40" height="18" rx="4" fill="#d6cebf" ${LINE}/><rect x="8" y="34" width="16" height="40" rx="5" fill="#d6cebf" transform="rotate(-12 16 70)" ${LINE}/><rect x="12" y="20" width="52" height="16" rx="6" fill="#7d7a75" ${LINE}/>
      <rect x="58" y="16" width="18" height="24" rx="4" fill="#ff6a1c" ${LINE}/><path d="M72 22 L 98 30 L 98 36 L 72 34 Z" fill="#ff6a1c" ${LINE}/><path d="M72 38 L 96 56 L 92 60 L 70 44 Z" fill="#ff6a1c" ${LINE}/><circle cx="96" cy="44" r="7" fill="#fde68a" ${LINE}/>`,
  ];
  const render = () => {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    const narrow = W < 560, rise = 30;
    const sc = narrow ? Math.min(0.95, W / 380, (H / 2 - 50) / 116) : Math.min(1.25, W / 800, (H - 3 * rise - 40) / 132);
    const base = H - 36 - 104 * sc;
    const at = pictures.map((_, i) => (narrow ? [(W / 2) * ((i % 2) + 0.5), 30 * sc + 4 + Math.floor(i / 2) * (H / 2)] : [(W / 4) * (i + 0.5), base - i * rise]));
    const path = narrow ? '' : `<path d="M${at.map(([x, y]) => `${x} ${y + 104 * sc}`).join(' L ')}" fill="none" stroke="#d9cfbf" stroke-width="2"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${path}${at.map(([x, y], i) => `<g transform="translate(${x - 52 * sc} ${y}) scale(${sc})">${pictures[i]}</g><text x="${x}" y="${y + 104 * sc + 24}" text-anchor="middle" font-size="${narrow ? 12 : 14}" fill="${i === 3 ? '#be123c' : '#5b6478'}" font-weight="${i === 3 ? 700 : 500}">${labels[i]}</text>`).join('')}</svg>`;
  };
  new ResizeObserver(render).observe(el);
}
