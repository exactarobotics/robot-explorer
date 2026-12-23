# Mission 1: talk to a motor with bytes you build yourself.
PING, READ = 1, 2
POSITION = 56            # where a motor keeps its position


def packet(motor, instruction, *data):
    body = [motor, len(data) + 2, instruction, *data]
    check = ~sum(body) & 0xFF
    return [0xFF, 0xFF, *body, check]


def show(data):
    return " ".join(f"{b:02X}" for b in data)


print("1. Is motor 1 there?")
question = packet(1, PING)
print("   sent  ", show(question))
answer = send(question)
print("   answer", show(answer) or "(nothing)")

print("2. Where is each motor?")
for motor in range(1, 7):
    answer = send(packet(motor, READ, POSITION, 2))
    if not answer:
        print(f"   motor {motor}: no answer")
        continue
    low, high = answer[5], answer[6]
    step = low + high * 256
    angle = (step - 2048) * 360 / 4096
    print(f"   motor {motor}: {show(answer)}  ->  step {step} = {angle:+.1f} degrees")
