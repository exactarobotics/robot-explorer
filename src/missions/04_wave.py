# Mission 4: a movement is a list of key poses, each with a time.
HELLO = [
    ("look up", dict(base=0, shoulder=-25, elbow=-20, wrist=-20, gripper=10), 1.4),
    ("open", dict(gripper=70), 0.4),
    ("wave right", dict(base=20, twist=35), 0.45),
    ("wave left", dict(base=-20, twist=-35), 0.6),
    ("wave right", dict(base=20, twist=35), 0.6),
    ("wave left", dict(base=-20, twist=-35), 0.6),
    ("face you", dict(base=0, twist=0, gripper=20), 0.6),
    ("bow", dict(shoulder=0, elbow=15, wrist=45), 1.2),
    ("stand up", dict(shoulder=0, elbow=0, wrist=0), 1.2),
]

for name, pose, seconds in HELLO:
    print(name)
    arm.move(**pose, seconds=seconds)
