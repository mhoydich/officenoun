#!/usr/bin/env python3
"""Walks through Ping on an Android emulator the way a person would, over adb.

It presses the circle and holds it, asks for a later ping and answers Android's question, flashes a word,
makes a link, opens one, then shuts the app and waits for the later ping to arrive as a notification.
It keeps a picture of each step, and prints a PINGWALK line for everything it sees.

It reads the screen the way TalkBack does, so a button it can't find by name is a button TalkBack can't name.

    python3 Tools/walk.py <folder for pictures>
    python3 Tools/walk.py <folder for pictures> quick

The emulator has to be running, with the app installed. Tools/emulator.sh starts one. Nothing here is part of the app.

The whole walk takes about half an hour, most of it waiting for pings asked for in five minutes. "quick" is the two
minutes at the front: open it, press it, and visit each plate. It's what the build that ships is put through.
"""
import os
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

PACKAGE = "xyz.officenoun.ping"
OUT = sys.argv[1] if len(sys.argv) > 1 else "pictures"
QUICK = len(sys.argv) > 2 and sys.argv[2] == "quick"
LINK = "https://officenoun.xyz/ping/#p=1.U2Ft.bHVuY2g_"
wrong = []
desk_noun = None  # where the Noun at the desk is on the screen, once the poster has been found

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


def inside(inner, outer):
    x, y = inner.middle
    return inner is not outer and outer.box[0] <= x <= outer.box[2] and outer.box[1] <= y <= outer.box[3]


def control_of(nodes, node):
    """The thing a label belongs to: the smallest box round it that can be pressed, chosen, switched or typed in."""
    if node is None:
        return None
    round_it = [n for n in nodes if n.package == PACKAGE and (n.clickable or n.selected or n.checkable or "EditText" in n.kind)
                and (n is node or inside(node, n))]
    return min(round_it, key=lambda n: (n.box[2] - n.box[0]) * (n.box[3] - n.box[1])) if round_it else None


def tree(label):
    """What a screen reader is given on this screen.

    Compose hands over a control and its label as two things, one inside the other, and TalkBack reads them as one.
    So each control is printed with the names found inside it, and text that belongs to no control is printed by itself.
    """
    nodes = [n for n in screen() if n.package == PACKAGE]
    controls = [n for n in nodes if n.clickable or n.selected or n.checkable or "EditText" in n.kind]
    owned = set()
    for control in controls:
        names = [n.text or n.desc for n in nodes if (n is control or inside(n, control)) and (n.text or n.desc)
                 and (n is control or n not in controls)]
        for n in nodes:
            if inside(n, control) and n not in controls:
                owned.add(id(n))
        what = [word for word, on in (("type here", "EditText" in control.kind), ("chosen", control.selected),
                                      ("switch", control.checkable), ("on", control.checked),
                                      ("press", control.clickable and "EditText" not in control.kind), ("hold", control.held and "EditText" not in control.kind)) if on]
        print("PINGTREE %s: [%s] %s" % (label, ", ".join(what), " / ".join(names) if names else "NO NAME"), flush=True)
    for n in nodes:
        if n not in controls and id(n) not in owned and (n.text or n.desc):
            print("PINGTREE %s: text: %s" % (label, (n.text or n.desc)[:90]), flush=True)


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


def noggles(path):
    """The colour of the top bar of the Noun's left noggle. Every Noun has one in the same square: across 10, down 11, of 32."""
    if Image is None or desk_noun is None:
        return None
    left, top, right, bottom = desk_noun
    with Image.open(path) as picture:
        return picture.convert("RGB").getpixel((int(left + (right - left) * 10.5 / 32), int(top + (bottom - top) * 11.5 / 32)))


def near(colour, wanted, by=14):
    return colour is not None and all(abs(a - b) <= by for a, b in zip(colour, wanted))


