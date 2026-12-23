// Sign in, sign up, and "My progress".
import { clearGuest, guest, user } from './account.ts';
import { $, account, ask, faces, news, progress, send, toast, type Saving } from './common.ts';
import { config } from './firebase.ts';
import { MISSIONS } from './missions/index.ts';
import { started, type Done } from './progress.ts';

const STAGES: [string, string][] = [['🦾', 'Meet the robot arm'], ['✉️', 'Robots speak in letters made of numbers'], ['🥛', 'Move smoothly'], ['⭐', 'Reach any point'], ['✍️', 'Show it, and it learns'], ['⚡', 'A crowd of calculators']];
const cloud = () => import('./cloud.ts');
faces();

/** Firebase's error codes in plain words. */
function explain(e: unknown) {
  const code = String((e as { code?: string })?.code ?? '');
  const known: Record<string, string> = {
    'auth/invalid-credential': 'The email or the password is not right.',
    'auth/user-not-found': 'The email or the password is not right.',
    'auth/wrong-password': 'The email or the password is not right.',
    'auth/email-already-in-use': 'This email already has an account. Sign in instead, or choose “Forgot your password?”.',
    'auth/invalid-email': 'That email address doesn’t look right.',
    'auth/weak-password': 'Choose a stronger password, with at least 8 characters.',
    'auth/password-does-not-meet-requirements': 'Choose a stronger password, with at least 8 characters.',
    'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
    'auth/network-request-failed': 'No connection to the account service. Check the internet. A school network may be blocking it.',
    'auth/user-disabled': 'This account has been switched off. Ask your teacher.',
    unavailable: 'No connection to the account service. Check the internet.',
  };
  if (!known[code]) console.error(e);
  return known[code] ?? 'That didn’t work. Try again in a moment.';
}

// ---- the forms ------------------------------------------------------------------------
const FORMS = ['signin', 'signup', 'reset'] as const;
type Form = (typeof FORMS)[number];
function open(name: Form) {
  const from = document.querySelector<HTMLInputElement>('form:not([hidden]) input[type=email]')?.value;
  for (const f of FORMS) $(f).hidden = f !== name;
  document.querySelectorAll<HTMLElement>('.tabs button').forEach((b) => {
    b.classList.toggle('on', b.dataset.go === name);
    b.setAttribute('aria-pressed', String(b.dataset.go === name));
  });
  const mail = $(name).querySelector<HTMLInputElement>('input[type=email]')!;
  if (from) mail.value = from;
  $('pitchText').innerHTML = name === 'signup' ? 'Make a free account and I’ll <b>remember everything you do</b> here.' : 'Sign in and go on <b>where you stopped</b>.';
  history.replaceState(null, '', `#${name}`);
}
function doors() {
  $('door').hidden = false;
  document.querySelectorAll<HTMLElement>('[data-go]').forEach((b) => (b.onclick = () => open(b.dataset.go as Form)));
  document.querySelectorAll<HTMLElement>('.eye').forEach((b) => (b.onclick = () => {
    const box = b.previousElementSibling as HTMLInputElement, hide = box.type === 'text';
    box.type = hide ? 'password' : 'text';
    b.setAttribute('aria-label', hide ? 'Show the password' : 'Hide the password');
    b.classList.toggle('on', !hide);
  }));
  const g = guest(), count = (d: Done, one: string) => { const n = Object.keys(d).length; return n ? `${n} ${one}${n > 1 ? 's' : ''}` : ''; };
  if (started(g)) {
    document.querySelectorAll<HTMLElement>('.bring').forEach((el) => {
      el.hidden = false;
      el.querySelector('.what')!.textContent = [count(g.badges, 'badge'), count(g.stars, 'mission')].filter(Boolean).join(', ') || 'your programs';
    });
  }
  const value = (id: string) => $<HTMLInputElement>(id).value;
  const submit = (name: Form, job: () => Promise<void>) => {
    const f = $<HTMLFormElement>(name), wrong = f.querySelector<HTMLElement>('.wrong')!, button = f.querySelector<HTMLButtonElement>('.wide')!;
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (button.disabled) return;
      wrong.hidden = true;
      button.disabled = true;
      try {
        await job();
      } catch (err) {
        wrong.textContent = explain(err);
        wrong.hidden = false;
        button.disabled = false;
      }
    };
  };
  const stay = (f: Form) => $(f).querySelector<HTMLInputElement>('.stay')!.checked;
  const bring = (f: Form) => { const b = $(f).querySelector<HTMLElement>('.bring')!; return !b.hidden && b.querySelector('input')!.checked; };
  const inside = () => { history.replaceState(null, '', location.pathname); location.reload(); };
  submit('signin', async () => { await (await cloud()).signIn(value('in-email').trim(), value('in-pass'), stay('signin'), bring('signin')); inside(); });
  submit('signup', async () => { await (await cloud()).signUp(value('up-name').trim() || 'Explorer', value('up-email').trim(), value('up-pass'), stay('signup'), bring('signup')); inside(); });
  submit('reset', async () => {
    await (await cloud()).resetPassword(value('re-email').trim()).catch((e) => { if (e?.code !== 'auth/user-not-found') throw e; });
    $('reset').querySelector<HTMLButtonElement>('.wide')!.disabled = false;
    open('signin');
    toast('📬 If that email has an account, a link is on its way. Look in the spam folder too.', 7000);
  });
  const want = location.hash.slice(1) as Form;
  open(FORMS.includes(want) ? want : 'signin');
}

