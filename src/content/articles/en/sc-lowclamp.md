---
title: "SC LOWCLAMP: A Whole Low-End Chain in One Plugin"
description: "How I combined 5 practical DSP tools into one C++20 VST3/CLAP strip: 24 dB/oct HPF, M/S Mono Low, parallel bass harmonics, kick-triggered ducker, and a clipper with a true-peak ceiling."
lang: "en"
key: "sc-lowclamp"
date: "2026-12-09"
updated: "2026-12-22"
topic: "plugins"
tool: "lowclamp"
---

Hi, I'm Pavel, a **technical sound designer** and audio tools developer working across game audio and music production.

Open almost any modern mix session with heavy bass and drums, and you will see the same chain of **four or five plugins** stacked on the bass or rhythm bus:
- **a steep high-pass filter** to remove inaudible subsonic rumble below `36 Hz` that eats limiter headroom;
- **a Mid/Side utility** to center wide stereo low end so it does not vanish in mono;
- **a parallel harmonic exciter** so the bass actually translates to laptop and phone speakers;
- **a sidechain ducker triggered by the kick**, because a regular sidechain compressor's gain reduction changes with every kick's level;
- **a clipper** to shave `1-2 dB` off the transient peaks before the master limiter.

I originally wrote these five modules as separate Reaper JSFX scripts. They worked great in daily sessions, so I ported and unified the entire chain into a single C++20 plugin (JUCE 8 + CLAP) that runs in any DAW: **SC LOWCLAMP**. The current version is **1.1.0**.

![SC LOWCLAMP UI](../images/low-end-punch-strip-ui.png)

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/sc-lowclamp-1.1.0-en.webp" src="/media/sc-lowclamp-1.1.0-en.mp4"></video><figcaption>Before and after at matched loudness, with the plugin window on a live signal (88 s).</figcaption></figure>

---

## Inside the 5-Stage Chain (and Where Latency Comes In)

Audio flows through five modules in order. The window groups them into four sections, each with its own switch: **Clean** (Low cut + Mono), **Weight**, **Duck** and **Clip**. The main knobs sit on the front panel; the fine controls live in the **Advanced** panel (button at the bottom of the window).

1. **Low cut (Infralow, 24 dB/oct Butterworth HPF).** Cuts subsonic rumble with one knob (cutoff `20-60 Hz`).
2. **Mono (Mono Low, M/S 24 dB/oct Side HPF).** Encodes to Mid/Side and high-passes **only the Side channel** (cutoff `40-400 Hz`). The center (Mid) channel is left untouched. `Hear mono part` in Advanced lets you listen to exactly what Mono removes.
3. **Weight (Bass Harmonics).** Isolates the bass fundamental (`Fund low .. Fund high`, `30-150 Hz` by default), saturates a level-normalized copy, band-passes only the harmonic range (`150-450 Hz` by default), and blends it back with the dry track. Dry phase and level stay untouched. `Amount` and `Drive` are on the front panel, the rest is in Advanced; `Solo added` lets you audition the added harmonics alone.
4. **Duck (triggered ducker).** Fires from a kick on sidechain inputs 3/4 (`Kick SC`), from the kick's MIDI note (`MIDI`), or on the host tempo grid (`Grid`). One kick fires one duck: the detector listens to the kick band `40-120 Hz`, so snare and hats do not trigger it. By default only the lows below `150 Hz` are ducked (`Low only`), so the bass midrange does not dip; `Full band` ducks the whole signal. The attack is at least 1 ms on an S-curve, so no clicks. Three release curves (`Exp dB`, `S-Curve`, `Linear`) and a `Test duck` button are in Advanced.
5. **Clip.** A `Ceiling` with two modes. `True peak` (default) keeps inter-sample peaks under the ceiling too. `Sample peak` is a plain hard clip: everything below the ceiling passes bit-for-bit. The status line at the bottom shows how far peaks went over the ceiling and the output true peak.

`Output` and **`Gain Match`** (keeps the output loudness equal to the input for a fair comparison) sit before the clip. The header has **`Delta`** (hear only what the plugin changes) and `A/B` for comparing two settings.

About latency. Filters, envelopes and harmonics use no FFT buffers and no lookahead, so **with Clip off or in Sample peak mode the latency is 0 samples**. `True peak` mode needs to look `40 samples` ahead at 48 kHz (about 0.8 ms); the plugin reports it to the host and plugin delay compensation (PDC) lines the tracks up. The current latency is shown in the bottom line of the window.

---

## Before vs. After: Spectrum & Phase Metrics

To show what the strip actually fixes, I ran a single 4-second live drum + bass loop **five times in a row**, progressing from worst to best: starting with a muddy, wide, out-of-phase sub with 20 Hz rumble and kick clash, then enabling each module step by step.

The averaged FFT spectrum below shows two immediate changes: **subsonic energy below `36 Hz`** is removed, while the `150-520 Hz` **upper-bass harmonic band** comes up so the bassline stays audible on small speakers (in this run the Weight band is widened to 520 Hz).

