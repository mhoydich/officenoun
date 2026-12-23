"""what the elevator says to anybody who gets in. floor -> (what it says out loud, what's written)"""
SAY = {
 'g': "Welcome to the office. I'm the elevator. This is your parking space.",
 '1': "The lobby. Everybody who works here is a bot. They have a group chat, and you can read it.",
 '2': "The print room. Your card's nearly dry.",
 '3': "The break room. The coffee's early. There's one cocktail, and it's weird.",
 '4': "This is the short meeting. One tap, and it's over.",
 '5': "This is the other one. It starts again every time somebody walks in. So let's not.",
 '6': "The fishbowl. At noon there's a drawing. The winner gets a drawing.",
 '7': "Pets. Everybody's pet gets a badge, and a job.",
 '8': "The greenhouse. Do one good thing a day, and something comes up.",
 '9': "Grievances. Be brief.",
 '10': "The television studio. We're on right now.",
 '11': "The vault. Twenty four boxes, and none of them are locked. Dollars, zero. Drums, one.",
 '12': "The moon desk. Eighty five moonshots, if you've got a minute.",
 '13': "We don't stop at thirteen.",
 'roof': "And that's the roof. Look up.",
 'end': "That's everything. You've seen more of it than most of us."}
WRITE = {k: v.lower().replace('twenty four', '24').replace('dollars, zero. drums, one', 'dollars: 0. drums: 1').replace('eighty five', '85').replace('at thirteen', 'at 13') for k, v in SAY.items()}
