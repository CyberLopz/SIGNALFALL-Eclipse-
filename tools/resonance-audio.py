"""Synthesize two short stereo lock-in cues with a shared sub impact."""
from pathlib import Path
import subprocess
import numpy as np

out = Path(__file__).resolve().parents[1] / 'dist' / 'audio'
rate = 44100
t = np.arange(int(2.25 * rate)) / rate
tau = np.pi * 2
for solar in (False, True):
    name = 'solar' if solar else 'lunar'
    rng = np.random.default_rng(194 + solar)
    x = np.maximum(0, t - .36)
    rise = np.minimum(t/.36, 1)**1.8 * np.exp(-x*23)
    wind = rng.normal(size=t.shape)
    wind = np.convolve(wind, np.hanning(23)/6, mode='same')
    # Rising charge meets a mechanical double latch at the visual peak.
    charge = .2 * np.sin(tau*(92*t + 850*t**3)) + .33 * wind
    low = np.sin(tau*(47*x + 3.5*(1-np.exp(-x*41)))) * .84 * np.exp(-x*5)
    click = sum(.44*wind*np.exp(-np.abs(t-start)*115) for start in [.32,.365])
    body = low + click + rise * charge + .21*np.sin(tau*x*94)*np.exp(-x*4)
    notes = [146.83,220,293.66,440,659.26,880] if solar else [110,164.81,220,261.63,329.63,493.88]
    channels = []
    for side in [-1,1]:
        ch = body.copy()
        for j,note in enumerate(notes):
            v = np.maximum(0, x-j*.038)
            phase = tau*note*v*(1+side*.0019)
            ch += (.19-j*.019)*np.sin(phase + .8*np.sin(2.03*phase)*np.exp(-7*v))*np.exp(-v*(1.7+.22*j))
        ch = np.tanh(ch*1.35)*np.clip((t[-1]-t)*3,0,1)
        channels.append(ch)
    samples=np.array(channels).T
    samples*=.89/np.max(abs(samples))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ac','2','-ar',str(rate),'-i','pipe:0','-b:a','128k',str(out/('resonance-'+name+'.mp3'))],input=samples.astype('<f4').tobytes(),check=True)
