// The guide: six stages with an experiment each, quizzes with badges and a
// certificate. Structure and experiments adapted from WebRobot's student guide
// (MIT, Copyright (c) 2026 ailab-kr contributors).
import { HOME, MOTORS, MOTOR_INFO, unit, type Motor, type Pose } from './arm.ts';
import { $, account, confetti, faces, levels, news, onRealArm, progress, relaxReal, save, still, stopButton, toast, usbButton } from './common.ts';
import { drawHands } from './hands.ts';
import { fk } from './kin.ts';
import { QUIZ, WORDS } from './quiz.ts';
import { follow, smooth, usb } from './robot.ts';
import { arm3d } from './scene/scene.ts';
import { checksum, INSTR, parseStatus } from './usb/protocol.ts';

const FONT = '"Inter Variable", sans-serif';
const onLevel: (() => void)[] = [];
faces();
drawHands($('storyHands'), '#f43f5e', ['Long, long ago · a stone', 'Later · a tool', 'Now · a phone with AI', 'Next · the hand of an AI']);
usbButton();
stopButton();
account();

// ---- badges and certificate --------------------------------------------------
function showBadges() {
  const n = Object.keys(progress.badges).length;
  $('badgeCount').textContent = String(n);
  document.querySelectorAll<HTMLElement>('.node[data-s]').forEach((a) => a.classList.toggle('done', !!progress.badges[a.dataset.s!]));
  $('c-stamps').textContent = [1, 2, 3, 4, 5, 6].map((s) => (progress.badges[s] ? '🏅' : '⚪')).join('');
  $('c-text').textContent = n === 6 ? 'completed all six stages of the Robot Explorer guide.' : `has earned ${n} of 6 badges in the Robot Explorer guide.`;
  $('certCard').style.boxShadow = n === 6 ? '8px 8px 0 #f59e0b, 0 0 0 6px #fde68a' : '';
}
function earn(stage: number) {
  if (progress.badges[stage]) return;
  progress.badges[stage] = Date.now();
  save();
  showBadges();
  confetti();
  const n = Object.keys(progress.badges).length;
  toast(n === 6 ? '🏆 All six badges! Your certificate has its gold border.' : `🏅 Stage ${stage} badge earned (${n}/6)`);
}
showBadges();
const nameIn = $<HTMLInputElement>('c-name');
nameIn.value = progress.name;
const showName = () => {
  progress.name = nameIn.value.trim();
  $('c-show').textContent = progress.name || 'Explorer';
  save();
};
nameIn.oninput = showName;
showName();
news.addEventListener('progress', () => {
  if (document.activeElement !== nameIn) nameIn.value = progress.name;
  showName();
  showBadges();
});
$('c-date').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
$('c-print').onclick = () => print();

// ---- quizzes and word cards --------------------------------------------------
document.querySelectorAll<HTMLElement>('.quiz').forEach((box) => {
  const stage = Number(box.dataset.stage), questions = QUIZ[stage - 1], right = new Set<number>();
  const check = () => { if (right.has(0) && right.has(1) && (progress.level < 3 || right.has(2))) earn(stage); };
  questions.forEach((item, n) => {
    const div = document.createElement('div');
    div.className = n === 2 ? 'q deep' : 'q';
    div.innerHTML = `<b>Q${n + 1}. ${item.q}</b><div class="opts">${item.o.map((o, i) => `<button data-i="${i}">${'ABCD'[i]}. ${o}</button>`).join('')}</div><div class="why" aria-live="polite"></div>`;
    div.querySelectorAll('button').forEach((b) => (b.onclick = () => {
      const ok = Number(b.dataset.i) === item.a;
      b.classList.remove('wrong');
      void b.offsetWidth; // restart the shake
      if (ok) div.querySelectorAll('.wrong').forEach((x) => x.classList.remove('wrong'));
      b.classList.add(ok ? 'right' : 'wrong');
      div.querySelector('.why')!.textContent = ok ? `✅ Correct. ${item.why}` : '❌ Not quite. There is a hint in Exa’s explanation.';
      if (ok) { right.add(n); check(); }
    }));
    box.append(div);
  });
});
$('flips').innerHTML = WORDS.map(([e, w, d]) => `<button class="flip" aria-label="${w}: ${d}"><div class="in"><div class="f"><div><i>${e}</i>${w}</div></div><div class="b">${d}</div></div></button>`).join('');
document.querySelectorAll('.flip').forEach((f) => f.addEventListener('click', () => f.classList.toggle('on')));

