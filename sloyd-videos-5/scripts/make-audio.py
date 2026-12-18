#!/usr/bin/env python3
"""
Backsound prosedural penuh (bebas hak cipta) untuk 5 video Sloyd.
Output: public/audio/{pantai,hutan,skate,antariksa,salju}.wav
Spesifikasi tiap file: tepat 45.000 detik, 48000 Hz, stereo, 16-bit,
fade in/out halus, peak <= -1 dBFS (dinormalisasi ke -1.5 dBFS).
Struktur tiap trek utuh 45 detik: pembuka - isi (progresi & intensitas
bervariasi) - klimaks - penutup. Bukan loop kasar.
Klimaks: pantai senja lembut 33-45, hutan harta karun 33-40 (+glow 40-45),
skate euforia puncak 36-45, antariksa launch 37-45, salju hangat 34-45.
Hanya numpy + scipy + stdlib wave. Deterministik (seed tetap).
"""
import math
import os
import wave

import numpy as np
from scipy import signal

SR = 48000
DUR = 45.0
N = int(SR * DUR)  # 2160000 sampel
PEAK_TARGET = 10 ** (-1.5 / 20.0)  # -1.5 dBFS
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "audio")


# ---------------------------------------------------------------- util dasar
def midi(m):
    return 440.0 * 2.0 ** ((m - 69) / 12.0)


def blank():
    return np.zeros((N, 2), dtype=np.float64)


def add(buf, sig, start, pan=0.0):
    """Tambahkan sinyal mono ke buffer stereo pada waktu start (detik), pan -1..1."""
    i0 = int(round(start * SR))
    if i0 >= N or len(sig) == 0:
        return
    i1 = min(N, i0 + len(sig))
    s = sig[: i1 - i0]
    # equal-power panning
    ang = (pan + 1.0) * math.pi / 4.0
    buf[i0:i1, 0] += s * math.cos(ang) * math.sqrt(2.0) / 1.0
    buf[i0:i1, 1] += s * math.sin(ang) * math.sqrt(2.0) / 1.0


def env_adsr(n, attack, decay_tau, sustain=0.0):
    t = np.arange(n) / SR
    e = np.exp(-t / max(decay_tau, 1e-4)) * (1.0 - sustain) + sustain
    a = min(n, int(attack * SR))
    if a > 0:
        e[:a] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    # release halus 30 ms di ujung agar tidak klik
    r = min(n, int(0.03 * SR))
    if r > 0:
        e[-r:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(r) / r)
    return e


def tone(freq, dur, harmonics, attack=0.005, decay_tau=1.0, sustain=0.0, vibrato=0.0):
    """harmonics: list (rasio_frekuensi, amplitudo)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    phase = 2 * np.pi * freq * t
    if vibrato:
        phase = phase + vibrato * np.sin(2 * np.pi * 5.0 * t) * (t > 0.15)
    sig = np.zeros(n)
    for ratio, amp in harmonics:
        sig += amp * np.sin(phase * ratio)
    return sig * env_adsr(n, attack, decay_tau, sustain)


def piano(m, dur=2.5, vel=1.0):
    return vel * tone(
        midi(m), dur,
        [(1, 1.0), (2, 0.45), (3, 0.18), (4, 0.07), (5, 0.03)],
        attack=0.004, decay_tau=0.9,
    )


def bell(m, dur=2.0, vel=1.0):
    return vel * tone(
        midi(m), dur,
        [(1, 1.0), (2.76, 0.5), (5.4, 0.22), (8.9, 0.08)],
        attack=0.002, decay_tau=0.7,
    )


def pluck(m, dur=0.6, vel=1.0):
    return vel * tone(
        midi(m), dur,
        [(1, 1.0), (2, 0.35), (3, 0.12)],
        attack=0.003, decay_tau=0.14,
    )


def pad_chord(buf, notes, start, dur, vel=0.16, attack=1.2):
    """Pad hangat: 2 osilator detune per nada + lowpass lembut."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    e = env_adsr(n, attack, dur * 2.0, sustain=0.85)
    # fade keluar di 25% terakhir
    r = int(n * 0.25)
    e[-r:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(r) / r)
    for i, m in enumerate(notes):
        f = midi(m)
        sig = (
            np.sin(2 * np.pi * f * 0.9985 * t)
            + np.sin(2 * np.pi * f * 1.0015 * t)
            + 0.35 * np.sin(2 * np.pi * f * 2.0 * t)
        ) / 2.35
        pan = -0.55 + 1.1 * (i / max(1, len(notes) - 1))
        add(buf, vel * sig * e, start, pan=pan)


