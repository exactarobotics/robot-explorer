# Robot Explorer

A hands-on website about a real robot arm, the SO-101, for students aged 14 to 18. By Exacta Robotics.

- **Guide** (`index.html`): six stages with an experiment each, quizzes, badges and a printable certificate. Three levels of explanation.
- **Missions** (`missions.html`): twelve Python programs students can read, change and run. They run in the browser, on the arm on screen or on a real arm.
- **Calibrate** (`calibrate.html`): four steps that teach a real arm its middle and its limits. The result is stored in the motors, the same way LeRobot does it.

Nothing to install and no accounts. Progress and code stay in the student's browser.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

`npm run build` makes the website in `dist/`, and `npm test` checks the arm's geometry.

## Publish it

Every push to `main` publishes the site. Once, on GitHub: **Settings → Pages → Source: GitHub Actions**.

## The real arm

Use Chrome or Edge on a computer and choose **Connect my arm**. The arm must be calibrated once, which the **Calibrate** page (`calibrate.html`) does in the browser.

- Connecting never moves the arm or switches its motors on.
- The red Stop button and the Esc key stop it, and it holds its position.
- No joint turns faster than 90° per second, whatever a program asks for.
- A move past a joint's limit, or with the gripper into the table, is refused.
- Programs can read any motor but can't change its settings.

## Where things are

| | |
|---|---|
| `src/learn.ts`, `src/quiz.ts` | The guide's experiments and questions |
| `src/missions/` | The Python missions and their texts |
| `src/missions.ts` | The missions page |
| `src/py/so101.py` | What a mission can use: `arm.move`, `arm.go_to`, `ik`, … |
| `src/calibrate.ts`, `src/usb/calibrate.ts` | The calibration page and its steps |
| `src/robot.ts`, `src/usb/` | The on-screen arm, the real arm and the USB protocol |
| `src/kin.ts` | Forward and inverse kinematics |
| `src/scene/` | The 3D leader and follower |

## Credits

Adapted from [WebRobot](https://github.com/ailab-kr/webrobot) by ailab-kr (MIT). The 3D arm comes from [SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100) by TheRobotStudio (Apache-2.0). All licences are in `public/licenses.txt`.
