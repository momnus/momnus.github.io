---
title: "SC TRISNAP: 3-Band Transient Shaper - Snappy Snare Without Harsh Cymbals"
description: "Fourth plugin in the Silent Corner C++20 suite: phase-coherent 24 dB/oct Linkwitz-Riley 3-band crossover with a flat sum, independent Low/Mid/High Attack & Sustain, Solo, parallel Mix without crossover notches, Safe Clip with a dBTP ceiling, and Gain Match for fair A/B."
lang: "en"
key: "sc-trisnap"
date: "2026-12-09"
updated: "2026-12-22"
topic: "plugins"
tool: "trisnap"
---

Hi, I'm Pavel, a technical sound designer and audio tools developer at **Silent Corner**.

A **broadband transient shaper** on a drum bus always forces a **compromise**: boosting attack for snare crack makes cymbals harsh, while cutting sustain to tighten a boomy kick chokes the natural tail of hi-hats.

The fourth plugin in the suite (**SC TRISNAP v1.1.0**, following `SC LOWCLAMP`, `SC VOXSLOT`, and `SC AEROSTAGE`) splits the signal into three independent bands (`LOW`, `MID`, `HIGH`) with dedicated Attack/Sustain envelopes, per-band `Solo`, parallel `Mix`, and a protective `Safe clip`.

![SC TRISNAP Interface](../images/sc-trisnap-ui.png)

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/sc-trisnap-1.1.0-en.webp" src="/media/sc-trisnap-1.1.0-en.mp4"></video><figcaption>Before and after at matched loudness, with the plugin window on a live signal (88 s).</figcaption></figure>

---

## Inside the Engine: a Flat Band Sum

The heart of any multiband processor is its crossover. `SC TRISNAP` uses a **4th-order Linkwitz-Riley (24 dB/oct) 3-band crossover** with an **all-pass phase compensator on the Low band** matched to the Mid-High split. Automated tests confirm that with all bands at neutral, the summed output stays flat within **`0.01 dB`** (20 Hz-20 kHz, 44.1/48/96 kHz sample rates, three crossover pairs).

There is **no latency by default**. It only appears in the clipper's **`True peak`** mode (14 samples, reported to the host, so delay compensation (PDC) handles it), and that mode is on in every factory preset except `Init (Default)`. The current latency is always shown in the footer.

---

## The Window

The **header** holds the preset selector with arrows, undo/redo, `A/B` (two settings to compare by ear), **`Delta`** (hear only what the plugin changes), click-free `Bypass`, and the `...` menu.

Below it is a **live display** built from real engine data: input and output waveform for the last ~2 seconds, detected attack ticks, and the gain ribbon of the selected band (where the band is lifted and where it is pulled down).

Next is the **`LOW` / `MID` / `HIGH`** band selector: each tab shows the range and a short summary (`A 45% S -40%`), a click opens that band's knobs:
- **LOW (`< Low / Mid`, default `< 150 Hz`).** Kick punch and low-tom tail, independent of snare and cymbals.
- **MID (`150-3200 Hz`).** Snare crack, percussion body, and pluck/synth bite.
- **HIGH (`> 3200 Hz`).** Hi-hat snap, or taming harsh cymbals without reaching for an EQ.

Each band has **`Attack`** and **`Sustain`** (`-100..+100 %`, up to 12 dB of boost or cut on hits and tails at the extremes), a static `Gain` (`-12..+12 dB`), an on/off toggle, and `Solo` (several `Solo` = those bands together, at any `Mix`).

On the right is **Output**: parallel `Mix (0-100 %)`, `Output (-12..+12 dB)`, the `Safe clip` toggle, and the `Gain match` button.

The footer shows the status: crest factor in -> out, output peak in dBTP, how many dB `Safe clip` is taking, the latency, and the **Advanced** button. Inside:
- **Crossover:** `Low / Mid (60-400 Hz)` and `Mid / High (1.2-7 kHz)` split points, band toggles.
- **Detector:** `Sensitivity (12-80 dB, default 40)` - material this far below the band's recent peak counts as neither hit nor tail, so noise and room in the gaps do not pump.
- **Safe clip:** `Ceiling (-12..0 dB)` and `True peak (dBTP)`. Without `True peak` it is a soft sample-peak clip with no latency (rounding starts about 0.5 dB below the ceiling); with `True peak` it holds the ceiling in true peak (4x) with 14 samples of look-ahead and does not cut the waveform.

**`Gain match`** is for fair A/B only: output loudness follows the input (K-weighted, about 3 s), so louder does not pass for better when you compare with `Bypass`. **Turn it off** before rendering.

---

## What the 1.0.1 Test Bench Showed

Before the 1.0.1 release I ran the plugin through an **automated test bench in REAPER** (same input files and settings, measured before and after the fixes):

