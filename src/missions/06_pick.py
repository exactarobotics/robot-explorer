# Mission 6: pick up the cube and put it on the target.
# With a real arm: put a small cube (about 2.5 cm) 18 cm in front of
# the base motor and 9 cm to the arm's left. The target is on the right.
import math

CUBE = (18, 9)
TARGET = (18, -9)
SAFE = 10                # cm: fly this high
DOWN = 90                # gripper straight down, or as near to it as the arm can
FINGER = 1.6             # cm: the tip is the finger that doesn't move


def beside(spot):
    """The place for that finger: next to the cube, on the side of the base."""
    x, y = spot
    k = 1 - FINGER / math.hypot(x, y)
    return x * k, y * k


CUBE, TARGET = beside(CUBE), beside(TARGET)
cube_back()
print("1. above the cube, gripper open")
arm.go_to(*CUBE, SAFE, tilt=DOWN, gripper=70, twist=0, seconds=1.6)
print("2. down")
arm.go_to(*CUBE, 1.4, tilt=DOWN, seconds=1.2)
print("3. close")
arm.move(gripper=18, seconds=0.7)      # lower squeezes harder
print("4. up")
arm.go_to(*CUBE, SAFE, seconds=1.0)
print("5. across")
arm.go_to(*TARGET, SAFE, seconds=1.6)
print("6. down and let go")
arm.go_to(*TARGET, 1.6, tilt=DOWN, seconds=1.2)
arm.move(gripper=70, seconds=0.5)
print("7. away")
arm.go_to(*TARGET, SAFE, seconds=1.0)