PALE_PINK, PINK = (0xef, 0xbc, 0xc4), (0xe8, 0x24, 0x6f)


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
    chip = control_of(nodes, find(nodes, desc="Ping"))
    check(chip is not None and chip.selected, "Ping is the chosen plate, and a screen reader is told so")
    global desk_noun
    noun = next((n for n in nodes if n.desc.startswith("Today's Office Noun: ")), None)
    wearing = noun.desc.split(": ", 1)[1].split(", ") if noun else []
    check(noun is not None and 2 <= len(wearing) <= 3 and wearing[0].endswith(" head") and "noggles" in wearing[1],
          "TalkBack is told who's at the desk: %r" % (noun.desc if noun else None))
    desk_noun = noun.box if noun else None
    tree("plate 01")
    rest = noggles(shot("01-poster"))
    if rest is not None:
        check(near(rest, PALE_PINK), "the Noun at the desk is printed pale: its noggles are %s" % (rest,))


def press_and_hold():
    poster, _ = wait_for(desc="Send a ping")
    before = os.path.join(OUT, "01-poster.png")
    none_yet = pink_share(before, (0.55, 0.12, 0.95, 0.22)) if os.path.exists(before) else None
    tap(poster)
    going = noggles(shot("02-a-ring-going-out"))
    time.sleep(2)
    after = shot("03-that-is-one")
    if going is not None:
        note("the Noun's noggles just after a press: %s, and two seconds later: %s" % (going, noggles(after)))
        check(near(noggles(after), PALE_PINK), "two seconds after a press the Noun is pale again")
    count = pink_share(after, (0.55, 0.12, 0.95, 0.22))
    if count is not None and none_yet is not None:
        note("pink where the count goes: %.4f before, %.4f after one press" % (none_yet, count))
        check(count > none_yet + 0.002, "a count is printed in pink after the first press")
    hold(poster.middle)
    long_one = noggles(shot("04-a-long-one"))
    if long_one is not None:
        # Two rings take about a second and a half, and the picture is taken while they're out.
        check(long_one[1] < 150 and long_one[0] > 200, "while a long one is out the Noun is inked, and its noggles are pink: %s" % (long_one,))
    time.sleep(2.5)
    settled = noggles(shot("05-after-the-long-one"))
    if settled is not None:
        check(near(settled, PALE_PINK), "and it's pale again afterwards: %s" % (settled,))


booked = {}


def later():
    go("Later")
    box, nodes = wait_for(desc="What’s it about? You can leave it empty.")
    field = control_of(nodes, box)
    check(field is not None and "EditText" in field.kind, "the box on Later has its label as its name")
    check(find(nodes, text="Ping me later") is not None, "the plate is headed 'Ping me later'")
    tree("plate 02")
    type_in(box, "lunch", away=False)  # The keyboard is left up, to see that asking for a ping puts it away.
    check(keyboard_up(), "the keyboard comes up for the box")
    five, nodes = wait_for(text="in 5 minutes")
    check(control_of(nodes, five) is not None and control_of(nodes, five).clickable, "there's a button for 'in 5 minutes'")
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
    both = [find(nodes, has="Put it in my calendar"), find(nodes, has="Take it off")]
    check(all(both), "the ticket has both of its buttons")
    check(all(both) and all(n.desc.endswith("lunch") for n in both),
          "and a screen reader is told which ticket each is for" + (": '%s'" % both[1].desc if all(both) else ""))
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
    calendar = find(nodes, has="Put it in my calendar")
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
    mine = "Take it off, " + empty.desc
    off = find(nodes, desc=mine)
    if off is None:
        scroll_down()
        off = find(screen(), desc=mine)
    check(off is not None, "the button that takes tomorrow's off is called '%s'" % mine)
    tap(off)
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
    sh("input keyevent 223")  # and the screen is put to sleep, the way a phone in a pocket is
    time.sleep(2)
    check("mWakefulness=Asleep" in sh("dumpsys power", check=False) or "mWakefulness=Dozing" in sh("dumpsys power", check=False),
          "the screen is off")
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
    note("with Ping shut and the screen off, it arrived %d seconds after its time" % late)
    check(late > -10, "it wasn't early")
    check(late < 270, "it came inside the three and three quarter minutes Android allows itself for a five-minute alarm")

    sh("input keyevent 224")  # wake the phone, and open the list of notifications
    sh("input keyevent 82")
    time.sleep(1.5)
    sh("cmd statusbar expand-notifications", check=False)
    mine, _ = wait_for(12, text="lunch")
    shot("20-the-notification")
    if check(mine is not None, "the notification is in the list, and says lunch"):
        tap(mine)
        time.sleep(1.0)
        shot("21-it-rings-on-the-poster")
        time.sleep(0.8)
        shot("21-it-rings-on-the-poster-again")
        poster, _ = wait_for(15, desc="Send a ping")
        check(poster is not None, "a tap on the notification opens Ping at the poster")
        shot("21-the-poster-says-which-ping-it-was")
    else:
        sh("cmd statusbar collapse", check=False)
        sh("am start -W -n %s/.MainActivity" % PACKAGE)
    time.sleep(3)
    go("Later")
    check(find(screen(), text="lunch") is None, "the ticket has gone now it's rung")
    shot("22-later-afterwards")