// ---- canvas helpers ------------------------------------------------------------
/** A canvas as wide as its box, drawn in CSS pixels. Calls `changed` when the size changes. */
function fit(id: string, changed: (w: number, h: number) => void = () => {}) {
  const cv = $<HTMLCanvasElement>(id), g = cv.getContext('2d')!, shape = cv.height / cv.width;
  const c = { cv, g, w: 0, h: 0, seen: false };
  const size = () => {
    const k = devicePixelRatio || 1;
    c.w = cv.clientWidth || 640;
    c.h = Math.max(c.w * shape, 170);
    cv.style.height = `${c.h}px`;
    cv.width = Math.round(c.w * k);
    cv.height = Math.round(c.h * k);
    g.setTransform(k, 0, 0, k, 0, 0);
    changed(c.w, c.h);
  };
  size();
  let was = c.w;
  new ResizeObserver(() => { if (cv.clientWidth && cv.clientWidth !== was) { was = cv.clientWidth; size(); } }).observe(cv);
  return c;
}
/** Runs `draw` every frame, only while the canvas is on screen. */
function animate(c: ReturnType<typeof fit>, draw: (now: number) => void) {
  let on = false;
  const frame = (now: number) => { if (on) { draw(now); requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === on) return;
    on = e.isIntersecting;
    if (on) requestAnimationFrame(frame);
  }).observe(c.cv);
}
const pointer = (cv: HTMLCanvasElement, e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left - cv.clientLeft, e.clientY - r.top - cv.clientTop]; };

// ---- the hero: our follower waves ------------------------------------------------
{
  const scene = arm3d($('hero-arm'), { close: 0.8 });
  const wave = (t: number): Pose => ({ shoulder_pan: 14 * Math.sin(t * 0.9) - 8, shoulder_lift: -22 + 4 * Math.sin(t * 1.1), elbow_flex: -28 + 6 * Math.sin(t * 1.3), wrist_flex: -10 + 20 * Math.sin(t * 2.6), wrist_roll: 25 * Math.sin(t * 1.3), gripper: 35 + 30 * Math.sin(t * 5.2) });
  scene.send({ type: 'pose', role: 'follower', q: wave(0) });
  if (!still) {
    let on = false;
    new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe($('hero-arm'));
    setInterval(() => { if (on && !document.hidden && !usb.arm) scene.send({ type: 'pose', role: 'follower', q: wave(performance.now() / 1000) }); }, 33);
  }
}

// ---- stage 1: the 3D arm and six sliders --------------------------------------------
{
  const scene = arm3d($('arm3d'));
  const q: Pose = { ...HOME };
  // The ball sits where the tip is in this pose, so it can always be reached.
  const ball = fk({ shoulder_pan: -35, shoulder_lift: 5, elbow_flex: 35, wrist_flex: 20 });
  scene.send({ type: 'balls', at: [{ ...ball, state: 'next' }] });
  $('sliders').innerHTML = MOTORS.map((m) => {
    const { name, emoji, range } = MOTOR_INFO[m];
    return `<label>${emoji} ${name}<span id="v-${m}"></span><input type="range" id="s-${m}" min="${range[0]}" max="${range[1]}" value="${q[m]}" aria-label="${name}"></label>`;
  }).join('');
  let done = false;
  const show = () => {
    for (const m of MOTORS) {
      const v = Math.round(q[m]);
      $(`v-${m}`).textContent = progress.level === 3 && m !== 'gripper' ? `${v}° = step ${Math.round(2048 + (v * 4096) / 360)}` : `${v}${unit(m)}`;
    }
    scene.send({ type: 'pose', role: 'follower', q });
    const t = fk(q);
    if (!done && Math.hypot(t.x - ball.x, t.y - ball.y, t.z - ball.z) < 2.6) {
      done = true;
      scene.send({ type: 'balls', at: [{ ...ball, state: 'hit' }] });
      $('j-goal').innerHTML = '🎉 <b>You touched it!</b> Several joints had to work together. In stage 4 the robot works those angles out by itself.';
      confetti();
    }
  };
  const input = (m: Motor) => $<HTMLInputElement>(`s-${m}`);
  for (const m of MOTORS) input(m).oninput = () => { q[m] = Number(input(m).value); show(); };
  const set = (p: Pose) => { for (const m of MOTORS) { q[m] = p[m]; input(m).value = String(p[m]); } show(); };
  $('j-reset').onclick = () => set(HOME);
  onLevel.push(show);

  let stop: (() => void) | null = null;
  usb.addEventListener('change', () => {
    const real = !!usb.arm;
    for (const id of ['j-real', 'p-real', 'm-real']) $(id).hidden = !real;
    MOTORS.forEach((m) => (input(m).disabled = real));
    $('j-reset').hidden = real;
    stop?.();
    stop = real ? follow(set) : null;
  });
  $('j-relax').onclick = async () => {
    try {
      if (usb.arm && (await relaxReal(usb.arm))) toast('✋ The arm is loose. Move it and touch the ball!');
    } catch (e) { toast(`⚠️ ${(e as Error).message}`, 6000); }
  };
}

