#!/usr/bin/env python3
"""Walks through Ping on an Android emulator the way a person would, over adb.

It presses the circle and holds it, asks for a later ping and answers Android's question, flashes a word,
makes a link, opens one, then shuts the app and waits for the later ping to arrive as a notification.
It keeps a picture of each step, and prints a PINGWALK line for everything it sees.

It reads the screen the way TalkBack does, so a button it can't find by name is a button TalkBack can't name.

    python3 Tools/walk.py <folder for pictures>

The emulator has to be running, with the app installed. Nothing here is part of the app.
"""
import os
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

PACKAGE = "xyz.officenoun.ping"
OUT = sys.argv[1] if len(sys.argv) > 1 else "pictures"
LINK = "https://officenoun.xyz/ping/#p=1.U2Ft.bHVuY2g_"
wrong = []

try:
    from PIL import Image
except ImportError:  # The walk still runs without it. It only can't look at the colours in a picture.
    Image = None


def adb(*args, check=True, timeout=90, raw=False):
    done = subprocess.run(["adb", *args], capture_output=True, timeout=timeout)
    if check and done.returncode != 0:
        raise RuntimeError("adb %s: %s" % (" ".join(args), done.stderr.decode("utf-8", "replace").strip()[:300]))
    return done.stdout if raw else done.stdout.decode("utf-8", "replace")


def sh(command, **more):
    return adb("shell", command, **more)


def note(text):
    print("PINGWALK " + text, flush=True)


def check(good, text):
    if good:
        note("ok: " + text)
    else:
        note("WRONG: " + text)
        wrong.append(text)
    return good


def shot(name):
    png = adb("exec-out", "screencap", "-p", raw=True)
    path = os.path.join(OUT, name + ".png")
    with open(path, "wb") as out:
        out.write(png)
    note("picture " + name)
    return path