def filtered_noise(rng, dur, kind, freq, order=4):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    sos = signal.butter(order, freq, btype=kind, fs=SR, output="sos")
    y = signal.sosfilt(sos, x)
    peak = np.max(np.abs(y)) or 1.0
    return y / peak


def reverb(buf, wet=0.22, decay=1.6, seed=7):
    """Reverb konvolusi sederhana: IR noise eksponensial ter-lowpass, stereo."""
    rng = np.random.default_rng(seed)
    ir_n = int(decay * SR)
    t = np.arange(ir_n) / SR
    out = buf.copy()
    for ch in range(2):
        ir = rng.standard_normal(ir_n) * np.exp(-t / (decay / 3.0))
        sos = signal.butter(2, 4500, btype="low", fs=SR, output="sos")
        ir = signal.sosfilt(sos, ir)
        ir /= np.sqrt(np.sum(ir**2)) + 1e-12
        conv = signal.fftconvolve(buf[:, ch], ir)[:N]
        out[:, ch] += wet * conv
    return out


def master(buf, fade_in=0.8, fade_out=1.6):
    x = buf.copy()
    fi = int(fade_in * SR)
    fo = int(fade_out * SR)
    x[:fi] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(fi) / fi))[:, None]
    x[-fo:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(fo) / fo))[:, None]
    peak = np.max(np.abs(x)) or 1.0
    x *= PEAK_TARGET / peak
    return x


def write_wav(name, buf):
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, name + ".wav")
    pcm = np.clip(np.round(buf * 32767.0), -32768, 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    peak_db = 20 * math.log10(np.max(np.abs(buf)) + 1e-12)
    rms_db = 20 * math.log10(np.sqrt(np.mean(buf**2)) + 1e-12)
    print(f"{name:10s} {path}  frames={len(buf)} dur={len(buf)/SR:.3f}s "
          f"peak={peak_db:.2f} dBFS rms={rms_db:.2f} dBFS")
    return path


# ---------------------------------------------------------------- 1. pantai
def pantai():
    """Senja tenang: pembuka renggang, isi berkembang, puncak lembut 33.75-45."""
    rng = np.random.default_rng(101)
    buf = blank()
    # 12 akor x 3.75 dtk = 45 dtk. Tiga frasa berbeda, bukan pengulangan persis.
    # (akor, root, intensitas) frasa1 pembuka, frasa2 isi (progresi bergeser),
    # frasa3 senja memuncak lembut lalu pulang ke Cmaj7.
    seq = [
        ([48, 55, 59, 64], 36, 0.75),   # Cmaj7      0.00
        ([45, 52, 55, 60], 33, 0.80),   # Am7        3.75
        ([41, 48, 53, 57], 29, 0.85),   # Fmaj7      7.50
        ([43, 50, 55, 59], 31, 0.90),   # G(add9)   11.25
        ([41, 48, 53, 57], 29, 0.95),   # Fmaj7     15.00 isi: mulai dari IV
        ([40, 47, 52, 55], 28, 1.00),   # Em7       18.75
        ([38, 45, 50, 53], 26, 1.00),   # Dm7       22.50
        ([48, 55, 59, 64], 36, 1.05),   # Cmaj7     26.25
        ([45, 52, 55, 60], 33, 1.10),   # Am7       30.00 transisi naik
        ([48, 55, 59, 64, 67], 36, 1.25),  # Cmaj7+9 33.75 puncak lembut
        ([41, 48, 53, 57, 64], 29, 1.30),  # Fmaj7+  37.50
        ([48, 55, 59, 64], 36, 1.15),   # Cmaj7     41.25 penutup pulang
    ]
    # melodi piano lirih hanya di isi & puncak (nada per akor, 0 = diam)
    melody = [0, 0, 0, 0, 69, 71, 72, 76, 74, 79, 77, 76]
    for i, (ch, root, inten) in enumerate(seq):
        t0 = i * 3.75
        pad_chord(buf, ch, t0, 4.1, vel=0.14 * inten, attack=1.4)
        add(buf, 0.20 * inten * tone(midi(root + 12), 3.9, [(1, 1), (2, 0.25)],
                                     attack=0.05, decay_tau=2.2, sustain=0.5), t0, pan=0)
        # arpeggio: pembuka renggang (3 nada), isi penuh, puncak oktaf naik
        if i < 4:
            arp = [ch[1] + 12, ch[3] + 12, ch[2] + 12]
            step, vel = 0.95, 0.13
        elif i < 9:
            arp = [ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 12]
            step, vel = 0.58, 0.16
        else:
            arp = [ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[-1] + 12,
                   ch[3] + 12, ch[2] + 12, ch[3] + 12]
            step, vel = 0.50, 0.17
        for j, m in enumerate(arp):
            add(buf, piano(m, 2.2, vel=vel * inten), t0 + 0.35 + j * step,
                pan=-0.35 + 0.12 * j)
        if melody[i]:
            add(buf, piano(melody[i], 3.0, vel=0.13 * inten), t0 + 0.9, pan=0.25)
            add(buf, bell(melody[i] + 12, 1.8, vel=0.035 * inten), t0 + 0.9, pan=-0.3)
    # Ombak: noise lowpass berayun pelan; swell membesar perlahan ke senja puncak
    t = np.arange(N) / SR
    grow = 0.8 + 0.45 * np.clip((t - 26.0) / 14.0, 0, 1)  # membesar 26-40 dtk
    for ch, phase in enumerate([0.0, 1.1]):
        noise = filtered_noise(rng, DUR, "low", 520)
        swell = 0.45 + 0.55 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 5.0 + phase)) ** 1.6
        buf[:, ch] += 0.16 * grow * noise * swell
        hiss = filtered_noise(rng, DUR, "band", [900, 3200])
        buf[:, ch] += 0.028 * grow * hiss * swell
    # kilau bell di ujung frasa; makin sering & terang menjelang akhir
    for tt, m, v in [(3.4, 76, .04), (11.0, 72, .04), (18.4, 77, .05),
                     (26.0, 79, .05), (33.4, 81, .06), (37.2, 84, .06),
                     (41.0, 79, .055), (43.6, 76, .05)]:
        add(buf, bell(m, 1.8, vel=v), tt, pan=0.3)
    return master(reverb(buf, wet=0.20, decay=1.8, seed=11), fade_in=1.0, fade_out=2.0)