- **Mix below 100 %.** In 1.0.0, pink noise at `Mix 50 %` had a notch down to `-65 dB` around 3.4 kHz - the dry signal summed with the bands out of phase. Now the response is flat (`-0.05 dB`) at any `Mix`, including the presets with `Mix 80-90 %`.
- **Bass.** `Punchy Tight Drum Bus` on an 808 with a long tail (50 Hz): in 1.0.0 the detector modulated the gain at the note's own frequency, and the third harmonic rose to `-39 dBc`. Now the output harmonics sit at the level of the input file (`-120 dBc` and below).
- **Noise in the gaps.** Footsteps with room tone, `Sustain +60 %` on all bands: in 1.0.0 the noise between steps rose by `+12.6 dB`, now by `+0.4 dB`.
- **Ceiling.** Hot drum bus, `Punchy` preset: output true peak was `+0.41 dBTP`, now `-0.13 dBTP`.
- **Clicks.** Sudden jumps of `Mix`, `Gain`, crossover frequency, and toggling `Bypass` during playback: 3 clicks per scenario before, 0 now.

---

## DSP Unit Tests

The JUCE-free **C++20** library `TriSnapDSP` passes **27 automated unit tests** (`TriSnapTests`). A few examples:
- **silence** and `NaN / Inf` safety;
- **3-band LR4 crossover** flat sum (within `0.01 dB` over 20 Hz-20 kHz, 3 sample rates, 3 crossover pairs);
- **`Mix` from 0 to 100 %** without notches, `Solo` mutes the other bands at any `Mix`;
- **Mid Attack `+80%`** transient peak boost (`+3.2 dB`), Low Sustain `-80%` tail tightening (`-1.6 dB`);
- **no new harmonics** on an 808, the noise floor in the gaps rises by no more than 3 dB at `Sustain +100 %`;
- **`Safe clip`** in `True peak` mode holds the ceiling, latency is exactly 14 samples;
- **smooth parameter** and crossover changes, `reset()` returns the engine to a fresh state.

On top of that, the release gate checks the window (tooltips, presets, loading 1.0.0 projects) and runs **`pluginval`** (strictness 10) and **`clap-validator`**.

---

## Presets

The plugin header has a selector with **6 factory presets** (they also show up as the program list in your DAW). A preset sets every parameter at once, and you can keep tweaking the knobs afterward:

- **`Init (Default)`**
- **`Punchy Tight Drum Bus`**
- **`De-Room Boomy Drums`**
- **`Snare Crack & Kick Weight`**
- **`Tame Harsh Cymbals & Hats`**
- **`Game Impact SFX Punch`**

Every preset except `Init` turns on `Safe clip` in `True peak` mode (14 samples of latency). `Init` is **neutral**: the clipper is off and all band knobs are at zero (the signal only passes through the flat crossover).

**Your own settings** go through the **preset menu**: `Save as`, `Import`, `Export` (JSON files in `%APPDATA%\Silent Corner\TRISNAP\Presets`, easy to share). `Gain match` is not changed by presets.

---

## What's New in 1.1.0

- **2.4 times less CPU.** On the factory presets the output matches 1.0.1 bit for bit; on 600 random settings the engines differ by less than `-240 dBFS`.
- **`A/B` is saved with the project:** both slots are there after a reload. An `A/B` switch is a single undo step.
- **No silent preset overwrites:** `Save as` asks before replacing another preset of yours with the same name.
- **No Visual C++ Redistributable needed.** Version 1.0.1 required it.
- **The window no longer opens past the screen edge:** if the saved size does not fit, the largest one that fits is used.
- **Protection from a broken signal:** NaN and Inf from the host or a neighbouring plugin become zero and never reach the output.

**The sound has not changed**, and 1.0.1 projects open as they are. To update, close your DAW and replace the old plugin files with the new ones.

---

## What's New in 1.0.1

- **New window** (described above), version in the header.
- **Window size 75-200 %** in the `...` menu.
- **Tooltips** on every control: what it does and when to turn it.
- **Knobs:** double-click to type a value, `Alt`+click for the default, `Shift` for fine adjustment.
- **Your own presets:** `Save as` / `Import` / `Export`.

**1.0.0 projects** open with every saved value, new parameters take their defaults. They will sound **a little different**, though:
- **new detector:** at the same percentages `Attack` is about 1.4x stronger and `Sustain` about 1.6x softer;
- **new `Sensitivity` parameter** (40 dB): noise and room 40 dB or more below the band's peaks no longer pump;
- **`Mix` below 100 %** no longer notches the crossover frequencies;
- **`Safe clip`** stays as it was saved (sample peak, no latency).

---

## Installation and Download

**`SC-TRISNAP-v1.1.0-Win64.zip`** (8.1 MB) includes `VST3`, `CLAP`, `Standalone`, RU/EN guides (`INSTALL_EN.txt`, `TUTORIAL_EN.md`), and the `CHANGELOG.md`.

**Windows 10/11 x64 setup:** copy `SC TRISNAP.vst3` into `%LOCALAPPDATA%\Programs\Common\VST3\` (**no admin rights needed**; create the folder if it does not exist; the fallback with admin rights is `C:\Program Files\Common Files\VST3\`) and restart your DAW. Look for `SC TRISNAP` under vendor `Silent Corner`.

The release archive, source code, and the whole **Silent Corner** line (`SC LOWCLAMP`, `SC VOXSLOT`, `SC AEROSTAGE`, `SC TRISNAP`, `SC ENDRISE`, `SC LIVENESS`, `SC Tonal Analyzer`) are available on [Boosty](https://boosty.to/silentcorner?utm_source=article&utm_medium=cta&utm_campaign=sc-trisnap-en&utm_content=footer).