// ---- my progress ---------------------------------------------------------------------------
const day = (v: true | number | undefined) => (typeof v === 'number' ? new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : v ? 'Done' : '');
function show() {
  $('hello').textContent = `Hi, ${progress.name || user!.name}!`;
  const row = (done: Done, key: string | number, emoji: string, title: string, href: string) => `<a href="${href}" class="${done[key] ? 'done' : ''}"><span class="e">${emoji}</span><span class="t">${title}</span><span class="d">${done[key] ? `✓ ${day(done[key])}` : 'Not yet'}</span></a>`;
  $('stages').innerHTML = STAGES.map(([e, t], i) => row(progress.badges, i + 1, e, t, `./#s${i + 1}`)).join('');
  $('missions').innerHTML = MISSIONS.map((m) => row(progress.stars, m.n, m.emoji, m.title, `missions.html?m=${m.n}`)).join('');
  const b = STAGES.filter((_, i) => progress.badges[i + 1]).length, s = MISSIONS.filter((m) => progress.stars[m.n]).length;
  $('t-badges').textContent = `${b} of ${STAGES.length}`;
  $('t-stars').textContent = `${s} of ${MISSIONS.length}`;
  $('b-badges').style.width = `${(b / STAGES.length) * 100}%`;
  $('b-stars').style.width = `${(s / MISSIONS.length) * 100}%`;
  const stage = STAGES.findIndex((_, i) => !progress.badges[i + 1]), m = MISSIONS.find((x) => !progress.stars[x.n]);
  $('next').textContent = stage >= 0 ? `Stage ${stage + 1}: ${STAGES[stage][1]}` : m ? `Mission ${m.n}: ${m.title}` : 'You finished everything! 🎉';
  $<HTMLAnchorElement>('nextGo').href = stage >= 0 ? `./#s${stage + 1}` : m ? `missions.html?m=${m.n}` : './#cert';
  $('nextGo').textContent = stage >= 0 || m ? 'Go on →' : '🏆 Your certificate';
}
function mine() {
  $('mine').hidden = false;
  show();
  news.addEventListener('progress', show);
  news.addEventListener('saving', (e) => {
    const s = (e as CustomEvent<Saving>).detail;
    $('saving').textContent = { saved: '✅ Saved in your account', saving: '⏳ Checking…', waiting: '⚠️ Can’t reach your account. Your progress is safe on this computer.' }[s];
  });
  let mail = '';
  cloud().then((c) => c.email()).then((m) => { mail = m; $('mail').textContent = m; }, () => undefined);
  $('out').onclick = async () => {
    if (!(await send()) && !(await ask('Some progress is not saved yet', '<p>Your account can’t be reached right now. If you sign out, what you did since the last save is lost.</p>', 'Sign out anyway', 'Stay signed in'))) return;
    await (await cloud()).leaveAccount().then(() => location.reload(), (e) => toast(`⚠️ ${explain(e)}`, 6000));
  };
  $('newpass').onclick = async () => {
    if (!mail || !(await ask('Change your password?', '<p>We’ll send you an email with a link to choose a new one.</p>', 'Send the link'))) return;
    await (await cloud()).resetPassword(mail).then(() => toast('📬 The link is on its way. Look in the spam folder too.', 6000), (e) => toast(`⚠️ ${explain(e)}`, 6000));
  };
  $('del').onclick = async () => {
    const body = '<p>Your badges, missions, programs and email are removed for good. This can’t be undone.</p><p><label>Your password<br><input type="password" id="del-pass" autocomplete="current-password"></label></p>';
    let password = '';
    const typed = (e: Event) => { const t = e.target as HTMLInputElement; if (t.id === 'del-pass') password = t.value; };
    addEventListener('input', typed);
    const yes = await ask('Delete your account?', body, 'Delete for ever', 'Keep it');
    removeEventListener('input', typed);
    if (!yes) return;
    await (await cloud()).deleteAccount(password).then(() => { clearGuest(); location.reload(); }, (e) => toast(`⚠️ ${(e as { code?: string }).code === 'auth/missing-password' ? 'Type your password to delete the account.' : explain(e)}`, 6000));
  };
  account();
}

if (!config) $('off').hidden = false;
else {
  $('privacy').hidden = false;
  if (user) mine();
  else doors();
}