# ---------------------------------------------------------------- 2. hutan
def hutan():
    """Misteri hutan 0-33 (makin tegang), harta karun bercahaya 33-40, glow 40-45."""
    rng = np.random.default_rng(202)
    buf = blank()
    # 11 akor minor x 3.0 dtk = 33 dtk; progresi berputar dengan variasi voicing
    seq = [
        ([50, 53, 57, 60], 0.80),   # Dm      0
        ([46, 50, 53, 57], 0.85),   # Bbmaj7  3
        ([50, 53, 57, 62], 0.90),   # Dm      6
        ([45, 49, 52, 55], 0.95),   # A7      9
        ([43, 46, 50, 53], 1.00),   # Gm     12 isi lebih dalam
        ([50, 53, 57, 60], 1.00),   # Dm     15
        ([46, 50, 53, 57], 1.05),   # Bbmaj7 18
        ([45, 49, 52, 57], 1.10),   # A7     21
        ([50, 53, 57, 62], 1.15),   # Dm     24 tegang naik
        ([46, 50, 53, 60], 1.20),   # Bb(add)27
        ([45, 49, 52, 55], 1.30),   # A7     30 dominan -> klimaks
    ]
    for i, (ch, inten) in enumerate(seq):
        t0 = i * 3.0
        pad_chord(buf, ch, t0, 3.4, vel=0.13 * inten, attack=1.1)
        add(buf, 0.22 * inten * tone(midi(ch[0] - 12), 3.1, [(1, 1), (2, 0.18)],
                                     attack=0.08, decay_tau=2.4, sustain=0.55), t0, pan=0)
    # lonceng misterius: jarang di awal, makin rapat & naik menjelang klimaks
    bells = [(0.7, 74, -0.4), (2.4, 69, 0.35), (4.6, 72, -0.25), (7.0, 67, 0.4),
             (9.5, 74, -0.35), (12.0, 70, 0.3), (14.2, 69, -0.2), (16.4, 73, 0.35),
             (18.6, 74, -0.3), (20.6, 70, 0.3), (22.4, 72, -0.25), (24.2, 74, 0.3),
             (25.8, 76, -0.3), (27.3, 77, 0.3), (28.7, 79, -0.25), (30.0, 76, 0.3),
             (31.1, 78, -0.2), (32.1, 81, 0.25)]
    for tt, m, pan in bells:
        vel = 0.09 + 0.05 * (tt / 33.0)
        add(buf, bell(m, 2.4, vel=vel), tt, pan=pan)
    # langkah pelan di tanah hutan mulai isi (denyut rendah sangat lembut)
    for tt in np.arange(12.0, 32.5, 1.5):
        add(buf, 0.10 * tone(midi(38), 0.35, [(1, 1)], attack=0.01, decay_tau=0.12),
            float(tt), pan=-0.15 if int(tt * 2) % 2 else 0.15)
    # desir daun sepanjang trek, membesar sedikit saat tegang
    t = np.arange(N) / SR
    grow = 0.8 + 0.5 * np.clip((t - 22.0) / 11.0, 0, 1)
    grow = np.where(t > 33.0, 1.1, grow)
    for ch in range(2):
        rustle = filtered_noise(rng, DUR, "band", [1800, 5200])
        swell = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 3.7 + ch * 2.0)) ** 2
        buf[:, ch] += 0.016 * grow * rustle * swell
    # KLIMAKS harta karun 33-40: D mayor terbuka, tiga gelombang arpeggio naik
    pad_chord(buf, [50, 54, 57, 62, 66], 33.0, 4.2, vel=0.16, attack=0.7)
    pad_chord(buf, [47, 54, 59, 62], 36.5, 3.8, vel=0.15, attack=0.7)   # Bm hangat
    pad_chord(buf, [43, 50, 55, 59, 62], 39.0, 3.4, vel=0.15, attack=0.7)  # G mayor
    for t0, root in [(33.0, 38), (36.5, 35), (39.0, 31)]:
        add(buf, 0.21 * tone(midi(root), 3.6, [(1, 1), (2, 0.3)],
                             attack=0.04, decay_tau=2.6, sustain=0.6), t0, pan=0)
    for wave_i, t0 in enumerate([33.15, 35.6, 38.0]):
        base = [62, 66, 69, 74, 78, 81, 86]
        for j, m in enumerate(base):
            add(buf, bell(m, 2.2, vel=0.13), t0 + j * 0.30, pan=-0.5 + 0.17 * j)
            add(buf, piano(m - 12, 2.0, vel=0.10), t0 + j * 0.30, pan=0.4 - 0.13 * j)
    shimmer = filtered_noise(rng, 7.0, "high", 6500)
    env = env_adsr(len(shimmer), 1.0, 3.2, sustain=0.3)
    add(buf, 0.035 * shimmer * env, 33.2, pan=-0.3)
    add(buf, 0.035 * filtered_noise(rng, 7.0, "high", 6500) * env, 33.2, pan=0.3)
    # penutup glow 40-45: D mayor lembut menetap, bell terakhir
    pad_chord(buf, [50, 54, 57, 62], 41.5, 3.6, vel=0.13, attack=1.0)
    add(buf, 0.17 * tone(midi(38), 3.4, [(1, 1), (2, 0.25)],
                         attack=0.05, decay_tau=2.6, sustain=0.55), 41.5, pan=0)
    for tt, m in [(41.7, 74), (42.6, 78), (43.5, 81)]:
        add(buf, bell(m, 2.0, vel=0.09), tt, pan=0.2)
    return master(reverb(buf, wet=0.26, decay=2.2, seed=22), fade_in=0.9, fade_out=1.9)


