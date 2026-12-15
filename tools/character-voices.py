"""Render two original neural voice lines. Run from repo root with model directory as argument.
Uses Kokoro v1.0 with kokoro-onnx 0.6.1, ONNX Runtime, NumPy and FFmpeg.
Only rendered audio goes to the site. No voice models run on the player's device.
"""
from pathlib import Path
import shutil
import subprocess
import sys

import numpy as np
import onnxruntime as rt
from kokoro_onnx import Kokoro

models = Path(sys.argv[1])
opts = rt.SessionOptions()
opts.intra_op_num_threads = 3
opts.inter_op_num_threads = 1
session = rt.InferenceSession(str(models/'kokoro-v1.0.onnx'), opts, providers=['CPUExecutionProvider'])
model = Kokoro.from_session(session, str(models/'voices-v1.0.bin'))

# Blend only speaker embeddings before inference. Each character has one dry, mono take.
# Explicit stress on "I" and "rewrite", and a brief breath before Griever's last word.
lines = [
    (135, 'sable-v3', 'ˈaɪ ɹiːɹˈaɪt jɔː fˈeɪt.', .94, {'bm_daniel': .48, 'am_onyx': .52}),
    (153, 'griever-v3', 'lˈɛt ɪt ˈɔːl, fˈɔːl.', .86, {'am_onyx': .85, 'am_michael': .15}),
]
for n, name, phonemes, speed, blend in lines:
    speaker = sum(model.get_voice_style(k)*weight for k, weight in blend.items())
    x, sr = model.create(phonemes, voice=speaker, speed=speed, is_phonemes=True)
    assert np.isfinite(x).all() and 1.3 < len(x)/sr < 2.3
    target = Path('dist/audio')/(name+'.mp3')
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-',
        '-af', 'highpass=f=55,acompressor=threshold=0.12:ratio=2:attack=6:release=85:makeup=2.1,alimiter=limit=0.86:level=false:latency=1',
        '-ar', '48000', '-c:a', 'libmp3lame', '-b:a', '160k', str(target)
    ], input=x.astype('<f4').tobytes(), check=True)
    # Previous clients may still request the numbered path.
    shutil.copyfile(target, target.with_name(f'summon-{n}.mp3'))
