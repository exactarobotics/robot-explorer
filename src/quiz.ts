/** q: question, o: answers, a: the right one, why: shown when solved. The third question of each stage is for higher secondary. */
export const QUIZ: { q: string; o: string[]; a: number; why: string }[][] = [
  [
    { q: 'How many motors move the SO-101 robot arm?', o: ['4', '5', '6', '8'], a: 2, why: 'Five joints and one gripper: six motors.' },
    { q: 'Which part holds objects?', o: ['The shoulder', 'The elbow', 'The wrist twist', 'The gripper'], a: 3, why: 'The gripper opens and closes to hold things.' },
    { q: 'A servo reads step 3072. What angle is that?', o: ['30°', '45°', '90°', '270°'], a: 2, why: '(3072 − 2048) × 360 / 4096 = 90°.' },
  ],
  [
    { q: 'What is the checksum for?', o: ['To make the packet look nice', 'To notice if the packet was damaged', 'To make the motor faster', 'To save electricity'], a: 1, why: 'If a byte changes, the checksum almost always stops matching, and the motor ignores the packet.' },
    { q: 'What is the largest number one byte can hold?', o: ['9', '100', '255', '1000'], a: 2, why: '8 bits give 2⁸ = 256 values, from 0 to 255.' },
    { q: 'A motor answers with the position bytes 34 08 (hex, little-endian). Which step is it at?', o: ['0x3408 = 13320', '0x0834 = 2100', '0x003C = 60', '0x0843 = 2115'], a: 1, why: 'Low byte first: 0x08 × 256 + 0x34 = 2048 + 52 = 2100.' },
  ],
  [
    { q: 'When is a smooth movement slowest?', o: ['At the start and at the end', 'In the middle', 'It is always the same', 'Only just before the end'], a: 0, why: 'It starts slowly, is fastest in the middle and slows down again.' },
    { q: 'What goes wrong if a robot starts and stops suddenly?', o: ['The battery charges', 'What it carries shakes or spills', 'It gets more precise', 'Nothing'], a: 1, why: 'A sudden change of speed is a large acceleration, and that is a jolt.' },
    { q: 'A smooth move turns a joint 60° in 2 s. What is its top speed?', o: ['30°/s', '56°/s', '60°/s', '120°/s'], a: 1, why: '1.875 × D/T = 1.875 × 60 / 2 = 56.25°/s.' },
  ],
  [
    { q: 'You know where the tip should be and want the joint angles. What is that called?', o: ['Forward kinematics', 'Inverse kinematics', 'A checksum', 'Interpolation'], a: 1, why: 'It works backwards from position to angles, so it is inverse kinematics, or IK.' },
    { q: 'What happens if the target is further away than the arm is long?', o: ['The arm stretches', 'It cannot be reached: there is no solution', 'The arm goes faster', 'The target moves closer'], a: 1, why: 'The three sides cannot form a triangle, so the equations have no solution.' },
    { q: 'L₁ = L₂ = 10 cm and the target is 10 cm away. What is θ₂, the bend of the elbow?', o: ['0°', '60°', '90°', '120°'], a: 3, why: 'cos θ₂ = (100 − 200) / 200 = −0.5, so θ₂ = 120°. The triangle is equilateral, with 60° inside the elbow.' },
  ],
  [
    { q: 'What do we call AI that learns by copying a person’s demonstrations?', o: ['Imitation learning', 'A checksum', 'Interpolation', 'Forward kinematics'], a: 0, why: 'Learning from demonstrations is imitation learning.' },
    { q: 'What helps a robot learn better?', o: ['A bigger screen', 'Plenty of good, varied demonstrations', 'A heavier arm', 'A longer cable'], a: 1, why: 'The amount, quality and variety of the data decide what it can learn.' },
    { q: 'You record 6 joint angles 50 times a second for 8 seconds. How many numbers is that, not counting the times?', o: ['300', '400', '2400', '3000'], a: 2, why: '6 × 50 × 8 = 2400.' },
  ],
  [
    { q: 'Why can a GPU do many calculations quickly?', o: ['It has lots of workers that calculate at the same time', 'It uses more electricity', 'The screen is large', 'The internet is fast'], a: 0, why: 'Thousands of threads do the same job on different data at the same time.' },
    { q: 'What is a GPU especially good at?', o: ['One complicated decision', 'Repeating one calculation over lots of data', 'Saving files', 'Reading the keyboard'], a: 1, why: 'Graphics and AI both repeat the same calculation many times.' },
    { q: '95% of a job can run in parallel. What is the largest possible speed-up, however many workers you add?', o: ['5×', '20×', '95×', 'There is no limit'], a: 1, why: 'Amdahl’s law with N → ∞: 1 / (1 − 0.95) = 20.' },
  ],
];

export const WORDS: [string, string, string][] = [
  ['⚙️', 'Servo motor', 'A motor that turns to the angle you send it and can report the angle it is at'],
  ['🦴', 'Joint', 'A place where the arm bends or turns. Each one has its own motor'],
  ['📦', 'Packet', 'A group of bytes with an agreed layout, like a letter made of numbers'],
  ['✅', 'Checksum', 'A number that shows whether a packet was damaged on the way'],
  ['🎢', 'Interpolation', 'Filling in the steps between the start and the end of a movement'],
  ['📐', 'Inverse kinematics', 'Working out the joint angles that put the tip where you want it (IK)'],
  ['🗂️', 'Dataset', 'A table of recorded demonstrations. An AI’s textbook'],
  ['🧠', 'Imitation learning', 'AI that learns by copying what people show it'],
  ['⚡', 'GPU', 'A chip with thousands of workers that all calculate at once'],
  ['🕹️', 'Leader and follower', 'Two arms: you move the leader by hand and the follower copies it'],
];
