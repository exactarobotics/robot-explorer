// The twelve missions: what each one is about, at three levels, and its program.
const files = import.meta.glob<string>('./*.py', { query: '?raw', import: 'default', eager: true });

export interface Mission { n: number; title: string; short: string; emoji: string; color: string; stage: string; moves: boolean; file: string; code: string; text: [string, string, string]; hint: string }
const mission = (n: number, file: string, emoji: string, color: string, stage: string, moves: boolean, title: string, short: string, text: Mission['text'], hint: string): Mission =>
  ({ n, file, emoji, color, stage, moves, title, short, text, hint, code: files[`./${file}`] });

export const MISSIONS: Mission[] = [
  mission(1, '01_talk.py', '✉️', '#0e8ba5', 's2', false, 'Talk to a motor', 'Bytes', [
    'Write a letter made of numbers, send it to a motor and read its answer.',
    'Controlling a robot means exchanging bytes in an agreed order. Build packets for PING and READ, send them and decode the answer byte by byte.',
    'Follow <code>packet()</code> line by line: the checksum is the inverted sum of the body, and the position comes back low byte first.',
  ], 'Read address 62 (voltage, one byte, in tenths of a volt) or 63 (temperature) instead of 56. What happens if you ask motor 7?'),
  mission(2, '02_read.py', '📏', '#3b82f6', 's1', false, 'Read the joint angles', 'Sensors', [
    'Move the arm by hand and watch its numbers change.',
    'Every motor has a sensor for its own angle. The motors relax, you move the arm, and the program reads all six angles twice a second.',
    'The last line uses forward kinematics, <code>fk()</code>, to turn the angles into the position of the tip in centimetres.',
  ], 'Hold the tip exactly 20 cm up, using only the numbers. Then read ten times a second.'),
  mission(3, '03_move.py', '🥛', '#0c9468', 's3', true, 'Move a joint', 'Control', [
    'Move the base two ways, with a jolt and smoothly. Which one looks better?',
    'The same turn at constant speed and with a smooth profile. Compare the shape of the Base graph under the arm.',
    'The smooth profile is s(τ) = 10τ³ − 15τ⁴ + 6τ⁵. Its slope is zero at both ends and peaks at 1.875 times the average speed.',
  ], 'Set TIME to 0.6. The real arm has a top speed, so it may take longer than you ask.'),
  mission(4, '04_wave.py', '👋', '#0c9468', 's3', true, 'Wave hello', 'Key poses', [
    'The arm says hello. Change the list to give it a new move.',
    'A movement is a list of <b>key poses</b> with a time for each. Animators work the same way.',
    'Each row is (name, joint angles, seconds). Joints you leave out stay where they are.',
  ], 'Add a high five to HELLO, or a nod that means “yes”.'),
  mission(5, '05_draw.py', '💗', '#b87503', 's4', true, 'Draw in the air', 'Inverse kinematics', [
    'The arm draws a heart in the air. You choose the shape and it finds the angles.',
    'You decide where the tip should be, and <b>inverse kinematics</b> calculates the joint angles, 50 times a second.',
    'The heart is a parametric curve: x = sin³t, y = (13 cos t − 5 cos 2t − 2 cos 3t − cos 4t) / 16. <code>ik()</code> solves the triangle for every point.',
  ], 'Try SHAPE = "star". Then make SIZE 14. What does the arm say, and why?'),
  mission(6, '06_pick.py', '📦', '#b87503', 's4', true, 'Pick and place', 'Planning', [
    'Pick up the orange cube and put it on the blue circle.',
    'Big jobs are split into small steps: above, down, close, up, across, down, open. That is <b>task planning</b>.',
    'Every step is a target point, solved with inverse kinematics. <code>tilt=90</code> fixes the direction of the gripper as well as its position.',
  ], 'What could go wrong with SAFE = 3? The target turns green when the cube lands on it.'),
  mission(7, '07_teach.py', '✋', '#e11d48', 's5', true, 'Teach and replay', 'Recording', [
    'Show the arm a movement and it repeats it.',
    'While you move the arm, its angles are recorded 25 times a second. Then they are played back. Recording like this is how data for imitation learning is collected.',
    '<code>path(t)</code> interpolates between two recorded rows, so the arm can replay at another speed than it was recorded.',
  ], 'Set SPEED to 0.5. Does the arm do the same movement? What changes?'),
  mission(8, '08_teach_ai.py', '🧠', '#e11d48', 's5', true, 'Be the AI’s teacher', 'Imitation learning', [
    'Show the same movement three times. Then the AI does it by itself, from a new starting point.',
    'The AI remembers what you did at each moment. When it acts, it looks for <b>similar moments</b> and mixes what you did there. That is a small, real form of imitation learning.',
    'This policy is a k-nearest-neighbour regression: π(o) is a weighted mean of the actions of the NEAREST closest observations. Neural-network policies learn the same mapping from data.',
  ], 'Give it a single demonstration, then five. Try NEAREST = 1. When does it get confused?'),
  mission(9, '09_show.py', '🎪', '#1f2638', 'cert', true, 'The robot show', 'Everything', [
    'A show in four acts, with everything you have learned.',
    'Key poses, a dance made from sine waves, a drawing with inverse kinematics and a trick with the cube.',
    'The flower is a rose curve, r = cos(kθ). The dance adds sine waves whose periods fit the beat.',
  ], 'Change PETALS to 7 and BEATS_PER_MINUTE to 120. Then write ACT 5.'),
  mission(10, '10_brains.py', '⚡', '#7c3aed', 's6', true, 'Battle of the brains', 'GPU', [
    'Two brains look for the best pose for each ball. Which one touches more?',
    'Neither brain knows any formulas. Python tries poses one after another. The <b>GPU</b> in your computer tries 12.6 million at the same time.',
    'The search is “embarrassingly parallel”: no pose depends on another. A WGSL compute shader runs 4096 threads, and each tries 3072 poses.',
  ], 'Give Python more THINKING time. How long does it need to touch as many balls as the GPU?'),
  mission(11, '11_teleop.py', '🎮', '#0e8ba5', 's5', true, 'Teleoperation', 'Leader and follower', [
    'You move one arm, the leader. The other arm, the follower, copies you. It is like playing the robot with a robot!',
    'Many times a second, the program reads the leader’s angles and sends them to the follower. That is <b>teleoperation</b>. Surgical and deep-sea robots work this way, and it is how people record data to teach robot AIs.',
    'The follower is always a little late. The tracking error is e(t) = θ<sub>leader</sub>(t) − θ<sub>follower</sub>(t). It grows with the speed of the movement and with DELAY, because e ≈ ω × delay.',
  ], 'Pick up the cube with the leader. Then set DELAY to 1.3 and try again. Why is it so hard to drive a robot on the Moon?'),
  mission(12, '12_waypoints.py', '📍', '#7c3aed', 's3', true, 'Waypoints', 'Route planning', [
    'Choose how many places the arm should visit. Show it each one, then watch it travel through them all.',
    'A <b>waypoint</b> is a pose the robot must pass on its way. You set each one by hand, and the program fills in the movement between them. Factory robots and drones are often programmed like this.',
    'Between two waypoints every joint follows the same smooth profile, so the arm moves in a straight line in <b>joint space</b>. Look at the tip’s line: it is curved in ordinary space.',
  ], 'Make a route that lifts the cube: above it, down with the gripper open, gripper closed, up again. Then set ROUNDS to 3.'),
];