def resting():
    """The same again with the phone made to rest the way it does after lying still, which is when Android holds most alarms back."""
    go("Later")
    box, _ = wait_for(desc="What’s it about? You can leave it empty.")
    type_in(box, "nap")
    five, _ = wait_for(text="in 5 minutes")
    tap(five)
    asked = time.time()
    said, _ = wait_for(12, has="It's set for")
    check(said is not None, "another one is set" + (": " + said.text if said else ""))
    due = asked + 300
    sh("input keyevent 3")
    time.sleep(3)
    for _ in range(5):
        sh("am kill " + PACKAGE, check=False)
        time.sleep(2)
        if not sh("pidof " + PACKAGE, check=False).strip():
            break
    check(not sh("pidof " + PACKAGE, check=False).strip(), "Ping is shut again")
    sh("input keyevent 223")
    sh("dumpsys battery unplug", check=False)
    time.sleep(2)
    note("Android says: " + sh("dumpsys deviceidle force-idle", check=False).strip()[:120])
    state = sh("dumpsys deviceidle get deep", check=False).strip()
    check(state == "IDLE", "the phone is resting, in the state Android calls deep idle (it says %s)" % state)
    try:
        arrived = None
        while time.time() < due + 900:
            if re.search(r"NotificationRecord\([^)]*pkg=%s" % re.escape(PACKAGE), sh("dumpsys notification --noredact", check=False)):
                arrived = time.time()
                break
            time.sleep(3)
        still = sh("dumpsys deviceidle get deep", check=False).strip()
        if check(arrived is not None, "the later ping arrived with Ping shut and the phone resting"):
            note("with the phone resting, it arrived %d seconds after its time (the phone was still %s)" % (arrived - due, still))
            check(arrived - due > -10, "it wasn't early")
        else:
            note(sh("dumpsys alarm | grep -B 2 -A 6 'Alarm{.*%s' | head -40" % PACKAGE, check=False)[:1500])
    finally:
        sh("dumpsys deviceidle unforce", check=False)
        sh("dumpsys battery reset", check=False)
        sh("input keyevent 224")
        sh("input keyevent 82")
        time.sleep(2)
    sh("cmd statusbar expand-notifications", check=False)
    time.sleep(2)
    shot("22-the-second-notification")
    sh("cmd statusbar collapse", check=False)
    sh("am start -W -n %s/.MainActivity" % PACKAGE)
    time.sleep(2)


