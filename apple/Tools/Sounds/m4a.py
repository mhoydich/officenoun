"""Turns wavs into m4as, the way the apps want them.

    python3 m4a.py Resources/Phone/Sounds on-0.wav on-1.wav

There's room in an m4a for when it was made, three times over. That's rubbed out, so the same sound's always the same file, and git only shows what's really changed."""
import os, re, subprocess, sys

folder, *wavs = sys.argv[1:]
for wav in wavs:
    m4a = os.path.join(folder, os.path.basename(wav)[:-4] + '.m4a')
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '160000', wav, m4a], check=True)
    with open(m4a, 'r+b') as f:
        data = f.read()
        for box in re.compile(b'mvhd|tkhd|mdhd').finditer(data, data.index(b'moov')): f.seek(box.end() + 4); f.write(bytes(8))