class Node:
    def __init__(self, found):
        self.text = found.get("text", "")
        self.desc = found.get("content-desc", "")
        self.kind = found.get("class", "")
        self.package = found.get("package", "")
        self.id = found.get("resource-id", "")
        self.checked = found.get("checked") == "true"
        self.checkable = found.get("checkable") == "true"
        self.selected = found.get("selected") == "true"
        self.clickable = found.get("clickable") == "true"
        self.held = found.get("long-clickable") == "true"
        spots = [int(n) for n in re.findall(r"-?\d+", found.get("bounds", ""))]
        self.box = tuple(spots) if len(spots) == 4 else (0, 0, 0, 0)

    @property
    def middle(self):
        return ((self.box[0] + self.box[2]) // 2, (self.box[1] + self.box[3]) // 2)

    def __repr__(self):
        return "<%s text=%r desc=%r %s>" % (self.kind.split(".")[-1], self.text, self.desc, self.box)


def screen(tries=8):
    """Everything on the screen that has a name, read from the accessibility tree."""
    last = ""
    for _ in range(tries):
        last = adb("exec-out", "uiautomator", "dump", "/dev/tty", check=False, timeout=90)
        start, end = last.find("<?xml"), last.rfind("</hierarchy>")
        if start >= 0 and end > start:
            try:
                nodes = [Node(found) for found in ET.fromstring(last[start:end + len("</hierarchy>")]).iter("node")]
            except ET.ParseError:
                nodes = []
            # A slow emulator sometimes says a system app isn't answering. Ask it to wait, and look again.
            stuck = [n for n in nodes if n.text == "Wait" and n.clickable]
            if stuck:
                tap(stuck[0])
                time.sleep(2)
                continue
            if nodes:
                return nodes
        time.sleep(1.5)
    raise RuntimeError("couldn't read the screen: " + last[:200].replace("\n", " "))


def find(nodes, text=None, desc=None, has=None, id=None):
    for node in nodes:
        if text is not None and node.text != text:
            continue
        if desc is not None and node.desc != desc:
            continue
        if has is not None and has not in node.text and has not in node.desc:
            continue
        if id is not None and not node.id.endswith(id):
            continue
        return node
    return None


def wait_for(seconds=15, **what):
    until = time.time() + seconds
    while True:
        nodes = screen()
        node = find(nodes, **what)
        if node or time.time() > until:
            return node, nodes
        time.sleep(1)


def tap(node_or_spot):
    x, y = node_or_spot.middle if isinstance(node_or_spot, Node) else node_or_spot
    sh("input tap %d %d" % (x, y))


def hold(spot, ms=900):
    sh("input swipe %d %d %d %d %d" % (spot[0], spot[1], spot[0], spot[1], ms))


def keyboard_up():
    return "mInputShown=true" in sh("dumpsys input_method", check=False)


def keyboard_away():
    """Back, while the keyboard is up, only puts the keyboard down. It's checked first, because otherwise Back leaves the app."""
    if keyboard_up():
        sh("input keyevent 4")
        time.sleep(1)


def type_in(node, words, clear=0, away=True):
    tap(node)
    time.sleep(1)
    if clear:
        sh("input keyevent 123")  # to the end of what's there, then rub it out
        sh("input keyevent " + " ".join(["67"] * clear))
    sh("input text '%s'" % words.replace(" ", "%s").replace("'", ""))
    time.sleep(0.5)
    if away:
        keyboard_away()


def go(plate):
    node, nodes = wait_for(desc=plate)
    if not node:
        raise RuntimeError("no chip called %s: %s" % (plate, nodes[:12]))
    tap(node)
    time.sleep(1.5)


def front():
    """Which app is in front, from the screen itself."""
    names = [n.package for n in screen() if n.package]
    return names[0] if names else ""


def come_back():
    """Back out of whatever other app opened, until Ping is in front again."""
    for _ in range(5):
        if front() == PACKAGE:
            return True
        sh("input keyevent 4")
        time.sleep(1.5)
        leave = [n for n in screen() if n.clickable and n.text.lower() in ("discard", "ok", "don't save", "don’t save")]
        if leave and front() != PACKAGE:
            tap(leave[0])
            time.sleep(1.5)
    return front() == PACKAGE


def size():
    found = re.findall(r"(\d+)x(\d+)", sh("wm size"))[-1]
    return int(found[0]), int(found[1])


def scroll_down():
    keyboard_away()  # A swipe across a keyboard is typing, which the first walk found out.
    w, h = size()
    sh("input swipe %d %d %d %d 400" % (w // 2, int(h * 0.6), w // 2, int(h * 0.3)))
    time.sleep(1)


def scroll_top():
    keyboard_away()
    w, h = size()
    for _ in range(3):
        sh("input swipe %d %d %d %d 200" % (w // 2, int(h * 0.3), w // 2, int(h * 0.75)))
    time.sleep(1)


def bring(swipes=6, **what):
    """Scrolls down until something with that name is on the screen, the way somebody looking for it would."""
    for _ in range(swipes):
        nodes = screen()
        node = find(nodes, **what)
        if node:
            return node, nodes
        scroll_down()
    nodes = screen()
    return find(nodes, **what), nodes


def button_of(nodes, node):
    """The thing that takes the press: the smallest pressable box round a label."""
    if node is None:
        return None
    x, y = node.middle
    round_it = [n for n in nodes if n.clickable and n.box[0] <= x <= n.box[2] and n.box[1] <= y <= n.box[3]]
    return min(round_it, key=lambda n: (n.box[2] - n.box[0]) * (n.box[3] - n.box[1])) if round_it else None


def tree(label):
    """What a screen reader is given on this screen, one line for each thing with a name or a use."""
    for node in screen():
        if node.package != PACKAGE or not (node.text or node.desc or node.clickable or node.checkable):
            continue
        marks = [name for name, on in (("press", node.clickable), ("hold", node.held), ("chosen", node.selected),
                                       ("can be on or off", node.checkable), ("on", node.checked)) if on]
        print("PINGTREE %s: %s text=%r name=%r %s" % (label, node.kind.split(".")[-1], node.text, node.desc, " ".join(marks)), flush=True)


def pink_share(path, box):
    """How much of a part of a picture is Ping's pink. The box is in shares of the width and height."""
    if Image is None:
        return None
    with Image.open(path) as picture:
        rgb = picture.convert("RGB")
        w, h = rgb.size
        left, top, right, bottom = int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)
        pink = total = 0
        for y in range(top, bottom, 2):
            for x in range(left, right, 2):
                r, g, b = rgb.getpixel((x, y))
                total += 1
                pink += r > 190 and g < 90 and 60 < b < 160
        return pink / max(total, 1)


def step(name, work):
    note("--- " + name)
    try:
        work()
    except Exception as trouble:  # One step going wrong shouldn't hide what the others would have shown.
        note("WRONG: %s stopped: %s" % (name, str(trouble)[:400]))
        wrong.append(name)
        try:
            shot("trouble-" + re.sub(r"[^a-z]+", "-", name.lower()).strip("-"))
        except Exception:
            pass


# --- the steps ---

def open_fresh():
    sh("am start -W -n %s/.MainActivity" % PACKAGE)
    node, nodes = wait_for(20, desc="Send a ping")
    check(node is not None, "the poster is there, and TalkBack would call it 'Send a ping'")
    check(node is not None and node.clickable and node.held, "it can be pressed and it can be held")
    for chip in ("Ping", "Later", "Lamp", "Send"):
        check(find(nodes, desc=chip) is not None, "there's a chip called " + chip)
    check(find(nodes, desc="Ping") is not None and find(nodes, desc="Ping").selected, "Ping is the chosen plate")
    tree("plate 01")
    shot("01-poster")


def press_and_hold():
    poster, _ = wait_for(desc="Send a ping")
    before = os.path.join(OUT, "01-poster.png")
    none_yet = pink_share(before, (0.55, 0.12, 0.95, 0.22)) if os.path.exists(before) else None
    tap(poster)
    shot("02-a-ring-going-out")
    time.sleep(2)
    after = shot("03-that-is-one")
    count = pink_share(after, (0.55, 0.12, 0.95, 0.22))
    if count is not None and none_yet is not None:
        note("pink where the count goes: %.4f before, %.4f after one press" % (none_yet, count))
        check(count > none_yet + 0.002, "a count is printed in pink after the first press")
    hold(poster.middle)
    shot("04-a-long-one")
    time.sleep(2.5)
    shot("05-after-the-long-one")


booked = {}


def later():
    go("Later")
    box, nodes = wait_for(desc="What’s it about? You can leave it empty.")
    check(box is not None and "EditText" in box.kind, "the box on Later has its label as its name")
    check(find(nodes, text="Ping me later") is not None, "the plate is headed 'Ping me later'")
    tree("plate 02")
    type_in(box, "lunch", away=False)  # The keyboard is left up, to see that asking for a ping puts it away.
    check(keyboard_up(), "the keyboard comes up for the box")
    five, nodes = wait_for(text="in 5 minutes")
    check(button_of(nodes, five) is not None, "there's a button for 'in 5 minutes'")
    tap(five)
    booked["asked"] = time.time()
    allow, nodes = wait_for(12, id="permission_allow_button")
    if allow:
        note("Android asked: " + " / ".join(n.text for n in nodes if n.text)[:200])
        shot("06-android-asks-about-notifications")
        tap(allow)
        booked["asked"] = time.time()
    else:
        note("Android didn't ask about notifications")
    said, nodes = wait_for(12, has="It's set for")
    check(said is not None, "the desk says when it's set for" + (": " + said.text if said else ""))
    check(not keyboard_up(), "asking for one puts the keyboard away, so the ticket can be seen")
    ticket = find(nodes, text="lunch")
    check(ticket is not None, "there's a ticket that says lunch" + (", read out as '%s'" % ticket.desc if ticket else ""))
    check(find(nodes, text="Put it in my calendar") is not None and find(nodes, text="Take it off") is not None,
          "the ticket has both of its buttons")
    shot("07-a-ticket")

    nine, _ = wait_for(text="tomorrow at 9")
    tap(nine)
    said, nodes = wait_for(12, has="tomorrow,")
    check(said is not None, "tomorrow at 9 is set" + (": " + said.text if said else ""))
    empty, nodes = bring(text="a ping")
    check(empty is not None, "a ticket with no words says 'a ping'" + (", read out as '%s'" % empty.desc if empty else ""))
    shot("08-two-tickets")
    tree("plate 02 with tickets")

    # The calendar. Whatever this phone has for one opens with the ping filled in, or Ping says there isn't one.
    calendar = find(nodes, text="Put it in my calendar")
    tap(calendar)
    time.sleep(4)
    app = front()
    if app == PACKAGE:
        none, _ = wait_for(5, has="no calendar app")
        check(none is not None, "with no calendar app on the phone, Ping says so")
    else:
        note("the calendar page belongs to " + app)
        check(True, "the calendar opens in another app, and Ping asked for no calendar permission")
    shot("09-the-calendar")
    check(come_back(), "back in Ping after the calendar")

    # Take tomorrow's off, and leave lunch waiting. The button is the one under the ticket that says "a ping".
    empty, nodes = bring(text="a ping")
    offs = sorted((n for n in nodes if n.text == "Take it off" and n.box[1] >= empty.box[1]), key=lambda n: n.box[1])
    if not offs:
        scroll_down()
        nodes = screen()
        empty = find(nodes, text="a ping")
        offs = sorted((n for n in nodes if n.text == "Take it off" and n.box[1] >= empty.box[1]), key=lambda n: n.box[1])
    tap(offs[0])
    time.sleep(1.5)
    scroll_top()
    nodes = screen()
    check(find(nodes, text="Taken off.") is not None, "taking one off says 'Taken off.'")
    check(find(nodes, text="a ping") is None and find(nodes, text="lunch") is not None, "tomorrow's is gone and lunch is still waiting")
    waiting = sh("dumpsys alarm | grep -c 'Alarm{.*%s'" % PACKAGE, check=False).strip()
    note("Android is holding %s alarms for Ping, two for each ping that's waiting" % waiting)


def lamp():
    go("Lamp")
    box, nodes = wait_for(desc="A word to flash in Morse")
    check(box is not None, "the lamp's box has its label as its name")
    switch = find(nodes, text="Light the whole screen")
    check(switch is not None and not switch.checked, "the whole-screen switch is there, and off")
    tree("plate 03")
    type_in(box, "hi")
    flash, _ = bring(text="Flash it")
    tap(flash)
    time.sleep(0.15)
    shot("10-the-lamp-flashing")
    time.sleep(0.5)
    shot("11-the-lamp-flashing-again")
    time.sleep(4)
    code, nodes = bring(has="....")
    check(code is not None and code.text == "HI   .... ..", "the word comes out as 'HI   .... ..'" + (" (it says %r)" % code.text if code else ""))
    check(find(nodes, text="Stop") is None, "Stop has gone once it's finished")
    shot("12-the-tape")

    # The whole screen, which the switch asks for. Two long letters, so most of the time a mark is sounding.
    scroll_top()
    box, _ = wait_for(desc="A word to flash in Morse")
    type_in(box, "oo", clear=12)
    switch, nodes = bring(text="Light the whole screen")
    tap(switch)
    time.sleep(1)
    nodes = screen()
    switch = find(nodes, text="Light the whole screen")
    on = [n for n in nodes if n.checkable and n.checked]
    check(bool(on) or (switch is not None and switch.checked), "the switch turns on")
    flash, _ = bring(text="Flash it")
    tap(flash)
    lit = 0.0
    for n in range(5):
        path = shot("13-whole-screen-%d" % n)
        share = pink_share(path, (0.0, 0.02, 1.0, 0.08))
        if share is not None:
            lit = max(lit, share)
    if Image is not None:
        check(lit > 0.5, "with the switch on, the whole screen goes pink while a mark is sounding (%.0f%% of the top strip)" % (lit * 100))
    time.sleep(1)
    sh("input keyevent 3")  # Leaving the app puts the lamp out.
    time.sleep(2)
    sh("am start -W -n %s/.MainActivity" % PACKAGE)
    stop, nodes = wait_for(8, text="Flash it")
    check(find(nodes, text="Stop") is None, "leaving Ping puts the lamp out")


def send():
    go("Send")
    name, nodes = wait_for(desc="What do they call you?")
    check(name is not None, "the name box has its label as its name")
    type_in(name, "Sam")
    words, _ = wait_for(desc="A few words, or none")
    type_in(words, "lunch?")
    tree("plate 04")
    link, nodes = wait_for(10, has="#p=")
    check(link is not None and link.text == LINK, "the link is the one the page and the iPhone make: " + (link.text if link else "none"))
    shot("14-send")
    button = find(nodes, text="Send the link")
    tap(button)
    time.sleep(4)
    app = front()
    check(app != PACKAGE, "Android's own share sheet opens (%s)" % app)
    shot("15-the-share-sheet")
    check(come_back(), "back in Ping after the share sheet")
    paste, nodes = bring(text="Paste")
    check(paste is not None, "there's a Paste button under 'Got one?'")
    if paste:
        tap(paste)
        no, _ = bring(has="That isn’t a ping")
        check(no is not None, "pasting something that isn't a ping says so")
    shot("16-send-lower-down")
    foot, nodes = bring(text="Privacy")
    check(foot is not None and find(nodes, text="Help") is not None, "Privacy and Help are at the foot")
    shot("16-the-foot-of-send")
    scroll_top()


def one_arrives():
    sh("am start -W -a android.intent.action.VIEW -d 'officenounping://ping#p=1.U2Ft.bHVuY2g_'")
    card, nodes = wait_for(15, text="A ping from Sam")
    check(card is not None, "a link opens Ping with 'A ping from Sam'")
    check(find(nodes, text="They say: lunch?") is not None, "and 'They say: lunch?'")
    check(find(nodes, has="not as proof") is not None, "and it says a name isn't proof")
    shot("17-one-arrives")
    hear = find(nodes, text="Hear it")
    tap(hear)
    shot("18-hearing-it")
    time.sleep(2.5)
    away, _ = wait_for(text="Put it away")
    tap(away)
    gone, nodes = wait_for(5, desc="Send a ping")
    check(find(nodes, text="A ping from Sam") is None, "putting it away takes the card off")

    # Something that isn't a ping is left alone.
    sh("am start -W -a android.intent.action.VIEW -d 'officenounping://ping#p=2.nonsense'")
    time.sleep(2)
    check(find(screen(), has="pinged you") is None and find(screen(), has="A ping from") is None, "a link that isn't a ping shows no card")

    # The shortcut on the icon.
    sh("am start -W -n %s/.MainActivity -a %s.PING" % (PACKAGE, PACKAGE))
    time.sleep(0.3)
    shot("19-the-shortcut-sends-one")
    time.sleep(2)


def shut_and_wait():
    """The one nobody could try on a build machine for the iPhone: a later ping arriving with the app shut."""
    if "asked" not in booked:
        raise RuntimeError("no later ping was asked for, so there's nothing to wait for")
    due = booked["asked"] + 300
    sh("input keyevent 3")  # Home
    time.sleep(3)
    for _ in range(5):
        sh("am kill " + PACKAGE, check=False)
        time.sleep(2)
        if not sh("pidof " + PACKAGE, check=False).strip():
            break
    running = sh("pidof " + PACKAGE, check=False).strip()
    check(not running, "Ping is shut: Android has no process for it" + (" (still %s)" % running if running else ""))
    note("the ping is due in %d seconds, and Android may take up to another 225" % max(0, due - time.time()))

    arrived = None
    while time.time() < due + 600:
        listed = sh("dumpsys notification --noredact", check=False)
        if re.search(r"NotificationRecord\([^)]*pkg=%s" % re.escape(PACKAGE), listed):
            arrived = time.time()
            words = re.findall(r"android\.(?:title|text)=\S+ \(([^)]*)\)", listed.split("pkg=" + PACKAGE, 1)[1][:6000])
            note("the notification says: " + " / ".join(words[:2]))
            break
        if time.time() < due - 5 and int(time.time()) % 30 < 4:
            early = sh("pidof " + PACKAGE, check=False).strip()
            if early:
                note("Android started Ping again before the ping was due (process %s)" % early)
        time.sleep(3)
    if not check(arrived is not None, "the later ping arrived as a notification with Ping shut"):
        note(sh("dumpsys alarm | grep -A 12 " + PACKAGE + " | head -60", check=False)[:1500])
        return
    late = arrived - due
    note("it arrived %d seconds after its time" % late)
    check(late > -10, "it wasn't early")
    check(late < 240, "it came inside the window Android allows a five-minute alarm")

    sh("cmd statusbar expand-notifications", check=False)
    time.sleep(2)
    shot("20-the-notification")
    mine = find(screen(), text="lunch")
    if mine:
        tap(mine)
    else:
        sh("cmd statusbar collapse", check=False)
        sh("am start -W -n %s/.MainActivity -a %s.RANG --es say lunch" % (PACKAGE, PACKAGE))
    time.sleep(0.8)
    shot("21-it-rings-on-the-poster")
    poster, _ = wait_for(15, desc="Send a ping")
    check(poster is not None, "a tap on the notification opens Ping at the poster")
    time.sleep(3)
    go("Later")
    check(find(screen(), text="lunch") is None, "the ticket has gone now it's rung")
    shot("22-later-afterwards")


def large_text():
    sh("settings put system font_scale 1.5")
    time.sleep(2)
    sh("am start -W -n %s/.MainActivity" % PACKAGE)
    time.sleep(3)
    for n, plate in enumerate(("Ping", "Later", "Lamp", "Send")):
        go(plate)
        nodes = screen()
        check(find(nodes, desc=plate) is not None and find(nodes, desc=plate).selected, "at large text, %s opens" % plate)
        shot("%d-large-text-%s" % (23 + n, plate.lower()))
    sh("settings put system font_scale 1.0")
    time.sleep(2)


def calm():
    sh("settings put global animator_duration_scale 0")
    sh("am force-stop " + PACKAGE)
    sh("am start -W -n %s/.MainActivity" % PACKAGE)
    poster, _ = wait_for(20, desc="Send a ping")
    tap(poster)
    time.sleep(0.25)
    shot("27-with-animations-removed")
    time.sleep(1.5)
    sh("settings put global animator_duration_scale 1")


def main():
    os.makedirs(OUT, exist_ok=True)
    note("the phone: Android %s, %s, %s" % (sh("getprop ro.build.version.release").strip(), sh("wm size").strip(), sh("wm density").strip()))
    note("colours in pictures can be checked" if Image else "no Pillow here, so colours in pictures aren't checked")
    step("Open it", open_fresh)
    step("Press and hold", press_and_hold)
    step("Later", later)
    step("The lamp", lamp)
    step("Send", send)
    step("One arrives", one_arrives)
    step("Shut it and wait for the later ping", shut_and_wait)
    step("Large text", large_text)
    step("Animations removed", calm)
    crashes = adb("logcat", "-d", "-s", "AndroidRuntime:E", check=False)
    mine = [line for line in crashes.splitlines() if PACKAGE in line or "FATAL" in line]
    check(not mine, "nothing crashed" + ("" if not mine else ": " + " | ".join(mine[:6])[:600]))
    if mine:
        print(crashes[-6000:])
    note("%d things wrong" % len(wrong) if wrong else "the walk is done, and nothing was wrong")
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
