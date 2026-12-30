---
title: "SC VOXSLOT: Tame Resonances and Unmask Vocals in One Plugin"
description: "How I combined four mid-range cleanup tasks into one C++20 VST3/CLAP plugin: group strip, automatic resonance suppressor, dynamic vocal dip, and 16-band spectral carver."
lang: "en"
key: "sc-voxslot"
date: "2026-12-09"
updated: "2026-12-22"
topic: "plugins"
tool: "voxslot"
---

Hi, I'm Pavel, a **technical sound designer** and **audio tools developer** working in game audio and music production.

The second plugin in my suite tackles the most common mid-range headache on instrument buses (guitars, synths, pads, dense backing stems): a muddy bus with a **harsh ringing resonance** somewhere in the mids, while **the lead vocal or dialogue gets buried** the moment the chorus hits.

Normally that takes **four separate plugins** in a row:
- **a band-limiting strip** with gentle bus ducking;
- **narrow static notches** to hunt down room modes and ringing resonances;
- **a dynamic EQ** that dips the presence region (`2-5 kHz`) only when the vocal enters;
- **a multiband sidechain processor** that cuts only the frequencies where the voice is active.

I combined all four into one zero-latency C++20 plugin (JUCE 8 + CLAP) - **SC VOXSLOT** (current version **1.1.0**) - sharing the same dark visual system as the first plugin in the suite (`SC LOWCLAMP`).

![SC VOXSLOT Interface](../images/mix-unmask-dering-ui.png)

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/sc-voxslot-1.1.0-en.webp" src="/media/sc-voxslot-1.1.0-en.mp4"></video><figcaption>Before and after at matched loudness, with the plugin window on a live signal (109 s).</figcaption></figure>

---

## Signal Flow Under the Hood (and Why Latency Is 0)

Audio flows through four modules in order. The window groups them as **Unmask** (Carver and Dip, one shared switch), **De-ring** and **Output**; the rest is in the **Advanced** panel (button at the bottom of the window). The display shows the reduction strip (what is being cut right now and where), the music spectrum in and out, and the vocal spectrum from the sidechain.

1. **Group Strip** (in Advanced). Cleans up the low end (`HPF 20-2000 Hz`, 24 dB/oct) and top end (`LPF 1-20 kHz`, 12 dB/oct) and adds a gentle broadband `Duck` (`-12..0 dB`) from sidechain `3/4`. `Duck band` sets which vocal band opens the duck (`1.2 kHz` by default). The HPF is kept an octave below the LPF, so the band never collapses into silence. The group filters run all the time, not only under the voice, so the group is off in `Init`.
2. **Smart De-Ring.** Automatic standing-ring suppression, no sidechain needed (off in `Init`, turned on with the group switch). A background FFT analysis (4096 points at 44.1/48 kHz) looks for peaks that hold their frequency (`Persist`) and stand out above the surrounding spectrum (`Prominence`). A confirmed ring gets a narrow notch: up to 6 of them between `150 Hz and 6 kHz`, width `Focus` (`Q 2-40`), depth up to `Depth` and never deeper than the ring stands above the material. Chord notes, bass and vocal lines are left alone: harmonics of notes, vibrato and clean tones over silence do not count as rings. `Freeze` holds the rings found so far - the map is saved with the project and applies from the first sample of every render. Advanced adds `Fast start` (short one-shots) and `L/R detect` (a ring in one channel only).
3. **Dynamic Dip.** A sidechain-driven bell (`Freq 500-8000 Hz`, `Q 0.3-4.0`, depth down to `-15 dB`) keyed from `3/4`. The detector listens to the vocal at the same `Freq`; the `Sense` threshold is set in dBFS. While the vocal is silent the filter is flat; when it comes in, the band dips smoothly.
4. **Spectral Carver (16 bands).** Splits `Low .. High` (`800 Hz - 5 kHz` by default) into 16 logarithmic bands. When a vocal or voice-over hits the sidechain, it attenuates only the music bands where the voice is present (up to `-12 dB` per band at Amount 100 %). The threshold follows the vocal's long-term level, so loud and quiet takes carve alike. `Attack`, `Release`, `Max cut` (limit of the total carve) and `Mid only` (sides untouched) are in Advanced.

