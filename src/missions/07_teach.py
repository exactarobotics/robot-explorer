# Mission 7: you show a movement, the arm repeats it.
SECONDS = 6
SPEED = 1.0              # 2.0 plays it twice as fast

demo = arm.record(SECONDS, "Move the arm!")
print(f"Recorded {len(demo)} rows of 6 joints = {len(demo) * 6} numbers")
for t, angles in demo[::25]:
    print(f"  {t:4.1f} s ", "  ".join(f"{v:+4.0f}" for v in angles.values()))


def path(t):
    """The recorded angles at time t, filling in between two rows."""
    t = t * SPEED + demo[0][0]
    for (t0, a), (t1, b) in zip(demo, demo[1:]):
        if t <= t1:
            k = max(0, (t - t0) / (t1 - t0))
            return {j: a[j] + (b[j] - a[j]) * k for j in a}
    return demo[-1][1]


print("Now the arm repeats it")
arm.follow(path, (demo[-1][0] - demo[0][0]) / SPEED)
print("This is replay: it copied the numbers and learned nothing. See mission 8.")