// ---- stage 2: build a packet, send it, read the answer ------------------------------------
{
  let id = 1, cmd = 'ping', sending = false;
  $('p-ids').innerHTML = MOTORS.map((m, i) => `<button class="pill${i ? '' : ' on'}" data-id="${i + 1}" title="${MOTOR_INFO[m].name}" style="--c:#0e8ba5">${i + 1}</button>`).join(' ');
  const hex = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');
  const pack = (body: number[]) => [0xff, 0xff, ...body, checksum(body, 0)];
  const packet = () => pack(cmd === 'ping' ? [id, 2, INSTR.PING] : [id, 4, INSTR.READ, 56, 2]);
  const part = (i: number, n: number, answer: boolean) =>
    i < 2 ? ['start', '#64748b'] : i === 2 ? ['motor ID', '#2563eb'] : i === 3 ? ['length', '#64748b'] : i === 4 ? [answer ? 'errors' : 'instruction', '#047857'] : i === n - 1 ? ['check', '#be123c'] : ['data', '#b45309'];
  const bytes = (el: HTMLElement, list: number[], answer: boolean, bad = false) => {
    el.innerHTML = list.map((b, i) => {
      const [label, color] = part(i, list.length, answer), broken = bad && i === list.length - 1;
      return `<div class="byte"><b style="background:${broken ? '#7f1d1d' : color}">${progress.level === 1 ? b : hex(b)}</b><small>${broken ? '😈 damaged' : label}</small></div>`;
    }).join('');
  };
  const draw = () => bytes($('p-bytes'), packet(), false);
  const choose = (sel: string, on: (b: HTMLElement) => void) => document.querySelectorAll<HTMLElement>(sel).forEach((b) => (b.onclick = () => {
    document.querySelectorAll(sel).forEach((x) => x.classList.toggle('on', x === b));
    on(b);
    draw();
  }));
  choose('#p-ids .pill', (b) => (id = Number(b.dataset.id)));
  choose('[data-cmd]', (b) => (cmd = b.dataset.cmd!));
  onLevel.push(draw);
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  $('p-send').onclick = async () => {
    if (sending) return;
    sending = true;
    const bad = $<HTMLInputElement>('p-break').checked, asked = cmd, to = id, p = packet(), env = $('p-env'), out = $('p-reply');
    if (bad) {
      p[p.length - 1] = (p[p.length - 1] + 37) & 0xff;
      bytes($('p-bytes'), p, false, true);
    }
    const real = usb.arm;
    env.textContent = '✉️';
    env.style.transition = 'none';
    env.style.left = '50px';
    void env.offsetWidth;
    env.style.transition = '';
    env.style.left = `${env.parentElement!.clientWidth - 90}px`;
    out.textContent = '📮 On its way…';
    try {
      const [answer] = await Promise.all([
        real ? real.talk(p) : bad ? [] : pack(asked === 'ping' ? [to, 2, 0] : [to, 4, 0, (2048 + to * 37) & 0xff, (2048 + to * 37) >> 8]),
        wait(1000),
      ]);
      const ok = parseStatus(new Uint8Array(answer), to);
      if (!ok) {
        env.textContent = '❓';
        out.innerHTML = bad ? `🦾 Motor ${to}: <i>(the check number is wrong, so I ignore this)</i> → No answer. That silence tells the computer something went wrong.` : `🦾 Motor ${to} did not answer. Is its power on and its cable in?`;
      } else {
        env.textContent = '💌';
        env.style.left = '50px';
        await wait(1000);
        const [lo, hi] = ok.status.params, pos = lo + hi * 256, angle = (((pos - 2048) * 360) / 4096).toFixed(1);
        out.innerHTML = asked === 'ping' ? `🦾 Motor ${to}: “Yes, I’m here!” 👋`
          : progress.level === 1 ? `🦾 Motor ${to}: “I’m at step ${pos}.” (about ${angle}°)`
            : `🦾 Position = 0x${hex(hi)} × 256 + 0x${hex(lo)} = step ${pos} ≈ ${angle}° from step 2048 (low byte first)`;
        const row = document.createElement('div');
        row.className = 'bytes';
        bytes(row, answer.slice(0, ok.used), true);
        out.append(row);
      }
    } catch (e) {
      out.textContent = `⚠️ ${(e as Error).message}`;
    }
    sending = false;
    if (bad) await wait(600);
    if (!sending) draw();
  };
}