The **Listen** selector above the display: `Mix` (the working sound), `Vocal SC` (hear the sidechain) and `Removed` (exactly what duck, dip and carver take away). Any mode other than Mix is flagged with a badge, so you do not bounce with it by accident. Output has `Trim` (works with the group off too) and `Gain match` for a fair A/B. The header has `Delta`, `A/B` and `Bypass`.

Because spectral detection runs in parallel while the audio path uses only recursive biquads and time-domain envelopes, **plugin delay compensation (PDC) is 0 samples**. The FFT work is spread across samples, so the CPU load is even, with no spike once per analysis frame.

---

## Measurements: A Clearer Vocal, Music Stays Put

To check this by ear and by measurement, I built **two A/B pairs** on my own music bed (guitar and drums): commander voice lines (ElevenLabs voice, elevenlabs.io) and a male sung vocal (generated with YuE2 by M-A-P / HKUST, weights under CC BY-NC 4.0, run via audio.cpp). A is without the plugin, B is the music through VOXSLOT with the voice on the sidechain, loudness of A and B matched. The metric is **voice-over-music** in the `1-4 kHz` intelligibility band during the phrases.

The first settings were **heavy**: `Dip -4..-5 dB` and `Carver Amount 35-50 %` over `200-5000 Hz`. Intelligibility went up, but **the music under the voice dropped by `2.2-2.4 dB`** across the whole band - on speakers that sounds like a hole and a worse mix. The carver was taking the body of the music at `200-800 Hz`, while intelligibility lives higher up.

**The gentle settings:** `Group Strip Off`, `Smart De-Ring Off`, `Dip 2200 Hz, Q 0.9, -3 dB`, `Carver Amount 25 %` over `800-5000 Hz`, `Release 110 ms`. This is the **`Init (Default)` preset** - a new instance of the plugin starts with it. Result:
- **Voice lines:** voice over music in `1-4 kHz` goes from `+5.6` to **`+12.8 dB`**.
- **Sung vocal:** from `+1.3` to **`+4.9 dB`**.
- **Music under the voice:** only `-0.1..-0.2 dB` across the band (the cut sits in `1-4 kHz`, the body below 800 Hz is untouched).
- **Pauses between phrases:** the music does not change (`0.0 dB`).
- **Clicks:** none found (on the sung pair the detector fired once on a hit in the music itself, and it fires in A too).

**Takeaway for music under a voice:** start with `Init (Default)` and **keep the carver's `Low` at `800 Hz` or above**. Turn Group Strip and Smart De-Ring on when the task needs them; Group Strip only if the music may sound different in the pauses: its filters run all the time.

---

## DSP Unit Tests

All DSP math lives in a **JUCE-free** C++20 static library (`MixUnmaskDSP`) verified by **37 automated tests** (`MixUnmaskTests`), for example:
- **silence** and **`NaN / Inf`** safety;
- **`GroupStrip`:** HPF attenuation (`60 Hz: -55.92 dB`) and sidechain duck accuracy (`-6.00 dB`); an HPF above the LPF does not silence the band;
- **`SmartDeRing`:** a `1 kHz` ring in noise (`-12.75 dB`, `1` notch); a ring between FFT bins lands on its own frequency (`199 Hz`);
- **notes are left alone:** in a chord the worst note moves `0.0 dB`, a 1 kHz note and a vibrato note are untouched, while a ring inside the chord is cut by `14.9 dB`;
- **`Freeze`:** a render from the middle equals the full render;
- **`DynamicDip`:** sidechain dip depth (`-8.00 dB`), detector listening at `Dip Freq`;
- **`SpectralCarver`:** targeted `1 kHz` carve (`-15.33 dB`); a vocal at `-10` and `-25 dBFS` carves the same; the display matches the real response (`0.07 dB` error);
- **zero latency:** an impulse comes out at sample 0.

