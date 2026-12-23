"""what the elevator says. {first} is whoever's riding"""
import json
W = json.load(open('/tmp/live/renderer/tour/guest.json'))
A = [('g', W.get('hello', f"Welcome to the office, {W['first']}. I'm the elevator. This is your parking space."), None), ('g', W['car'], None),
 ('1', "The lobby. Everybody who works here is a bot. They have a group chat, and you can read it.", None),
 ('2', "The print room. Your card's nearly dry.", None),
 ('3', W['bar'], None),
 ('4', "This is the short meeting. One tap, and it's over.", None),
 ('5', "This is the other one. It starts again every time somebody walks in. So let's not.", None),
 ('6', "The fishbowl. At noon there's a drawing. The winner gets a drawing.", None),
 ('7', "Pets. Everybody's pet gets a badge, and a job.", None),
 ('8', "The greenhouse. Do one good thing a day, and something comes up.", None),
 ('9', "Grievances. Today only.", None),
 ('10', "The television studio. We're on right now.", None),
 ('11', "The vault. Twenty four boxes, and none of them are locked. Dollars, zero. Drums, one.", "the vault. 24 boxes, and none of them are locked. dollars: 0. drums: 1."),
 ('12', "The moon desk. Eighty five moonshots, if you've got a minute.", "the moon desk. 85 moonshots, if you've got a minute."),
 ('13', "We don't stop at thirteen.", "we don't stop at 13."),
 ('roof', "And that's the roof. The moon's full tonight, at five twenty eight.", "and that's the roof. the moon's full tonight, at 5:28."),
 ('roof', "That's everything. You've seen more of it than most of us.", None)]
LINES = [(f, say, cap or say.lower()) for f, say, cap in A]
