# Mission 10: no formulas. Each brain tries lots of poses and keeps the best.
# Python tries one after another. The graphics chip (GPU) tries millions at once.
import math
import random
import time

BRAINS = ["python", "gpu"]
BALLS = 6
THINKING = 0.15          # seconds Python may think about each ball
CLOSE = 1.0              # cm: this close counts as a touch


def tip(base, shoulder, elbow, wrist):
    """Forward kinematics, written out: angles -> (x, y, z)."""
    r, z, angle = 3.04, 11.66, 0
    for turn, forward, up in ((shoulder, 2.8, 11.257), (elbow, 13.49, 0.52), (wrist, 15.923, -0.79)):
        angle += math.radians(turn)
        r += forward * math.cos(angle) + up * math.sin(angle)
        z += up * math.cos(angle) - forward * math.sin(angle)
    b = math.radians(base)
    return r * math.cos(b), -r * math.sin(b), z


def python_brain(ball):
    best, found, tried, start = 1e9, None, 0, time.perf_counter()
    while time.perf_counter() - start < THINKING:
        pose = [random.uniform(-80, 80) for _ in range(4)]
        point = tip(*pose)
        tried += 1
        if point[2] > 3 and math.dist(point, ball) < best:
            best, found = math.dist(point, ball), pose
    return dict(zip(("base", "shoulder", "elbow", "wrist"), found)), tried, time.perf_counter() - start


random.seed(7)
points = [(random.uniform(18, 27), random.uniform(-14, 14), random.uniform(10, 24)) for _ in range(BALLS)]
speed = {}

for brain in BRAINS:
    print(f"\n{brain.upper()}")
    states, tried, seconds, touched = ["idle"] * BALLS, 0, 0, 0
    arm.move(base=0, shoulder=-20, elbow=0, wrist=0, gripper=0, seconds=1)
    for i, ball in enumerate(points):
        states[i] = "next"
        balls(points, states)
        pose, n, s = python_brain(ball) if brain == "python" else gpu_search(*ball)
        tried, seconds = tried + n, seconds + s
        # Raise the arm between balls, then go to the pose it found
        arm.move(base=pose["base"], shoulder=-20, elbow=0, wrist=0, seconds=0.6)
        arm.move(**pose, seconds=0.6)
        miss = math.dist(tip(**pose), ball)
        states[i] = "hit" if miss < CLOSE else "miss"
        touched += miss < CLOSE
        print(f"  ball {i + 1}: {n:>10,} poses in {s * 1000:5.0f} ms, {miss:.1f} cm away  {states[i]}")
        balls(points, states)
        arm.move(shoulder=-20, elbow=0, wrist=0, seconds=0.5)
    speed[brain] = tried / seconds
    print(f"  touched {touched} of {BALLS}, {speed[brain]:,.0f} poses per second")

if len(speed) == 2:
    print(f"\nThe GPU was {speed['gpu'] / speed['python']:,.0f} times faster on this computer.")
