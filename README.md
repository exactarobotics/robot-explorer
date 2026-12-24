# Robot Explorer

A hands-on website about a real robot arm, the SO-101, for students aged 14 to 18. By Exacta Robotics.

- **Guide** (`index.html`): six stages with an experiment each, quizzes, badges and a printable certificate. Three levels of explanation.
- **Missions** (`missions.html`): twelve Python programs students can read, change and run. They run in the browser, on the arm on screen or on a real arm.
- **Calibrate** (`calibrate.html`): four steps that teach a real arm its middle and its limits. The result is stored in the motors, the same way LeRobot does it.
- **Planar robot** (`planar.html`, `planar-missions.html`): the basics with a flat, three-joint robot on a printed grid. Six stages (joints, coordinates, forward kinematics, workspace, inverse kinematics, paths) and eight Python missions. `planar-setup.html` connects the real one (three Feetech STS motors on a USB bus board): which motor is which, which way it turns and its range are shown by hand once and kept in the browser. The strip at the top of every page switches between the two robots, and one account keeps the progress of both.
- **Account** (`account.html`): students can sign up, sign in and see their progress. It is optional.

Nothing to install. Progress and code are kept in the student's browser, and in their account if they have one.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

`npm run build` makes the website in `dist/`, and `npm test` checks the arm's geometry.

## Student accounts

Accounts and progress are kept in [Firebase](https://firebase.google.com) (free Spark plan). To connect a project:

1. In the Firebase console, create a project and leave it on the Spark plan.
2. **Authentication → Sign-in method**: enable **Email/Password**.
3. **Firestore Database**: create a database in production mode, then paste `firestore.rules` under **Rules** and publish. These rules are what keeps students out of each other's progress.
4. **Project settings → Your apps → Web**: register an app and copy its `firebaseConfig` values into `src/firebase.ts`. They are not secret.

While `src/firebase.ts` has no project, the site hides everything about accounts.

To try it without a project, run `npx firebase-tools emulators:start --project demo-robot-explorer` and, in a second terminal, `VITE_EMULATOR=1 npm run dev`.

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
| `src/planar/` | The planar robot: guide, missions, maths, drawing and the real robot (`real.ts`, `usb.ts`, `setup.ts`). **Its link lengths and joint limits are at the top of `kin.ts`. They are estimates from a photo: put the measured ones there** |
| `src/py/planar.py` | What the planar robot's Python programs can use |
| `src/account*.ts`, `src/cloud.ts`, `src/progress.ts` | Accounts and saved progress |
| `src/robot.ts`, `src/usb/` | The on-screen arm, the real arm and the USB protocol |
| `src/kin.ts` | Forward and inverse kinematics |
| `src/scene/` | The 3D leader and follower |

## Credits

Adapted from [WebRobot](https://github.com/ailab-kr/webrobot) by ailab-kr (MIT). The 3D arm comes from [SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100) by TheRobotStudio (Apache-2.0). All licences are in `public/licenses.txt`.