# ---------------------------------------------------------------- 3. skate
def kick(dur=0.28, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = 130 * np.exp(-t / 0.045) + 44
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return vel * np.sin(phase) * np.exp(-t / 0.11)


def hat(rng, dur=0.06, vel=1.0, open_=False):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    sos = signal.butter(4, 7500, btype="high", fs=SR, output="sos")
    y = signal.sosfilt(sos, x)
    y /= np.max(np.abs(y)) + 1e-12
    return vel * y * np.exp(-np.arange(n) / SR / (0.09 if open_ else 0.025))


def clap(rng, dur=0.25, vel=1.0):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    sos = signal.butter(4, [1100, 3200], btype="band", fs=SR, output="sos")
    y = signal.sosfilt(sos, x)
    y /= np.max(np.abs(y)) + 1e-12
    t = np.arange(n) / SR
    burst = np.exp(-t / 0.09) + 0.7 * np.exp(-np.abs(t - 0.018) / 0.008)
    return vel * y * burst


def skate():
    """Euforia: intro beat, verse, breakdown, build, puncak penuh 36-45."""
    rng = np.random.default_rng(303)
    buf = blank()
    bpm = 124.0
    beat = 60.0 / bpm            # 0.4839 dtk
    bar = beat * 4               # 1.935 dtk; ~23.25 bar dalam 45 dtk
    chords = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]]  # C G Am F
    roots = [36, 43, 45, 41]
    # dua pola melodi 2-bar: A (verse) dan B (build/puncak, lebih tinggi)
    melody_a = [72, 0, 76, 79, 0, 76, 74, 72, 74, 0, 72, 74, 76, 0, 0, 0,
                72, 0, 76, 79, 81, 79, 76, 74, 72, 74, 76, 74, 72, 0, 0, 0]
    melody_b = [79, 0, 81, 84, 0, 81, 79, 76, 79, 0, 76, 79, 81, 0, 79, 0,
                84, 0, 81, 79, 76, 79, 81, 84, 86, 84, 81, 79, 76, 0, 0, 0]
    n_bars = int(DUR / bar) + 1
    for b in range(n_bars):
        t0 = b * bar
        if t0 >= DUR:
            break
        # fase: intro 0-1, verse 2-9, breakdown 10-12, build 13-18, puncak 19+
        if b < 2:
            phase, inten = "intro", 0.85
        elif b < 10:
            phase, inten = "verse", 1.0
        elif b < 13:
            phase, inten = "break", 0.62
        elif b < 19:
            phase, inten = "build", 1.05
        else:
            phase, inten = "peak", 1.18
        ch = chords[b % 4]
        root = roots[b % 4]
        pad_chord(buf, [m - 12 for m in ch], t0, bar + 0.15,
                  vel=0.055 * inten, attack=0.06)
        for beat_i in range(4):
            tb = t0 + beat_i * beat
            if tb >= DUR:
                break
            if phase == "break":
                if beat_i in (0, 2):  # half-time: napas di tengah
                    add(buf, kick(vel=0.7), tb, pan=0)
                add(buf, hat(rng, 0.05, vel=0.06), tb + beat / 2, pan=0.25)
                continue
            add(buf, kick(vel=0.85 * inten), tb, pan=0)
            if phase != "intro" and beat_i in (1, 3):
                add(buf, clap(rng, vel=0.34 * inten), tb, pan=0.05)
                if phase == "peak":  # lapis clap lebar di puncak
                    add(buf, clap(rng, vel=0.22), tb + 0.012, pan=-0.45)
                    add(buf, clap(rng, vel=0.22), tb + 0.012, pan=0.5)
            add(buf, hat(rng, 0.16, vel=0.16 * inten, open_=True), tb + beat / 2, pan=-0.25)
            add(buf, hat(rng, 0.05, vel=0.07 * inten), tb + beat * 0.25, pan=0.25)
            add(buf, hat(rng, 0.05, vel=0.07 * inten), tb + beat * 0.75, pan=0.25)
            if phase in ("build", "peak"):  # 16th ekstra mendorong build/puncak
                add(buf, hat(rng, 0.04, vel=0.05 * inten), tb + beat * 0.125, pan=-0.4)
                add(buf, hat(rng, 0.04, vel=0.05 * inten), tb + beat * 0.625, pan=0.4)
        # bass pluck eighth-note (breakdown: hanya root panjang)
        if phase == "break":
            add(buf, 0.26 * tone(midi(root + 12), bar * 0.95, [(1, 1), (2, 0.3)],
                                 attack=0.01, decay_tau=0.9, sustain=0.4), t0, pan=0)
        else:
            for e in range(8):
                te = t0 + e * beat / 2
                if te >= DUR:
                    break
                m = root + 12 + (12 if e % 2 == 1 else 0)
                add(buf, 0.30 * inten * tone(midi(m), 0.34, [(1, 1), (2, 0.4), (3, 0.15)],
                                             attack=0.004, decay_tau=0.16), te, pan=0)
        # stab akor sinkopasi (puncak: tambah stab ekstra)
        stabs = (1.5, 3.5) if phase != "peak" else (0.5, 1.5, 2.5, 3.5)
        if phase != "break":
            for off in stabs:
                ts = t0 + off * beat
                if ts >= DUR:
                    break
                for m in ch:
                    add(buf, pluck(m, 0.4, vel=0.075 * inten), ts,
                        pan=-0.2 + 0.2 * (m - ch[0]) / 7)
    # melodi per fase: verse=A, breakdown=A renggang oktaf bawah, build/peak=B
    eighth = beat / 2
    for i in range(int(DUR / eighth)):
        tt = i * eighth
        b = int(tt / bar)
        if b < 2:
            continue  # intro beat saja
        if b < 10:
            m = melody_a[(i - 16) % len(melody_a)]
            vel, oct_up = 0.20, 12
        elif b < 13:
            m = melody_a[(i - 16) % len(melody_a)] if i % 2 == 0 else 0
            vel, oct_up = 0.15, 0
        elif b < 19:
            m = melody_b[(i - 16) % len(melody_b)]
            vel, oct_up = 0.21, 12
        else:
            m = melody_b[(i - 16) % len(melody_b)]
            vel, oct_up = 0.24, 12
        if m:
            add(buf, pluck(m, 0.55, vel=vel), tt, pan=0.12)
            if oct_up:
                add(buf, bell(m + oct_up, 0.7, vel=0.04 if b >= 19 else 0.035),
                    tt, pan=-0.3)
    # riser noise menuju puncak 33.5-36.8 (bar 19 mulai ~36.77)
    riser = filtered_noise(rng, 3.3, "band", [600, 6000])
    rn = len(riser)
    renv = (np.arange(rn) / rn) ** 2
    renv[-int(0.25 * SR):] *= np.linspace(1, 0, int(0.25 * SR))
    add(buf, 0.10 * riser * renv, 33.5, pan=-0.35)
    add(buf, 0.10 * filtered_noise(rng, 3.3, "band", [600, 6000]) * renv, 33.5, pan=0.35)
    return master(reverb(buf, wet=0.10, decay=0.9, seed=33), fade_in=0.25, fade_out=1.4)


