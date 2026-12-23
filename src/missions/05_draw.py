# Mission 5: draw in the air. You choose points, ik() finds the angles.
import math

SHAPE = "heart"          # "heart", "star" or "circle"
SIZE = 6                 # cm
SECONDS = 8
X, HEIGHT = 25, 19       # the drawing is on an invisible wall 25 cm in front


def shape(s):
    """The point (left, up) for s from 0 to 1, about 1 unit in size."""
    a = 2 * math.pi * s
    if SHAPE == "heart":
        return (math.sin(a) ** 3,
                (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) / 16)
    if SHAPE == "star":
        corners = [(math.sin(4 * math.pi * k / 5), math.cos(4 * math.pi * k / 5)) for k in range(6)]
        k = min(int(s * 5), 4)
        part = s * 5 - k
        (x0, y0), (x1, y1) = corners[k], corners[k + 1]
        return x0 + (x1 - x0) * part, y0 + (y1 - y0) * part
    return math.sin(a), math.cos(a)


def path(t):
    left, up = shape(min(1, t / SECONDS))
    return ik(X, SIZE * left, HEIGHT + SIZE * up)


arm.move(**path(0), gripper=0, seconds=1.5)
pen("rainbow")
arm.follow(path, SECONDS)
pen("off")
print(f"A {SHAPE}, {2 * SIZE} cm wide, without choosing a single joint angle.")
