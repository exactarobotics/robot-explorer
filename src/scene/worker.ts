// Draws our SO-101 leader and follower. It runs in its own thread, so drawing
// never delays the motor commands, even on a computer without a graphics card.
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MOTORS, type Motor, type Pose } from '../arm.ts';
import model from '../assets/arms.glb?url';
import type { Point } from '../kin.ts';

export type Role = 'follower' | 'leader';
export type BallState = 'next' | 'idle' | 'hit' | 'miss';
export type View = 'start' | 'front' | 'side' | 'top';
export interface Look { arms: 'one' | 'two'; table: boolean; close: number }
export type ToScene =
  | { type: 'start'; canvas: OffscreenCanvas; ratio: number; look: Look }
  | { type: 'size'; w: number; h: number }
  | { type: 'pose'; role: Role; q: Pose }
  | { type: 'only'; role: Role }
  | { type: 'leader'; on: boolean }
  | { type: 'turn'; dx: number; dy: number }
  | { type: 'view'; name: View }
  | { type: 'balls'; at: (Point & { state: BallState })[] }
  | { type: 'cube'; at: Point | 'held'; good: boolean }
  | { type: 'trail'; mode: 'on' | 'rainbow' | 'off' | 'clear' }
  | { type: 'run'; on: boolean };

// The colours of our own arms, by part.
const PAINT: Record<Role, Record<string, number>> = {
  follower: { base_link: 0xd6cebf, shoulder_link: 0xd6cebf, upper_arm_link: 0xd6cebf, lower_arm_link: 0x7d7a75, wrist_link: 0xe9e4d8, gripper_link: 0xff6a1c, moving_jaw_so101_v1_link: 0xff6a1c },
  leader: { upper_arm_link: 0xaba398, lower_arm_link: 0xaba398 },
};
const ROLES: Role[] = ['follower', 'leader'];
const GREY = 0x6c6d6f, ORANGE = 0xff7020, BLACK = 0x1f2622, GREEN = 0x2bd46a;
// Each motor sits in the part before the joint it turns.
const HOLDS: Record<Motor, string> = { shoulder_pan: 'base_link', shoulder_lift: 'shoulder_link', elbow_flex: 'upper_arm_link', wrist_flex: 'lower_arm_link', wrist_roll: 'wrist_link', gripper: 'gripper_link' };
const toModel = (role: Role, m: Motor, v: number) => T.MathUtils.degToRad(m !== 'gripper' ? v : role === 'follower' ? -10 + v * 1.1 : v * 0.45);
const PAN_X = 0.03884; // the base motor's axis in the model, in metres
const place = (o: T.Object3D, p: Point) => o.position.set(PAN_X + p.x / 100, p.y / 100, p.z / 100);
const CUBE = 0.024;
const BESIDE = 0.42; // the leader stands this far to the left of the follower, in metres
export const PAD: Point = { x: 18, y: -9, z: 0 };
const BALL: Record<BallState, [number, number]> = { idle: [0x58a6ff, 0.35], next: [0xffd33d, 1], hit: [0x3fb950, 1], miss: [0xf85149, 1] };

interface Joint { turn: T.Object3D; motor: T.MeshStandardMaterial; goal: number; seen: boolean; movedAt: number; ref: number }