# ---------------------------------------------------------------- 4. antariksa
def antariksa():
    """Luas & hening 0-30, build 30-37.5, launch megah 37.5-45."""
    rng = np.random.default_rng(404)
    buf = blank()
    # 12 akor x 3.75 dtk; tiga frasa, voicing makin lebar, launch di akor ke-11
    seq = [
        ([48, 55, 59, 62, 64], 0.80),   # Cmaj9    0.00
        ([45, 52, 59, 60, 64], 0.85),   # Am(add9) 3.75
        ([41, 48, 55, 57, 60], 0.90),   # Fmaj9    7.50
        ([43, 50, 57, 59, 62], 0.95),   # G(add9) 11.25
        ([45, 52, 59, 60, 64], 1.00),   # Am(add9)15.00 isi
        ([41, 48, 55, 57, 64], 1.00),   # Fmaj9   18.75
        ([48, 55, 59, 62, 67], 1.05),   # Cmaj9   22.50
        ([43, 50, 57, 59, 62], 1.10),   # G(add9) 26.25
        ([45, 52, 55, 60, 64], 1.15),   # Am7     30.00 build
        ([43, 50, 55, 59, 62], 1.25),   # G       33.75 build naik
        ([48, 55, 59, 62, 64, 67], 1.45),  # Cmaj9 lebar 37.50 LAUNCH
        ([48, 55, 59, 64, 67], 1.30),   # Cmaj9   41.25 melayang pulang
    ]
    for i, (ch, inten) in enumerate(seq):
        t0 = i * 3.75
        pad_chord(buf, ch, t0, 4.4, vel=0.115 * inten, attack=1.8 if i < 10 else 1.0)
        add(buf, 0.16 * inten * tone(midi(ch[0] - 12), 4.2, [(1, 1)],
                                     attack=0.6, decay_tau=3.0, sustain=0.6), t0, pan=0)
    # arpeggio bintang: kerapatan naik bertahap, meledak halus saat launch
    star_notes = [84, 86, 88, 91, 93, 96, 98, 100]
    for lo, hi, count, vmax in [(0.6, 15.0, 30, 0.075), (15.0, 30.0, 42, 0.085),
                                (30.0, 37.5, 34, 0.095), (37.5, 44.4, 46, 0.11)]:
        for tt in np.sort(rng.uniform(lo, hi, count)):
            m = int(rng.choice(star_notes))
            vel = float(rng.uniform(0.03, vmax))
            pan = float(rng.uniform(-0.8, 0.8))
            add(buf, vel * tone(midi(m), 1.6, [(1, 1), (2, 0.22)],
                                attack=0.003, decay_tau=0.45), float(tt), pan=pan)
    # motif piano angkasa: jarang, lalu menjawab lebih rapat di build
    motif = [(1.2, 72, -0.3), (3.1, 79, 0.3), (5.4, 76, -0.2), (8.0, 81, 0.35),
             (10.6, 79, -0.3), (13.4, 76, 0.25), (16.2, 79, -0.3), (19.0, 84, 0.3),
             (21.8, 81, -0.25), (24.6, 79, 0.3), (27.2, 76, -0.3), (29.6, 81, 0.3),
             (31.6, 84, -0.25), (33.4, 86, 0.3), (35.2, 88, -0.2), (36.6, 91, 0.25)]
    for tt, m, pan in motif:
        add(buf, piano(m, 3.0, vel=0.11), tt, pan=pan)
    # denyut bass lembut saat build 30-37.5 (jantung hitung mundur)
    for tt in np.arange(30.0, 37.4, 0.9375):
        add(buf, 0.13 * tone(midi(36), 0.5, [(1, 1), (2, 0.2)],
                             attack=0.01, decay_tau=0.22), float(tt), pan=0)
    # desis ruang sangat pelan sepanjang trek
    t = np.arange(N) / SR
    for ch in range(2):
        air = filtered_noise(rng, DUR, "low", 900)
        buf[:, ch] += 0.020 * air * (0.6 + 0.4 * np.sin(2 * np.pi * t / 9.0 + ch))
    # sweep naik jauh di tengah (roket melintas) + sweep besar menuju launch
    for t0, dur_s, vel in [(12.0, 5.0, 0.04), (33.0, 4.5, 0.065)]:
        sweep_n = int(dur_s * SR)
        ts = np.arange(sweep_n) / SR
        freq = 180 * 2 ** (ts / dur_s * 2.2)
        sweep = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.sin(np.pi * ts / dur_s) ** 2
        add(buf, vel * sweep, t0, pan=-0.4)
        add(buf, vel * sweep, t0 + 0.06, pan=0.4)
    # LAUNCH 37.5-45: gemuruh rendah membengkak lalu surut + arpeggio naik megah
    rumble = filtered_noise(rng, 7.5, "low", 240)
    rn = len(rumble)
    renv = np.sin(np.pi * np.clip(np.arange(rn) / rn, 0, 1) ** 0.8) ** 1.5
    add(buf, 0.30 * rumble * renv, 37.5, pan=-0.25)
    add(buf, 0.30 * filtered_noise(rng, 7.5, "low", 240) * renv, 37.5, pan=0.25)
    for j, m in enumerate([60, 64, 67, 72, 76, 79, 84, 88, 91, 96]):
        add(buf, piano(m, 3.2, vel=0.13), 37.65 + j * 0.34, pan=-0.5 + 0.11 * j)
        add(buf, bell(m + 12, 2.4, vel=0.06), 37.65 + j * 0.34, pan=0.5 - 0.11 * j)
    shimmer = filtered_noise(rng, 6.5, "high", 7000)
    env = env_adsr(len(shimmer), 1.2, 3.0, sustain=0.3)
    add(buf, 0.032 * shimmer * env, 38.0, pan=-0.3)
    add(buf, 0.032 * filtered_noise(rng, 6.5, "high", 7000) * env, 38.0, pan=0.3)
    return master(reverb(buf, wet=0.34, decay=2.8, seed=44), fade_in=1.2, fade_out=2.2)