On top of that, every release goes through a window check (tooltips, presets, 1.0.0 projects), **`pluginval` at strictness 10** and **`clap-validator`**.

---

## Presets

The plugin header has a selector with **6 factory presets** (they also show up as the program list in your DAW). **A preset sets every parameter**, so the result does not depend on the preset loaded before it. Presets never change the Listen mode. You can keep tweaking the knobs afterward:

- **`Init (Default)`**
- **`Lead Vocal Pocket (Dense Mix)`**
- **`Game Dialogue Unmask`**
- **`Harsh Guitar De-Ring Only`**
- **`Podcast Music Bed Duck`**
- **`Gentle Acoustic Transparency`**

`Init (Default)` is the gentle settings above. `Game Dialogue Unmask` and `Lead Vocal Pocket` **cut noticeably harder** (Carver 65 and 55 %, low edge at 200-250 Hz, Group Strip on). If the music sinks under the voice, **lower Amount and raise the carver's `Low`**.

**Your own settings** go through **the preset menu**: `Save as`, `Import` and `Export` (JSON files).

---

## What's New in 1.1.0

- **`Listen` returns to `Mix` when you close the window.** Before, it was easy to save a project that played the sidechain instead of the working sound.
- **`A/B` is saved with the project:** both slots are there after a reload. An `A/B` switch is a single undo step.
- **No silent preset overwrites:** `Save as` asks before replacing another preset of yours with the same name.
- **No Visual C++ Redistributable needed.** Version 1.0.1 required it.
- **The window no longer opens past the screen edge:** if the saved size does not fit, the largest one that fits is used.
- **Protection from a broken signal:** NaN and Inf from the host or a neighbouring plugin become zero and never reach the output.

**The sound has not changed**, and 1.0.1 projects open as they are. To update, close your DAW and replace the old plugin files with the new ones.

---

## What's New in 1.0.1

- **The window scales** from 75 to 200 % (`...` menu in the header).
- **Every knob and button** has a tooltip.
- **Double-click a knob** to type a value, Alt+click for the default, hold Shift for fine adjustment.
- **The plugin version** is shown in the header.
- **1.0.0 projects open** with every saved value. **What can sound different:** De-Ring no longer cuts notes and puts the notch exactly on the ring frequency; the Dip detector listens at `Dip Freq` (always 3.2 kHz in 1.0.0); the carver threshold follows the vocal level, so a quiet vocal carves deeper than in 1.0.0; `Trim` sits on the output and works with the group off; a project saved while listening to the sidechain or the difference opens in `Mix`. The full list is in `CHANGELOG.md` inside the archive.

---

## Installation and Download

**`SC-VOXSLOT-v1.1.0-Win64.zip`** (8.9 MB) includes **all three formats** (`VST3`, `CLAP`, `Standalone`), RU/EN guides (`INSTALL_EN.txt`, `TUTORIAL_EN.md`), the changelog and file checksums.

**Windows 10/11 x64 setup:** copy `SC VOXSLOT.vst3` into `%LOCALAPPDATA%\Programs\Common\VST3\` (no admin rights needed; create the folder if it does not exist; the fallback with admin rights is `C:\Program Files\Common Files\VST3\`), restart your DAW, and **route your vocal or dialogue track to sidechain input `3/4`** (Aux Input): in REAPER drag the Route button from the voice track onto the plugin window, in other DAWs route the voice to the plugin's sidechain input with the DAW's own routing. If the sidechain does not arrive, the status line at the bottom of the window says so.

The release archive, source code, and the whole **Silent Corner** line (`SC LOWCLAMP`, `SC VOXSLOT`, `SC AEROSTAGE`, `SC TRISNAP`, `SC ENDRISE`, `SC LIVENESS`, `SC Tonal Analyzer`) are available on [Boosty](https://boosty.to/silentcorner?utm_source=article&utm_medium=cta&utm_campaign=mix-unmask-dering-en&utm_content=footer).
