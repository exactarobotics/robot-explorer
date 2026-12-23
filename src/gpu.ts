// Mission 10: the graphics chip tries 64 × 64 × 64 × 48 poses (12.6 million)
// and keeps the one that puts the tip closest to a point. No formulas, only
// forward kinematics repeated at the same time by thousands of threads.
import type { Point } from './kin.ts';

const N = [64, 64, 64, 48];
export const TRIED = N.reduce((a, b) => a * b);
const LO = [-90, -90, -90, -80], HI = [90, 90, 90, 80];

const SHADER = /* wgsl */ `
@group(0) @binding(0) var<uniform> goal: vec4f;
@group(0) @binding(1) var<storage, read_write> best: array<vec2f>;
fn turn(p: vec2f, a: f32) -> vec2f { return vec2f(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a)); }
fn angle(i: u32, n: u32, lo: f32, hi: f32) -> f32 { return radians(lo + (hi - lo) * f32(i) / f32(n - 1u)); }
// One thread takes one base and shoulder angle and tries every elbow and wrist angle with them.
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  let base = angle(id.x, 64u, ${LO[0]}.0, ${HI[0]}.0);
  let a1 = angle(id.y, 64u, ${LO[1]}.0, ${HI[1]}.0);
  let elbow = vec2f(3.04, 11.66) + turn(vec2f(2.8, 11.257), a1);
  var found = vec2f(1e9, 0.0);
  for (var i = 0u; i < 64u; i++) {
    let a2 = a1 + angle(i, 64u, ${LO[2]}.0, ${HI[2]}.0);
    let wrist = elbow + turn(vec2f(13.49, 0.52), a2);
    for (var k = 0u; k < 48u; k++) {
      let tip = wrist + turn(vec2f(15.923, -0.79), a2 + angle(k, 48u, ${LO[3]}.0, ${HI[3]}.0));
      let d = distance(vec3f(tip.x * cos(base), -tip.x * sin(base), tip.y), goal.xyz) + 1000.0 * step(tip.y, 1.0) + 1000.0 * step(wrist.y, 3.0);
      if (d < found.x) { found = vec2f(d, f32(i * 48u + k)); }
    }
  }
  best[id.y * 64u + id.x] = found;
}`;

let setup: Promise<{ device: GPUDevice; pipe: GPUComputePipeline; goal: GPUBuffer; best: GPUBuffer; copy: GPUBuffer; group: GPUBindGroup }> | null = null;
async function start() {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw new Error('This browser can’t use the graphics chip (WebGPU). Try a recent Chrome or Edge. The Python brain still works: set BRAINS = ["python"].');
  const device = await adapter.requestDevice();
  const pipe = await device.createComputePipelineAsync({ layout: 'auto', compute: { module: device.createShaderModule({ code: SHADER }) } });
  const size = 64 * 64 * 8;
  const goal = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const best = device.createBuffer({ size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const copy = device.createBuffer({ size, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const group = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: goal } }, { binding: 1, resource: { buffer: best } }] });
  device.lost.then(() => (setup = null));
  return { device, pipe, goal, best, copy, group };
}

export async function gpuSearch(p: Point) {
  setup ??= start();
  setup.catch(() => (setup = null));
  const { device, pipe, goal, best, copy, group } = await setup;
  const t0 = performance.now();
  device.queue.writeBuffer(goal, 0, new Float32Array([p.x, p.y, p.z, 0]));
  const job = device.createCommandEncoder();
  const pass = job.beginComputePass();
  pass.setPipeline(pipe);
  pass.setBindGroup(0, group);
  pass.dispatchWorkgroups(1, 64); // 64 threads each
  pass.end();
  job.copyBufferToBuffer(best, 0, copy, 0, copy.size);
  device.queue.submit([job.finish()]);
  await copy.mapAsync(GPUMapMode.READ);
  const all = new Float32Array(copy.getMappedRange().slice(0));
  copy.unmap();
  let at = 0;
  for (let i = 1; i < all.length / 2; i++) if (all[i * 2] < all[at * 2]) at = i;
  const inner = all[at * 2 + 1], index = [at % 64, Math.floor(at / 64), Math.floor(inner / 48), inner % 48];
  const [base, shoulder, elbow, wrist] = index.map((i, k) => LO[k] + ((HI[k] - LO[k]) * i) / (N[k] - 1));
  return { angles: { base, shoulder, elbow, wrist }, tried: TRIED, seconds: (performance.now() - t0) / 1000 };
}
