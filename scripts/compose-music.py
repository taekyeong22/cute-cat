"""Compose the game's original, seamless felt-piano / music-box loop.

Run with Python, NumPy, SciPy and ffmpeg. No downloaded samples are used.
The shipped MP3 is checked in, so the static site needs no build step.
"""
from pathlib import Path
import subprocess
import tempfile
import numpy as np
from scipy.signal import lfilter
from scipy.io import wavfile

RATE, BPM = 32000, 76
BEAT = 60 / BPM
BARS = 16
FRAMES = round(BARS * 4 * BEAT * RATE)
song = np.zeros((FRAMES, 2), dtype=np.float64)


def note(midi, when, beats, level, pan=0, soft=False):
    duration = beats * BEAT + (1.2 if soft else .65)
    t = np.arange(round(duration * RATE)) / RATE
    frequency = 440 * 2 ** ((midi - 69) / 12)
    attack = 1 - np.exp(-t / (.09 if soft else .007))
    release = np.minimum(1, (duration - t) / .18)
    if soft:
        wave = (np.sin(2 * np.pi * frequency * t)
                + .12 * np.sin(2 * np.pi * frequency * 2.001 * t))
        envelope = attack * np.exp(-t / 2.1) * release
    else:
        wave = (np.sin(2 * np.pi * frequency * t) * np.exp(-t / 1.35)
                + .24 * np.sin(2 * np.pi * frequency * 2.002 * t) * np.exp(-t / .55)
                + .055 * np.sin(2 * np.pi * frequency * 3.997 * t) * np.exp(-t / .22))
        envelope = attack * release
    values = wave * envelope * level
    index = (round(when * BEAT * RATE) + np.arange(len(t))) % FRAMES
    for channel, gain in enumerate([np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)]):
        np.add.at(song[:, channel], index, values * gain)


# A gentle original 16-bar phrase. Chord, bass and melody parts are kept sparse.
chords = [
    [48, 60, 64, 67, 71], [45, 60, 64, 67, 69],
    [41, 57, 60, 64, 67], [43, 59, 62, 64, 67],
    [48, 60, 64, 67, 71], [45, 57, 60, 64, 67],
    [50, 57, 60, 65, 69], [43, 59, 62, 65, 67],
    [40, 55, 59, 62, 67], [45, 57, 60, 64, 67],
    [41, 57, 60, 64, 69], [43, 59, 62, 64, 67],
    [48, 60, 64, 67, 71], [50, 57, 60, 65, 69],
    [43, 59, 62, 65, 69], [43, 59, 62, 64, 67],
]
melodies = [
    [(0, 76, 1), (1.5, 74, .5), (2, 72, 1.5)],
    [(0, 71, 1), (1, 69, 1), (2.5, 72, 1)],
    [(.5, 69, 1), (1.5, 72, .5), (2, 76, 1.5)],
    [(0, 74, 1.5), (2, 71, 1), (3, 67, .75)],
    [(0, 72, 1), (1, 76, .75), (2.5, 79, 1)],
    [(.5, 76, 1), (2, 72, 1), (3, 71, .75)],
    [(0, 69, 1.5), (2, 65, .75), (3, 69, .75)],
    [(0, 71, 1), (1.5, 74, .75), (3, 72, .75)],
    [(.5, 71, 1), (2, 74, 1.5)],
    [(0, 72, 1), (1.5, 71, .5), (2, 69, 1.5)],
    [(.5, 69, .75), (1.5, 72, 1), (3, 76, .75)],
    [(0, 74, 1.5), (2, 71, 1.5)],
    [(0, 76, 1), (1.5, 74, .5), (2, 72, 1.5)],
    [(.5, 69, 1), (2, 65, 1), (3, 69, .75)],
    [(0, 71, 1), (1.5, 74, .75), (2.5, 72, .5)],
    [(0, 71, 1.5), (2, 67, 1.5)],
]
for bar, chord in enumerate(chords):
    start = bar * 4
    note(chord[0], start, 3.1, .115, -.05, soft=True)
    for i, pitch in enumerate(chord[1:]):
        note(pitch, start + .03 * i, 2.7, .026, (i - 1.5) * .22, soft=True)
    for step, index in enumerate([1, 3, 2, 4, 1, 3, 2, 4]):
        note(chord[index], start + step * .5, .35, .037 if step % 2 else .047, -.25)
    for when, pitch, beats in melodies[bar]:
        note(pitch, start + when, beats, .135, .15)

# Circular, filtered reflections make the tail join the first bar seamlessly.
dry = song.copy()
warm = lfilter([.17], [1, -.83], dry, axis=0)
for seconds, gain in [(.113, .16), (.227, .12), (.367, .09), (.521, .06)]:
    song += np.roll(warm[:, ::-1], round(seconds * RATE), axis=0) * gain
song -= song.mean(axis=0)
song *= .78 / np.max(np.abs(song))
output = Path(__file__).resolve().parents[1] / 'dist' / 'audio' / 'cozy-room.mp3'
output.parent.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory(prefix='nyang-score-') as temp:
    wav = Path(temp) / 'cozy-room.wav'
    wavfile.write(wav, RATE, (song * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(wav),
                    '-codec:a', 'libmp3lame', '-q:a', '4', '-map_metadata', '-1',
                    '-metadata', 'title=Sunbeam and Little Paws',
                    '-metadata', 'artist=Nyang Day original score', str(output)], check=True)
print(f'{output.name}: {FRAMES/RATE:.2f}s, {output.stat().st_size} bytes, peak .78, seamless 16-bar loop')
