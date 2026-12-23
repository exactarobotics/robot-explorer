# Mission 9: the robot show. Change the numbers, or write act 5 yourself!
import math

BEATS_PER_MINUTE = 100
BEATS = 16
PETALS = 5


def title(text):
    print()
    print("~~~", text, "~~~")


title("ACT 1: waking up")
for pose, seconds in [
    (dict(base=0, shoulder=-20, elbow=-40, wrist=-20, twist=0, gripper=5), 1.6),
    (dict(gripper=80, wrist=-40), 0.8),
    (dict(gripper=5, wrist=0), 0.5),
    (dict(base=45, twist=30), 0.9),
    (dict(base=-45, twist=-30), 1.4),
    (dict(base=0, twist=0), 0.9),
]:
    arm.move(**pose, seconds=seconds)

title("ACT 2: a dance made from sine waves")
beat = 60 / BEATS_PER_MINUTE
w = math.pi / beat       # one sway every two beats


def dance(t):
    return dict(base=25 * math.sin(w * t / 2),
                shoulder=-12 + 7 * math.sin(w * t),
                elbow=-20 + 10 * math.cos(w * t),
                wrist=15 * math.sin(w * t),
                twist=40 * math.sin(w * t / 2 + math.pi / 4),
                gripper=40 + 30 * math.sin(w * t))


arm.follow(dance, BEATS * beat)

title("ACT 3: a flower in the air")


def flower(t):
    a = math.pi * min(1, t / 8)
    r = 6 * math.cos(PETALS * a)
    return ik(25, r * math.cos(a), 19 + r * math.sin(a))


arm.move(**flower(0), twist=0, gripper=0, seconds=1.2)
pen("rainbow")
arm.follow(flower, 8)
pen("off")

title("ACT 4: the cube trick")
X, Y = 16.6, 8.3         # next to the cube, as in mission 6
cube_back()
arm.go_to(X, Y, 10, tilt=90, gripper=70, seconds=1.4)
arm.go_to(X, Y, 1.4, tilt=90, seconds=1.0)
arm.move(gripper=18, seconds=0.6)
arm.go_to(X, 0, 16, seconds=1.2)
arm.move(twist=90, seconds=1.0)
arm.move(twist=0, seconds=1.0)
arm.go_to(X, -Y, 10, seconds=1.0)
arm.go_to(X, -Y, 1.6, tilt=90, seconds=1.0)
arm.move(gripper=70, seconds=0.5)
arm.go_to(X, -Y, 10, seconds=0.8)

title("THE END: take a bow")
arm.move(base=0, shoulder=0, elbow=0, wrist=0, gripper=20, seconds=1.4)
arm.move(shoulder=0, elbow=15, wrist=45, seconds=1.2)
arm.move(shoulder=0, elbow=0, wrist=0, seconds=1.4)
