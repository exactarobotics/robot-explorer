# Mission 2: read the joint angles while you move the arm.
SECONDS = 10

arm.relax()              # motors off, so you can move it
print("Move the arm! On screen, use the sliders below the picture.")

readings = 0
for i in range(SECONDS * 2):
    angles = arm.read()
    readings += 1
    print("  ".join(f"{name} {value:+4.0f}" for name, value in angles.items()))
    sleep(0.5)

x, y, z = fk(arm.read())
print(f"The tip is now {x:.1f} cm forward, {y:.1f} cm to the left and {z:.1f} cm up.")
arm.hold()
