# Mission 12: choose some waypoints, then the robot travels through them.
SECONDS = 1.5            # from one waypoint to the next
PAUSE = 0.3              # how long it waits at each one
ROUNDS = 1

count = ask_number("How many waypoints?", 2, 10)

# 1. Set them: move the arm, press the button, and so on
arm.relax()
waypoints, places = [], []
for n in range(1, count + 1):
    angles = arm.teach(f"Save waypoint {n} of {count}")
    waypoints.append(angles)
    places.append(fk(angles))
    balls(places)
    x, y, z = places[-1]
    print(f"Waypoint {n}: {x:5.1f} forward {y:+6.1f} left {z:5.1f} up (cm)")
arm.hold()
countdown("Hands off! The robot moves next")

# 2. Travel through them
for r in range(ROUNDS):
    print("Back to the first waypoint, the way we came")
    for angles in reversed(waypoints[:-1]):
        arm.move(seconds=SECONDS, **angles)

    pen("on")
    for n, angles in enumerate(waypoints):
        balls(places, ["hit" if k < n else "next" if k == n else "idle" for k in range(count)])
        arm.move(seconds=SECONDS, **angles)
        print(f"  reached waypoint {n + 1}")
        sleep(PAUSE)
    balls(places, ["hit"] * count)
    pen("off")
print("The route is finished!")
