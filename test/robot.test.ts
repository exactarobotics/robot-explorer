import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOME, type Pose } from '../src/arm.ts';
import { chain, ik } from '../src/kin.ts';
import { FLOOR, RealArm, ScreenArm } from '../src/robot.ts';

const low = (q: Pose) => { const c = chain(q); return Math.min(c.tip.z, c.wrist.z - 2); };
const near: Pose = { ...HOME, ...ik({ x: 22, y: 0, z: 3 }, 80)!.q };
test('small steps cannot creep into the table', async () => {
  const screen = new ScreenArm();
  screen.set(near);
  await assert.rejects(async () => { for (let i = 0; i < 300; i++) await screen.step({ shoulder_lift: screen.q.shoulder_lift + 0.3 }); }, /table/);
  assert.ok(low(screen.q) >= FLOOR - 1e-3, `${low(screen.q)}`);
  // the motors, as far as RealArm needs them
  const web = { q: { ...near }, limits: (m: string) => (m === 'gripper' ? [0, 100] : [-100, 100]), positions: async () => ({ ...web.q }), stiffen: async () => {}, hold: async () => {}, relax: async () => {}, goal: async (to: Partial<Pose>) => { Object.assign(web.q, to); } };
  const arm = new RealArm(web as any);
  await assert.rejects(async () => { for (let i = 0; i < 300; i++) { await arm.step({ shoulder_lift: web.q.shoulder_lift + 0.3 }); await new Promise((r) => setTimeout(r, 5)); } }, /table/);
  assert.ok(low(web.q) >= FLOOR - 1e-3, `${low(web.q)}`);
  const at = web.q.shoulder_lift; // and it comes out again
  await arm.step({ shoulder_lift: at - 1 });
  assert.ok(web.q.shoulder_lift < at);
});