// ---- stage 3: carry milk at constant speed and smoothly --------------------------------------
{
  const T = 2.2;
  const lanes = [
    { name: 'Constant speed', c: '#e11d48', dash: [7, 5], f: (s: number) => s, v: (s: number) => (s > 0 && s < 1 ? 1 : 0) },
    { name: 'Smooth', c: '#0c9468', dash: [], f: smooth, v: (s: number) => 30 * s * s * (1 - s) * (1 - s) },
  ];
  const c = fit('milk', () => requestAnimationFrame(draw)), G = fit('speed', () => requestAnimationFrame(graph));
  let t0: number | null = null, before = 0, shown = 0, spilled = [0, 0], cups = lanes.map(() => ({ v: 0, tilt: 0 }));
  let drops: { x: number; y: number; vx: number; vy: number }[] = [];
  const score = (more = '') => ($('m-score').textContent = `Spilled: constant ${spilled[0]} drops · smooth ${spilled[1]} drops${more}`);

  function graph() {
    const { g, w, h } = G, L = 46, R = w - 14, B = h - 26, top = 16, x = (s: number) => L + (R - L) * s, y = (v: number) => B - ((B - top) * v) / 2;
    g.clearRect(0, 0, w, h);
    g.font = `600 12px ${FONT}`;
    g.fillStyle = '#5b6478';
    g.strokeStyle = '#dbe3ee';
    g.lineWidth = 1;
    for (const v of [0, 1, 2]) {
      g.beginPath(); g.moveTo(L, y(v)); g.lineTo(R, y(v)); g.stroke();
      g.textAlign = 'right';
      g.fillText(`${v}×`, L - 8, y(v) + 4);
    }
    g.textAlign = 'left'; g.fillText('start', L, h - 8);
    g.textAlign = 'right'; g.fillText('end', R, h - 8);
    g.textAlign = 'center'; g.fillText('time →', (L + R) / 2, h - 8);
    lanes.forEach((lane) => {
      const trace = (to: number, alpha: number) => {
        g.globalAlpha = alpha; g.strokeStyle = lane.c; g.lineWidth = 2.5; g.setLineDash(lane.dash);
        g.beginPath(); g.moveTo(x(0), y(0));
        for (let i = 1; i <= 100 * to; i++) g.lineTo(x(i / 100), y(lane.v(Math.min(i / 100, 0.9999))));
        if (to >= 1) g.lineTo(x(1), y(0));
        g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      };
      trace(1, 0.3);
      trace(shown, 1);
    });
    g.fillStyle = '#1f2638'; g.font = `700 13px ${FONT}`;
    g.textAlign = 'center'; g.fillText('Smooth: starts and ends at zero', x(0.5), y(1.875) - 6 < 12 ? 12 : y(1.875) - 6);
    g.fillText('Constant speed: jumps at both ends', x(0.5), y(1) + 18);
    g.save(); g.translate(12, (top + B) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillStyle = '#5b6478'; g.font = `600 12px ${FONT}`; g.fillText('speed', 0, 0); g.restore();
  }

  function draw(now: number) {
    const { g, w, h } = c;
    const t = t0 === null ? 0 : (now - t0) / 1000, s = Math.min(1, t / T);
    const dt = Math.max(1 / 240, Math.min(0.1, (now - before) / 1000));
    before = now;
    g.clearRect(0, 0, w, h);
    const x0 = 50, x1 = w - 60, lane = (h - 50) / 2;
    lanes.forEach((L, k) => {
      const y = 28 + k * lane, ground = y + lane - 24, S = cups[k], run = x1 - x0 - 40, x = x0 + run * L.f(s);
      g.fillStyle = '#334155'; g.font = `700 14px ${FONT}`; g.textAlign = 'left'; g.fillText(L.name, 12, y + 12);
      g.strokeStyle = '#dbe3ee'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, ground + 18); g.lineTo(x1, ground + 18); g.stroke();
      g.font = '20px sans-serif'; g.fillText('🏁', x1 + 4, ground + 14);
      const v = t0 === null ? 0 : (run / T) * L.v(s), a = (v - S.v) / dt;
      if (t0 !== null && t < T + 0.1 && Math.abs(a) * (640 / w) > 1500) {
        for (let i = 0; i < 4; i++) drops.push({ x: x + 14, y: ground - 40, vx: -Math.sign(a) * (2 + Math.random() * 3), vy: -Math.random() * 3 });
        spilled[k] += 4;
      }
      S.tilt += (Math.max(-28, Math.min(28, -a / 60)) - S.tilt) * 0.25;
      S.v = v;
      g.save();
      g.translate(x + 14, ground);
      g.fillStyle = '#ff6a1c'; g.fillRect(-26, 6, 52, 10);
      g.rotate((S.tilt * Math.PI) / 180);
      g.fillStyle = '#e0f2fe'; g.strokeStyle = '#1f2638'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(-14, -44); g.lineTo(14, -44); g.lineTo(11, 4); g.lineTo(-11, 4); g.closePath(); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.moveTo(-13, -32); g.lineTo(13, -32); g.lineTo(11, 4); g.lineTo(-11, 4); g.closePath(); g.fill(); g.stroke();
      g.restore();
    });
    for (const d of drops) { d.vy += 0.4; d.x += d.vx; d.y += d.vy; }
    drops = drops.filter((d) => d.y < h);
    g.fillStyle = '#7dd3fc';
    for (const d of drops) { g.beginPath(); g.arc(d.x, d.y, 3.2, 0, 7); g.fill(); }
    if (t0 !== null) {
      shown = s;
      graph();
      score();
      if (t >= T + 0.6 && !drops.length) {
        t0 = null;
        score(spilled[1] < spilled[0] ? '  → Smooth wins 🥛' : '');
      }
    }
    if (t0 !== null || drops.length) requestAnimationFrame(draw);
  }
  $('m-go').onclick = () => {
    if (t0 !== null) return;
    spilled = [0, 0];
    drops = [];
    cups = lanes.map(() => ({ v: 0, tilt: 0 }));
    t0 = before = performance.now();
    requestAnimationFrame(draw);
  };
  const real = (even: boolean) => onRealArm(async (arm, signal) => {
    const b = (await arm.pose()).shoulder_pan, [, hi] = arm.limits('shoulder_pan'), to = b + (b + 20 < hi ? 20 : -20);
    for (const x of [to, b]) await arm.move({ shoulder_pan: x }, 0.9, even, signal);
  });
  $('m-even').onclick = () => real(true);
  $('m-smooth').onclick = () => real(false);
}