def restart():
    """Android forgets every alarm when the phone restarts. Ping is told when it's back up, and sets them again without being opened."""
    sh("settings put global animator_duration_scale 1")
    sh("am start -W -n %s/.MainActivity" % PACKAGE)
    go("Later")
    nine, _ = wait_for(text="tomorrow at 9")
    tap(nine)
    said, _ = wait_for(12, has="tomorrow,")
    check(said is not None, "one is set for tomorrow at 9")
    count = "dumpsys alarm | grep -c 'Alarm{.*%s}'" % PACKAGE
    before = sh(count, check=False).strip()
    note("before the restart Android holds %s alarms for Ping" % before)
    adb("reboot", check=False)
    time.sleep(15)
    adb("wait-for-device", timeout=300)
    until = time.time() + 400
    while time.time() < until and sh("getprop sys.boot_completed", check=False).strip() != "1":
        time.sleep(3)
    check(sh("getprop sys.boot_completed", check=False).strip() == "1", "the phone came back up")
    after = "0"
    until = time.time() + 180
    while time.time() < until:
        after = sh(count, check=False).strip()
        if after == before and after not in ("", "0"):
            break
        time.sleep(5)
    note("after the restart, with Ping never opened, Android holds %s alarms for Ping" % after)
    check(after == before and after not in ("", "0"), "the waiting ping's alarms were set again after the restart")
    sh("input keyevent 224")
    sh("input keyevent 82")
    sh("am start -W -n %s/.MainActivity" % PACKAGE)
    go("Later")
    check(find(screen(), text="a ping") is not None, "and its ticket is still on the Later plate")
    shot("28-after-a-restart")


def large_text():
    sh("settings put system font_scale 1.5")
    time.sleep(2)
    sh("am start -W -n %s/.MainActivity" % PACKAGE)
    time.sleep(3)
    for n, plate in enumerate(("Ping", "Later", "Lamp", "Send")):
        go(plate)
        nodes = screen()
        chip = control_of(nodes, find(nodes, desc=plate))
        check(chip is not None and chip.selected, "at large text, %s opens" % plate)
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


def each_plate():
    for plate, heading in (("Later", "Ping me later"), ("Lamp", "Signal lamp"), ("Send", "Ping somebody"), ("Ping", None)):
        go(plate)
        nodes = screen()
        chip = control_of(nodes, find(nodes, desc=plate))
        check(chip is not None and chip.selected, "%s opens" % plate)
        if heading:
            check(find(nodes, text=heading) is not None, "and it's headed '%s'" % heading)
        shot("quick-" + plate.lower())


def main():
    os.makedirs(OUT, exist_ok=True)
    note("the phone: Android %s, %s, %s" % (sh("getprop ro.build.version.release").strip(), sh("wm size").strip(), sh("wm density").strip()))
    note("colours in pictures can be checked" if Image else "no Pillow here, so colours in pictures aren't checked")
    step("Open it", open_fresh)
    step("Press and hold", press_and_hold)
    if QUICK:
        step("Each plate", each_plate)
        crashes = adb("logcat", "-d", "-s", "AndroidRuntime:E", check=False)
        mine = [line for line in crashes.splitlines() if PACKAGE in line or "FATAL" in line]
        check(not mine, "nothing crashed" + ("" if not mine else ": " + " | ".join(mine[:6])[:600]))
        if mine:
            print(crashes[-6000:])
        note("%d things wrong" % len(wrong) if wrong else "the quick walk is done, and nothing was wrong")
        sys.exit(1 if wrong else 0)
    step("Later", later)
    step("The lamp", lamp)
    step("Send", send)
    step("One arrives", one_arrives)
    step("Shut it and wait for the later ping", shut_and_wait)
    step("The same with the phone resting", resting)
    step("Large text", large_text)
    step("Animations removed", calm)
    step("Restart the phone", restart)
    crashes = adb("logcat", "-d", "-s", "AndroidRuntime:E", check=False)
    mine = [line for line in crashes.splitlines() if PACKAGE in line or "FATAL" in line]
    check(not mine, "nothing crashed" + ("" if not mine else ": " + " | ".join(mine[:6])[:600]))
    if mine:
        print(crashes[-6000:])
    note("%d things wrong" % len(wrong) if wrong else "the walk is done, and nothing was wrong")
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