![FFT Spectrum Before vs Final](../images/low-end-punch-strip-spectrum.png)

Here is how **stereo phase correlation (`L/R`)** and `Side / Mid` balance change across the steps (measured on version 1.0.1):

- **Before:** `L/R` correlation `+0.04`, `Side/Mid -0.4 dB` - severe phase cancellation in mono.
- **+ Low cut & Mono:** correlation jumps to **`+0.85`**, `Side/Mid` drops to **`-10.9 dB`** - tight centered low end.
- **+ Weight & Duck:** correlation stays at **`+0.83`** (`Side/Mid -10.3 dB`): the harmonics add a little stereo, and the duck clears room for the kick. In 1.0.0 this read `+0.89`, but back then the duck pulled down the whole bass, midrange included; now it ducks only the lows below 150 Hz by default.

---

## Pure C++20 DSP & Automated Verification

The DSP core (`LowEndPunchDSP`) has zero JUCE dependencies and is verified by **30 automated tests** (`LowEndPunchTests`), for example:
- **silence** and `NaN / Inf` immunity;
- **`InfralowCut` slope** (`15 Hz: -38.2 dB`, `200 Hz: 0.00 dB`);
- **`MonoLow` accuracy** (60 Hz mono passes with `0.000000` error, 50 Hz pure side attenuated by `48.2 dB`);
- **harmonics** from an 80 Hz sine; a C1 (32.7 Hz) 808 note now gets harmonics close to a 55 Hz note (`1.7 dB` apart, `7.5 dB` in 1.0.0);
- **duck:** one trigger per kick at 44.1 / 48 / 96 kHz, zero clicks with Attack 0 at -36 dB depth, `Low only` leaves 1 kHz alone;
- **`Grid`:** fires on the first beat, a loop start off the beat does not fire a false duck;
- **`True peak` ceiling:** `-1.05 dBTP` with a -1 dB ceiling on a sweep and on a kick; `Sample peak`: bit-exact below the ceiling and a correct `+6.02 dB` depth readout on 2x overload;
- **every preset** gives the same result whatever preset was loaded before it;
- **section switches**, frequency changes and Bypass without clicks.

On top of that, every release goes through a window check (tooltips, presets, 1.0.0 projects), **`pluginval` at strictness 10** and **`clap-validator`**.

---

## Presets

The plugin header has a selector with **6 factory presets** (they also show up as the program list in your DAW). A preset sets every parameter, so the result does not depend on the preset loaded before it. You can keep tweaking the knobs afterward:

- **`Init (Default)`**
- **`Tight 808 & Sub Control`** (duck from the kick on the sidechain)
- **`Phone-Ready Bass Harmonics`**
- **`EDM Grid Pump (1/4, No Sidechain)`** (duck on the quarter-note grid, no sidechain needed)
- **`Drum Bus Glue & Clip`**
- **`Mastering Clean Sub (<32 Hz)`**

Once your trigger source is set up (mode, note, channel, sidechain band), turn on **`Trigger lock`** in Advanced and presets will leave it alone.

Your own settings go through the **preset menu**: `Save as`, `Import` and `Export` (JSON files you can hand to a colleague).

---

## What's New in 1.1.0

- **Almost 30 % less CPU.** On the factory presets the output matches 1.0.1 bit for bit; on 600 random settings the engines differ by less than `-230 dBFS`.
- **Overload warning.** If `Clip` is off and the output goes over `0 dBTP`, the bottom of the window shows the peak and suggests turning on `Clip` or lowering `Output`.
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
- **1.0.0 projects open** with every saved value. **The sound can change**, though: an enabled Clip now holds a true-peak ceiling with 40 samples of latency (the old clip is `Sample peak` mode), an enabled Duck ducks only the lows below 150 Hz (the old behavior is `Full band`) and fires once per kick, and the harmonics are built from a 30-150 Hz band instead of 40-120 Hz. The full list is in `CHANGELOG.md` inside the archive.

---

## Download & Installation

The Windows x64 release package **`SC-LOWCLAMP-v1.1.0-Win64.zip`** (8.9 MB) includes `VST3`, `CLAP`, `Standalone (.exe)`, English and Russian setup guides and mix recipes (`INSTALL_EN.txt`, `TUTORIAL_EN.md`), the changelog and file checksums.

To install on Windows 10/11 x64, copy `SC LOWCLAMP.vst3` into **`%LOCALAPPDATA%\Programs\Common\VST3\`** (no admin rights needed; create the folder if it does not exist; the fallback with admin rights is `C:\Program Files\Common Files\VST3\`) and rescan plugins in your DAW.

The release archive, source code, and the whole **Silent Corner** line (`SC LOWCLAMP`, `SC VOXSLOT`, `SC AEROSTAGE`, `SC TRISNAP`, `SC ENDRISE`, `SC LIVENESS`, `SC Tonal Analyzer`) are available on [Boosty](https://boosty.to/silentcorner?utm_source=article&utm_medium=cta&utm_campaign=low-end-punch-strip-en&utm_content=footer).