// ---- a flat two-part arm for stages 4 and 5 ----------------------------------------------------
type Two = [number, number];
function twoLink(w: number, h: number) {
  const s = Math.min(w / 640, h / 400), L1 = 135 * s, L2 = 115 * s, bx = w / 2, by = h - 40 * s;
  const joints = ([a, b]: Two) => {
    const ex = bx + L1 * Math.cos(a), ey = by - L1 * Math.sin(a);
    return [[bx, by], [ex, ey], [ex + L2 * Math.cos(a + b), ey - L2 * Math.sin(a + b)]] as Two[];
  };
  return {
    s, L1, L2, bx, by,
    ik(x: number, y: number): Two | null {
      const dx = x - bx, dy = by - y, k = (dx * dx + dy * dy - L1 * L1 - L2 * L2) / (2 * L1 * L2);
      if (k < -1 || k > 1 || dy < -10 * s) return null;
      const b = -Math.acos(k);
      return [Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(b), L1 + L2 * Math.cos(b)), b];
    },
    draw(g: CanvasRenderingContext2D, q: Two) {
      const [b, e, t] = joints(q);
      g.fillStyle = '#c9bfae'; g.fillRect(bx - 34 * s, by, 68 * s, 16 * s);
      g.lineCap = 'round';
      for (const [from, to, wide, color] of [[b, e, 22, '#e9e0cf'], [e, t, 17, '#7d7a75']] as const) {
        for (const [extra, c] of [[5, '#1f2638'], [0, color]] as const) {
          g.strokeStyle = c; g.lineWidth = (wide + extra) * s;
          g.beginPath(); g.moveTo(...from); g.lineTo(...to); g.stroke();
        }
      }
      for (const [p, r] of [[b, 15], [e, 12]] as const) { g.fillStyle = '#1f2622'; g.strokeStyle = '#1fa04a'; g.lineWidth = 3; g.beginPath(); g.arc(...p, r * s, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = '#ff6a1c'; g.strokeStyle = '#1f2638'; g.lineWidth = 2; g.beginPath(); g.arc(...t, 9 * s, 0, 7); g.fill(); g.stroke();
      return t;
    },
  };
}

// ---- stage 4: inverse kinematics to wherever you tap -----------------------------------------------
{
  // Stars as (part of the reach, angle in degrees), so every one can be reached.
  const stars = [[0.88, 48], [0.62, 142], [0.42, 28], [0.78, 100]].map(([r, a]) => ({ r, a: (a * Math.PI) / 180, got: false }));
  let A = twoLink(640, 400);
  const c = fit('ik', (w, h) => (A = twoLink(w, h)));
  let q: Two = [1.2, -1.4], goal: Two | null = null, bad: { x: number; y: number; t: number } | null = null;
  const reset = () => {
    stars.forEach((s) => (s.got = false));
    goal = bad = null;
    q = [1.2, -1.4];
    $('ik-goal').innerHTML = '⭐ Tap the picture to send the tip there. Stars <b>0 / 4</b>';
  };
  reset();
  $('ik-reset').onclick = reset;
  c.cv.addEventListener('pointerdown', (e) => {
    const [x, y] = pointer(c.cv, e), a = A.ik(x, y);
    if (a) { goal = a; bad = null; } else bad = { x, y, t: performance.now() };
  });
  animate(c, (now) => {
    const { g, w, h } = c, reach = A.L1 + A.L2;
    if (goal) q = q.map((v, i) => v + (goal![i] - v) * 0.12) as Two;
    g.clearRect(0, 0, w, h);
    g.setLineDash([6, 8]); g.strokeStyle = '#93c5fd'; g.lineWidth = 2;
    g.beginPath(); g.arc(A.bx, A.by, reach, Math.PI, 0); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#5b6478'; g.font = `600 12.5px ${FONT}`; g.textAlign = 'left'; g.fillText('as far as it reaches', Math.min(A.bx + reach * 0.62, w - 126), A.by - reach * 0.85);
    const tip = A.draw(g, q);
    for (const s of stars) {
      const x = A.bx + reach * s.r * Math.cos(s.a), y = A.by - reach * s.r * Math.sin(s.a);
      if (!s.got && Math.hypot(tip[0] - x, tip[1] - y) < 20 * A.s) {
        s.got = true;
        const n = stars.filter((o) => o.got).length;
        $('ik-goal').innerHTML = n === 4 ? '🎉 <b>All four stars!</b> You never chose an angle. Inverse kinematics worked them all out.' : `⭐ Nice! Stars <b>${n} / 4</b>`;
        if (n === 4) confetti();
      }
      g.font = `${s.got ? 26 : 30}px sans-serif`; g.textAlign = 'center'; g.globalAlpha = s.got ? 0.4 : 1;
      g.fillText(s.got ? '✨' : '⭐', x, y + 10); g.globalAlpha = 1;
    }
    if (bad && now - bad.t < 1200) {
      const { x, y } = bad;
      g.strokeStyle = '#be123c'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(x - 12, y - 12); g.lineTo(x + 12, y + 12); g.moveTo(x + 12, y - 12); g.lineTo(x - 12, y + 12); g.stroke();
      g.fillStyle = '#be123c'; g.font = `800 14px ${FONT}`; g.textAlign = x > w - 130 ? 'right' : 'left'; g.fillText('Out of reach!', x + (x > w - 130 ? -18 : 18), y - 10);
    }
    const d = q.map((v) => Math.round((v * 180) / Math.PI)), px = tip[0] - A.bx, py = A.by - tip[1];
    const lines = progress.level === 1 ? [`shoulder ${d[0]}°  elbow ${d[1]}°`]
      : progress.level === 2 ? [`θ1 (shoulder) = ${d[0]}°`, `θ2 (elbow) = ${d[1]}°`, `tip = (${Math.round(px)}, ${Math.round(py)})`]
        : [`θ1 = ${d[0]}°, θ2 = ${d[1]}°`, `d = ${Math.round(Math.hypot(px, py))}, L1 = ${Math.round(A.L1)}, L2 = ${Math.round(A.L2)}`, `cos θ2 = ${Math.cos(q[1]).toFixed(3)}`];
    g.fillStyle = '#1f2638'; g.font = '700 14px ui-monospace, monospace'; g.textAlign = 'left';
    lines.forEach((l, i) => g.fillText(l, 14, 24 + i * 20));
    if (progress.level === 3) { // the third side of the triangle
      g.setLineDash([4, 5]); g.strokeStyle = '#8b5cf6'; g.lineWidth = 2; g.beginPath(); g.moveTo(A.bx, A.by); g.lineTo(...tip); g.stroke(); g.setLineDash([]);
    }
  });
}

// ---- stage 5: draw a demonstration, the arm repeats it -------------------------------------------------
{
  const START = '✍️ Draw something inside the grey area. The robot is recording!';
  let A = twoLink(640, 360), rec: { t: number; x: number; y: number }[] = [], recording = false, t0 = 0, speed = 1, q: Two = [1.4, -1.6];
  let play: { start: number; path: Two[] } | null = null;
  const c = fit('draw', (w, h) => { A = twoLink(w, h); clear(); });
  function showData() {
    const last = rec[rec.length - 1];
    const secs = last?.t || 0.001, L = progress.level;
    $('d-data').textContent = !last ? '' : L === 1 ? `📝 Recorded ${rec.length} points` : `📝 ${rec.length} rows · ${secs.toFixed(1)} s · ${Math.round(rec.length / secs)} per second` + (L === 3 ? ` · row 1: t=${rec[0].t.toFixed(2)}, x=${Math.round(rec[0].x - A.bx)}, y=${Math.round(A.by - rec[0].y)}` : '');
  }
  function clear() {
    rec = [];
    play = null;
    $<HTMLButtonElement>('d-play').disabled = true;
    $('d-goal').textContent = START;
    showData();
  }
  clear();
  onLevel.push(showData);
  const add = (e: PointerEvent) => { const [x, y] = pointer(c.cv, e); if (A.ik(x, y)) rec.push({ t: (performance.now() - t0) / 1000, x, y }); };
  c.cv.addEventListener('pointerdown', (e) => {
    if (play) return;
    c.cv.setPointerCapture(e.pointerId);
    clear();
    recording = true;
    t0 = performance.now();
    add(e);
  });
  c.cv.addEventListener('pointermove', (e) => { if (recording) add(e); });
  const end = () => {
    if (!recording) return;
    recording = false;
    $<HTMLButtonElement>('d-play').disabled = rec.length < 5;
    showData();
  };
  c.cv.addEventListener('pointerup', end);
  c.cv.addEventListener('pointercancel', end);
  $('d-play').onclick = () => { if (rec.length > 4) { play = { start: performance.now(), path: [] }; $('d-goal').textContent = '🤖 The robot is repeating what you recorded…'; } };
  $('d-fast').onclick = () => { speed = 3 - speed; $('d-fast').classList.toggle('on', speed === 2); $('d-fast').setAttribute('aria-pressed', String(speed === 2)); };
  $('d-clear').onclick = clear;
  animate(c, (now) => {
    const { g, w, h } = c;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#e9eef5'; g.beginPath(); g.arc(A.bx, A.by, A.L1 + A.L2 - 2, Math.PI, 0); g.fill();
    const stroke = (pts: Two[], color: string, wide: number, dash: number[]) => {
      g.strokeStyle = color; g.lineWidth = wide; g.setLineDash(dash); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); g.setLineDash([]);
    };
    if (rec.length) {
      stroke(rec.map((p) => [p.x, p.y]), '#fb7185', 3, [6, 6]);
      if (progress.level > 1) { g.fillStyle = '#be123c'; for (const p of rec) g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
    }
    if (play) {
      const t = ((now - play.start) / 1000) * speed, k = rec.findIndex((p) => p.t > t), i = k < 0 ? rec.length - 1 : k;
      play.path = rec.slice(0, i + 1).map((p) => [p.x, p.y]);
      q = A.ik(rec[i].x, rec[i].y) ?? q;
      stroke(play.path, '#ff6a1c', 4, []);
      if (t > rec[rec.length - 1].t + 0.3) {
        play = null;
        $('d-goal').innerHTML = '🎉 <b>Copied!</b> Demonstrations like this one become an AI’s dataset. What else can you teach it?';
      }
    }
    A.draw(g, q);
    if (recording) { g.fillStyle = '#be123c'; g.font = `800 15px ${FONT}`; g.textAlign = 'left'; g.fillText(`● Recording  ${rec.length}`, 14, 26); }
  });

  // our leader and follower: the follower copies a moment later
  const pair = arm3d($('pair'), { arms: 'two' });
  const lead = (t: number): Pose => ({ shoulder_pan: 30 * Math.sin(t * 0.8), shoulder_lift: -15 + 20 * Math.sin(t * 0.6), elbow_flex: 5 + 25 * Math.sin(t * 0.9 + 1), wrist_flex: 25 * Math.sin(t * 1.1), wrist_roll: 50 * Math.sin(t * 0.7), gripper: 45 + 40 * Math.sin(t * 1.7) });
  let on = false;
  const both = (t: number) => { pair.send({ type: 'pose', role: 'leader', q: lead(t) }); pair.send({ type: 'pose', role: 'follower', q: lead(t - 0.12) }); };
  both(0);
  new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe($('pair'));
  if (!still) setInterval(() => { if (on && !document.hidden) both(performance.now() / 1000); }, 33);
}

// ---- stage 6: 384 problems, one worker or many -------------------------------------------------------------
{
  const COLS = 24, ROWS = 16, N = COLS * ROWS, STEP = 0.025; // seconds per problem and worker
  const COUNTS = [1, 2, 4, 8, 16, 32, 64, 128, N];
  const c = fit('gpu', () => requestAnimationFrame(frame));
  let workers = 1, solved = new Float32Array(N).fill(-1), t0: number | null = null;
  const best = new Map<number, number>();
  const who = (k: number) => (k === 1 ? 'Alone' : `${k} friends`);
  const set = (k: number) => {
    $<HTMLInputElement>('g-workers').value = String(k);
    workers = COUNTS[k];
    $('g-wlabel').textContent = workers === 1 ? 'Alone (CPU)' : workers === N ? `${N} (GPU)` : String(workers);
  };
  $('g-workers').oninput = () => set(Number($<HTMLInputElement>('g-workers').value));
  $('g-cpu').onclick = () => set(0);
  $('g-gpu').onclick = () => set(8);
  function frame(now: number) {
    const { g, w, h } = c, t = t0 === null ? 0 : (now - t0) / 1000, pad = 10, cw = (w - pad * 2) / COLS, ch = (h - pad * 2 - 26) / ROWS;
    g.clearRect(0, 0, w, h);
    let done = 0;
    for (let i = 0; i < N; i++) {
      const finish = (Math.floor(i / workers) + 1) * STEP;
      if (t0 !== null && t >= finish && solved[i] < 0) solved[i] = finish;
      if (solved[i] >= 0) done++;
      g.fillStyle = solved[i] >= 0 ? `hsl(${workers === 1 ? 262 : (i % workers) * (360 / Math.min(workers, 36))} 80% 60%)` : '#e3e9f1';
      g.beginPath(); g.roundRect(pad + (i % COLS) * cw + 1.5, pad + 26 + Math.floor(i / COLS) * ch + 1.5, cw - 3, ch - 3, 4); g.fill();
    }
    const total = Math.ceil(N / workers) * STEP;
    g.fillStyle = '#1f2638'; g.font = `800 15px ${FONT}`; g.fillText(`Solved ${done} / ${N}   ⏱ ${Math.min(t, total).toFixed(2)} s`, pad, 20);
    if (t0 !== null && done === N) {
      t0 = null;
      best.set(workers, total);
      const one = best.get(1), all = best.get(N);
      $('g-stats').innerHTML = [...best].sort((a, b) => a[0] - b[0]).map(([k, v]) => `<span>${who(k)} <b>${v.toFixed(2)} s</b></span>`).join('') + (one && all ? `<span>🚀 <b>${Math.round(one / all)}×</b> faster in this perfect example. Mission 10 measures a real GPU.</span>` : '');
      if (one && all) confetti();
    }
    if (t0 !== null) requestAnimationFrame(frame);
  }
  $('g-go').onclick = () => { if (t0 !== null) return; solved.fill(-1); t0 = performance.now(); requestAnimationFrame(frame); };
  $('g-workers').addEventListener('input', () => { if (t0 === null) { solved.fill(-1); requestAnimationFrame(frame); } });
  set(0);
}

levels(() => onLevel.forEach((f) => f()));