async function start({ canvas, ratio, look }: Extract<ToScene, { type: 'start' }>) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.VSMShadowMap;
  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  pmrem.dispose();

  const paint = (color: number, roughness = 0.55) => new T.MeshStandardMaterial({ color, roughness });
  const world = new T.Group();
  world.rotation.x = -Math.PI / 2; // the model's "up" is z
  scene.add(world);
  const smooth = new Map<T.BufferGeometry, T.BufferGeometry>();
  const arms = {} as Record<Role, { root: T.Object3D; tip: T.Object3D; joints: Record<Motor, Joint>; spots: T.Object3D[] }>;
  for (const role of ROLES) {
    const root = gltf.scene.getObjectByName(role)!;
    const joints = {} as Record<Motor, Joint>;
    for (const m of MOTORS) joints[m] = { turn: root.getObjectByName(`${role}-turn-${m}`)!, motor: paint(BLACK, 0.4), goal: 0, seen: false, movedAt: -1e9, ref: 0 };
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      if (!smooth.has(o.geometry)) smooth.set(o.geometry, toCreasedNormals(o.geometry, 0.6));
      o.geometry = smooth.get(o.geometry)!;
      o.castShadow = o.receiveShadow = true;
      let named: T.Object3D = o;
      while (!named.name.startsWith(`${role}-`)) named = named.parent!;
      const [, link, part] = named.name.split('-');
      const holder = MOTORS.find((m) => HOLDS[m] === link);
      o.material = part.startsWith('motor') && !part.startsWith('motor_holder') && holder ? joints[holder].motor : paint(part.startsWith('Trigger') ? ORANGE : (PAINT[role][link] ?? GREY));
    });
    const tip = root.getObjectByName(`${role}-gripper_frame_link`)!;
    root.visible = role === 'follower' || look.arms === 'two';
    world.add(root);
    arms[role] = { root, tip, joints, spots: [tip, ...MOTORS.map((m) => joints[m].turn)] };
  }
  if (look.arms === 'two') arms.leader.root.position.set(-0.5, 0, 0);

  const floor = new T.Mesh(new T.PlaneGeometry(6, 6), new T.ShadowMaterial({ opacity: 0.3, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const sun = new T.DirectionalLight(0xffffff, 2.3);
  sun.position.set(-0.16, 1.5, 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 0.1, far: 3 });
  scene.add(sun);

  // -- the table: a ring at the arm's reach, a 10 cm grid, the cube and its target --
  const cube = new T.Mesh(new T.BoxGeometry(CUBE, CUBE, CUBE), paint(0xf59e0b, 0.45));
  cube.castShadow = true;
  const pad = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.002, 48), paint(0x3b82f6));
  pad.rotation.x = Math.PI / 2;
  if (look.table) {
    const grid = new T.GridHelper(1, 10, 0x4b6a9b, 0x2b3f63);
    grid.rotation.x = Math.PI / 2;
    grid.position.set(PAN_X, 0, 0.0005);
    const ring = new T.Mesh(new T.RingGeometry(0.439, 0.441, 128), new T.MeshBasicMaterial({ color: 0x58a6ff, transparent: true, opacity: 0.4 }));
    ring.position.set(PAN_X, 0, 0.001);
    place(pad, PAD);
    world.add(grid, ring, pad, cube);
  }
  let falling = false;
  let balls: { mesh: T.Mesh<T.SphereGeometry, T.MeshStandardMaterial>; state: BallState }[] = [];
  const ballShape = new T.SphereGeometry(0.013, 24, 16);

  // -- the line the gripper tip draws --
  const MOST = 2400;
  const line = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ vertexColors: true }));
  line.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(MOST * 3), 3));
  line.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(MOST * 3), 3));
  line.geometry.setDrawRange(0, 0);
  line.frustumCulled = false;
  scene.add(line);
  let points = 0, trail: 'on' | 'rainbow' | 'off' = 'off';
  const last = new T.Vector3(Infinity), now3 = new T.Vector3(), ink = new T.Color();
  function draw() {
    if (trail === 'off') return;
    arms.follower.tip.getWorldPosition(now3);
    if (now3.distanceTo(last) < 0.002 || points >= MOST) return;
    last.copy(now3);
    if (trail === 'rainbow') ink.setHSL((points * 0.006) % 1, 0.95, 0.6);
    else ink.set(0x7ee7ff);
    line.geometry.attributes.position.setXYZ(points, now3.x, now3.y, now3.z);
    line.geometry.attributes.color.setXYZ(points, ink.r, ink.g, ink.b);
    line.geometry.attributes.position.needsUpdate = line.geometry.attributes.color.needsUpdate = true;
    line.geometry.setDrawRange(0, ++points);
  }

  const camera = new T.PerspectiveCamera(26, 1, 0.05, 10);
  let dirty = true;
  const target = new T.Vector3();
  let around = 0, up = 0, far = 0;
  function aim() {
    camera.position.setFromSphericalCoords(far, Math.PI / 2 - up, around).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    dirty = true;
  }
  function view(name: View) {
    target.set(look.arms === 'two' ? -0.07 : 0.17, look.table ? 0.12 : 0.15, 0);
    far = (look.arms === 'two' ? 1.4 : 1.05) * look.close;
    if (look.table && arms.leader.root.visible) { target.z = -BESIDE / 2; far = 1.5; }
    [around, up] = { start: [0.4, 0.23], front: [Math.PI / 2, 0.2], side: [0, 0.08], top: [Math.PI / 2, 1.45] }[name];
    if (name === 'start' && look.table) [around, up] = [0.75, 0.42];
    aim();
  }
  const spot = new T.Vector3();
  /** Step back when a part of the arm would leave the picture. */
  function fit() {
    let edge = 0;
    for (const role of ROLES) {
      if (!arms[role].root.visible) continue;
      for (const o of arms[role].spots) {
        spot.setFromMatrixPosition(o.matrixWorld).project(camera);
        edge = Math.max(edge, Math.abs(spot.x), Math.abs(spot.y));
      }
    }
    if (edge > 0.88 && far < 2.4) {
      far *= 1 + Math.min(0.03, (edge - 0.88) * 0.3);
      aim();
    }
  }
  view('start');

  let before = performance.now(), slow = 0, drawn = false;
  const frame = (now: number) => {
    const step = now - before;
    const k = 1 - Math.exp(-step / 45); // glide between readings
    before = now;
    let moved = false;
    for (const role of ROLES) {
      if (!arms[role].root.visible) continue;
      for (const m of MOTORS) {
        const j = arms[role].joints[m];
        const gap = j.goal - j.turn.rotation.z;
        if (Math.abs(gap) > 1e-4) {
          j.turn.rotation.z += gap * k;
          moved = dirty = true;
        }
        const color = now - j.movedAt < 350 ? GREEN : BLACK;
        if (j.motor.color.getHex() !== color) {
          j.motor.color.setHex(color);
          dirty = true;
        }
      }
    }
    if (falling) {
      cube.position.z = Math.max(CUBE / 2, cube.position.z - step * 0.0009);
      falling = cube.position.z > CUBE / 2;
      dirty = true;
    }
    for (const b of balls) if (b.state === 'next') { b.mesh.scale.setScalar(1 + 0.2 * Math.sin(now / 140)); dirty = true; }
    if (!dirty) {
      slow = 0;
      return;
    }
    dirty = false;
    if (moved) {
      world.updateMatrixWorld();
      draw();
    }
    renderer.render(scene, camera);
    if (!drawn && canvas.width > 1) {
      drawn = true;
      requestAnimationFrame(() => self.postMessage('drawn'));
    }
    fit();
    // Struggling for a while: draw it simpler, once.
    slow = step > 60 ? slow + 1 : 0;
    if (slow > 12 && renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = sun.castShadow = false;
      renderer.setPixelRatio(1);
      dirty = true;
    }
  };

  return (msg: ToScene) => {
    dirty = true;
    if (msg.type === 'size') {
      renderer.setSize(msg.w, msg.h, false);
      camera.aspect = msg.w / msg.h;
      camera.updateProjectionMatrix();
    } else if (msg.type === 'run') {
      before = performance.now();
      renderer.setAnimationLoop(msg.on ? frame : null);
    } else if (msg.type === 'only') {
      for (const r of ROLES) arms[r].root.visible = r === msg.role;
    } else if (msg.type === 'leader') {
      if (arms.leader.root.visible === msg.on) return;
      arms.leader.root.visible = msg.on;
      arms.leader.root.position.set(0, msg.on ? BESIDE : 0, 0);
      view('start');
    } else if (msg.type === 'turn') {
      around -= msg.dx * 0.008;
      up = Math.min(1.45, Math.max(0.03, up + msg.dy * 0.008));
      aim();
    } else if (msg.type === 'view') view(msg.name);
    else if (msg.type === 'pose') {
      for (const m of MOTORS) {
        const j = arms[msg.role].joints[m], v = msg.q[m];
        j.goal = toModel(msg.role, m, v);
        if (!j.seen) {
          j.turn.rotation.z = j.goal; // the first one: no glide from zero
          j.ref = v;
          j.seen = true;
        } else if (Math.abs(v - j.ref) > 0.4) {
          j.ref = v;
          j.movedAt = performance.now();
        }
      }
    } else if (msg.type === 'balls') {
      for (const b of balls) world.remove(b.mesh);
      balls = msg.at.map((p) => {
        const [color, opacity] = BALL[p.state];
        const mesh = new T.Mesh(ballShape, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, transparent: opacity < 1, opacity }));
        place(mesh, p);
        world.add(mesh);
        return { mesh, state: p.state };
      });
    } else if (msg.type === 'cube') {
      (pad.material as T.MeshStandardMaterial).color.set(msg.good ? 0x22c55e : 0x3b82f6);
      if (msg.at === 'held') {
        falling = false;
        world.updateMatrixWorld();
        arms.follower.tip.attach(cube); // keeps its place between the fingers
      } else {
        world.add(cube);
        cube.rotation.set(0, 0, 0);
        place(cube, msg.at);
        falling = msg.at.z > 1.2;
      }
    } else if (msg.type === 'trail') {
      if (msg.mode === 'clear') {
        points = 0;
        line.geometry.setDrawRange(0, 0);
      } else {
        // lift the pen: a new line must not join the old one
        if (msg.mode !== 'off' && trail === 'off') { points = 0; line.geometry.setDrawRange(0, 0); }
        trail = msg.mode;
      }
      last.set(Infinity, 0, 0);
    }
  };
}

let handle: Promise<(msg: ToScene) => void> | null = null;
self.onmessage = (e: MessageEvent<ToScene>) => {
  const msg = e.data;
  if (msg.type === 'start') {
    handle = start(msg);
    handle.catch((err) => { console.warn('3D arm:', err); self.postMessage('failed'); });
  } else handle?.then((h) => h(msg), () => undefined);
};
