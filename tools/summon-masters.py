"""Trim full-detail character loops with no generation loss. Run from repo root:
python tools/summon-masters.py /path/to/SIGNALFALL
Sources pinned to CyberLopz/SIGNALFALL beca2f6ee0fa39c578ba0ff8ba80c54c0c98d13d.
"""
import subprocess
import sys
from pathlib import Path

masters = {
  "0": "cardart/loops/the-eleventh-day-loop.mp4",
  "13": "showcase/aegis-loop-v2.mp4",
  "14": "cardart/loops/primwall-loop.mp4",
  "15": "cardart/loops/heliodor-loop.mp4",
  "37": "cardart/loops/moth-exe-loop.mp4",
  "38": "cardart/loops/requiem-prime-loop.mp4",
  "39": "cardart/loops/nullharvest-loop.mp4",
  "61": "cardart/loops/the-drowned-root-loop-v2.mp4",
  "62": "cardart/loops/grandfathom-loop.mp4",
  "63": "cardart/loops/pressure-saint-loop.mp4",
  "85": "cardart/loops/mother-of-echoes-loop.mp4",
  "86": "cardart/loops/the-first-hymn-loop.mp4",
  "87": "cardart/loops/saint-frequency-loop.mp4",
  "121": "cardart/saint-of-small-hours-loop-v2.mp4",
  "133": "cardart/loops/the-first-word-loop.mp4",
  "134": "cardart/loops/duplex-wraith-legendary-loop.mp4",
  "135": "cardart/loops/sable-loop.mp4",
  "141": "cardart/loops/subject-zero-loop.mp4",
  "153": "cardart/loops/griever-loop.mp4"
}
folder = Path('dist/art/summons')
folder.mkdir(parents=True, exist_ok=True)
for number, name in masters.items():
    subprocess.run([
        'ffmpeg', '-loglevel', 'error', '-y', '-i', str(Path(sys.argv[1]) / name),
        '-map', '0:v:0', '-t', '3.5', '-c:v', 'copy', '-map_metadata', '-1',
        '-movflags', '+faststart', str(folder / (number + '.mp4'))
    ], check=True)
