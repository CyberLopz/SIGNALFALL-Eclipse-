"""Render two original neural voice lines. Run from repo root with model directory as argument.
Uses Kokoro v1.0 with kokoro-onnx 0.6.1, ONNX Runtime, NumPy, SciPy and FFmpeg.
Only rendered audio goes to the site. No voice models run on the player's device.
"""
from pathlib import Path
import shutil
import subprocess
import sys

import numpy as np
import onnxruntime as rt
from kokoro_onnx import Kokoro
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt

models = Path(sys.argv[1])
opts = rt.SessionOptions()
opts.intra_op_num_threads = 3
opts.inter_op_num_threads = 1
session = rt.InferenceSession(str(models/'kokoro-v1.0.onnx'), opts, providers=['CPUExecutionProvider'])
model = Kokoro.from_session(session, str(models/'voices-v1.0.bin'))


def griever(x, sr):
    """Low, strained roar without a delayed or doubled voice."""
    def band(signal, hz, kind='lowpass'):
        return sosfilt(butter(2, hz, kind, fs=sr, output='sos'), signal)

    x = band(x / np.max(np.abs(x)), 60, 'highpass')
    # Let the vowels drive the roughness and preserve unvoiced consonants.
    rng = np.random.default_rng(153)
    times = np.arange(len(x)) / sr
    power = uniform_filter1d(band(x, 520)**2, round(sr * .016))
    strength = np.clip(np.sqrt(np.abs(power)) * 11, 0, 1)
    knots = np.arange(0, times[-1]+.02, .02)
    phase = np.cumsum(np.interp(times, knots, rng.uniform(42, 100, len(knots)))) / sr
    pressure = np.sin(2*np.pi*phase) + .26*np.sin(4*np.pi*phase)
    body = (1 + .54 * pressure * strength) * x
    air = band(band(rng.normal(size=x.size), 4600), 850, 'highpass')
    y = .58*body + .35*np.tanh(body*4) + .2*band(x, 1700, 'highpass') + .0216*air*strength
    # Lower pitch and formants together, then lean into the final word.
    y = resample_poly(y, 100, 73)
    accent = np.interp(np.arange(len(y))/sr, [0, .78, 1.08, 2.5], [.83, .87, 1.17, 1.22])
    return .75 * accent * y / np.max(np.abs(y))


# One performance per line. The rhotic "your" and American speaker are deliberate.
lines = [
    (135, 'sable-v4', 'ˈaɪ ɹiɹˈaɪt jʊɹ fˈeɪt.', .945, {'am_michael': 1.0}),
    (153, 'griever-v4', 'lˈɛt ɪt ˈɔl! fˈɔːːl!!', .99, {'am_santa': .41, 'am_onyx': .59}),
]
for n, name, phonemes, speed, blend in lines:
    speaker = sum(model.get_voice_style(k)*weight for k, weight in blend.items())
    x, sr = model.create(phonemes, voice=speaker, speed=speed, is_phonemes=True)
    if n == 153:
        x = griever(x, sr)
        mix = 'volume=1.14'
    else:
        mix = 'highpass=f=55,acompressor=threshold=0.09:ratio=2.5:attack=5:release=85:makeup=2.55'
    assert np.isfinite(x).all() and 1.3 < len(x)/sr < 2.3
    target = Path('dist/audio')/(name+'.mp3')
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-',
        '-af', mix+',alimiter=limit=0.86:level=false:latency=1',
        '-ar', '48000', '-c:a', 'libmp3lame', '-b:a', '160k', str(target)
    ], input=x.astype('<f4').tobytes(), check=True)
    # Previous clients may still request the numbered path.
    shutil.copyfile(target, target.with_name(f'summon-{n}.mp3'))