# ---------------------------------------------------------------- 5. salju
def salju():
    """Hangat: piano+lonceng, melodi A lalu B, puncak hangat penuh 33.75-45."""
    rng = np.random.default_rng(505)
    buf = blank()
    # 12 akor x 3.75 dtk; frasa isi memakai progresi bergeser (IV-iii-ii-I)
    seq = [
        ([48, 55, 60, 64], 36, 0.85),   # C      0.00
        ([47, 55, 59, 62], 43, 0.90),   # G/B    3.75
        ([45, 52, 57, 60], 33, 0.95),   # Am     7.50
        ([41, 48, 53, 57], 41, 1.00),   # F     11.25
        ([41, 48, 53, 57], 41, 1.00),   # F     15.00 isi
        ([40, 47, 52, 55], 40, 1.05),   # Em    18.75
        ([38, 45, 50, 53], 38, 1.05),   # Dm    22.50
        ([43, 50, 55, 59], 43, 1.10),   # G     26.25
        ([45, 52, 57, 60], 33, 1.15),   # Am    30.00 transisi
        ([41, 48, 53, 57, 64], 41, 1.30),  # F+ 33.75 puncak hangat
        ([43, 50, 55, 59, 62], 43, 1.35),  # G+ 37.50
        ([48, 55, 60, 64], 36, 1.25),   # C     41.25 pulang ke rumah
    ]
    for i, (ch, root, inten) in enumerate(seq):
        t0 = i * 3.75
        pad_chord(buf, ch, t0, 4.1, vel=0.085 * inten, attack=1.0)
        add(buf, piano(root + 12, 3.4, vel=0.20 * inten), t0, pan=-0.15)
        add(buf, piano(root + 19, 2.6, vel=0.10 * inten), t0 + 1.25, pan=0.15)
        for j, m in enumerate([ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12]):
            add(buf, piano(m, 2.0, vel=0.085 * inten), t0 + 0.62 + j * 0.62,
                pan=-0.3 + 0.2 * j)
        if i >= 9:  # puncak: bass piano oktaf bawah menambah kehangatan
            add(buf, piano(root, 3.6, vel=0.16), t0, pan=0)
    # melodi lonceng orisinal: A (0-15), B variasi (15-30), A oktaf+harmoni (33.75-45)
    melody_a = [(0.62, 76), (1.24, 79), (1.86, 76), (2.48, 72),
                (3.72, 74), (4.34, 79), (4.96, 74), (5.58, 71),
                (6.82, 72), (7.44, 76), (8.06, 81), (8.68, 79),
                (9.92, 77), (10.54, 76), (11.16, 74), (11.78, 72),
                (12.90, 76), (13.52, 79), (14.14, 84)]
    melody_b = [(15.62, 81), (16.24, 79), (16.86, 76), (17.48, 74),
                (18.72, 76), (19.34, 81), (19.96, 79), (20.58, 76),
                (21.82, 74), (22.44, 72), (23.06, 74), (23.68, 76),
                (24.92, 79), (25.54, 76), (26.16, 74), (26.78, 71),
                (27.90, 72), (28.52, 76), (29.14, 79)]
    # jembatan 30-33.75: nada naik pelan menuju puncak
    bridge = [(30.62, 72), (31.24, 74), (31.86, 76), (32.48, 79), (33.10, 81)]
    for tt, m in melody_a + melody_b + bridge:
        add(buf, bell(m, 1.7, vel=0.105), tt, pan=0.18)
        add(buf, piano(m, 1.8, vel=0.055), tt, pan=-0.18)
    # puncak hangat: melodi A diulang oktaf lebih tinggi + harmoni sepertiga
    for tt, m in melody_a:
        t2 = tt + 33.75
        if t2 >= 44.6:
            break
        add(buf, bell(m + 12, 1.9, vel=0.11), t2, pan=0.18)
        add(buf, piano(m + 12, 2.0, vel=0.06), t2, pan=-0.18)
        add(buf, bell(m + 5, 1.6, vel=0.05), t2, pan=-0.4)  # harmoni lembut
    # lonceng kereta salju (sleigh) sangat halus mulai isi, rapat di puncak
    for tt in np.arange(15.0, 33.5, 1.24):
        add(buf, bell(96, 0.35, vel=0.022), float(tt), pan=0.45)
        add(buf, bell(98, 0.35, vel=0.018), float(tt) + 0.16, pan=-0.45)
    for tt in np.arange(34.0, 44.4, 0.62):
        add(buf, bell(96, 0.35, vel=0.028), float(tt), pan=0.45)
        add(buf, bell(98, 0.35, vel=0.022), float(tt) + 0.16, pan=-0.45)
    # angin musim dingin sangat pelan, mereda di puncak hangat
    t = np.arange(N) / SR
    calm = np.where(t > 33.75, 0.55, 1.0)
    for ch in range(2):
        wind = filtered_noise(rng, DUR, "band", [300, 1100])
        buf[:, ch] += 0.022 * calm * wind * (0.5 + 0.5 * np.sin(2 * np.pi * t / 6.5 + ch * 1.7))
    return master(reverb(buf, wet=0.22, decay=2.0, seed=55), fade_in=0.9, fade_out=2.0)


TRACKS = {"pantai": pantai, "hutan": hutan, "skate": skate,
          "antariksa": antariksa, "salju": salju}

if __name__ == "__main__":
    for name, fn in TRACKS.items():
        write_wav(name, fn())
    print("Selesai: 5 file, masing-masing tepat 45.000 dtk / 48000 Hz / stereo / 16-bit.")
