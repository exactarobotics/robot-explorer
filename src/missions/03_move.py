# Mission 3: one movement, two ways. Watch the graphs below the arm.
ANGLE = 40               # degrees
TIME = 1.2               # seconds

arm.move(base=0, shoulder=-10, elbow=20, wrist=30, seconds=1.5)

print("Constant speed: it starts and stops with a jolt")
arm.move(base=ANGLE, seconds=TIME, smooth=False)
arm.move(base=-ANGLE, seconds=TIME * 2, smooth=False)
sleep(0.5)

print("Smooth: slow start, fast middle, slow end")
arm.move(base=ANGLE, seconds=TIME * 2)
arm.move(base=0, seconds=TIME)

print(f"Average speed: {ANGLE / TIME:.0f} degrees per second")
print(f"Top speed when smooth: {1.875 * ANGLE / TIME:.0f} degrees per second")
