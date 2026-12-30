---
title: "SC ENDRISE: An Endless Shepard-Risset Riser Plugin"
description: "Fifth plugin in the Silent Corner C++20 suite: 10 octave-spaced voices with 0.03 dB loudness spread per cycle, harmonics, seamless dual-SVF Noise Wash, bar-locked tempo sync, transport or MIDI trigger, Add mode on top of a bus, and 7 presets."
lang: "en"
key: "sc-endrise"
date: "2026-12-09"
updated: "2026-12-22"
topic: "plugins"
tool: "endrise"
---

Hi, I'm Pavel, a technical sound designer and audio tools developer at **Silent Corner**.

The fifth plugin in the suite (**SC ENDRISE v1.1.0**, following `SC LOWCLAMP`, `SC VOXSLOT`, `SC AEROSTAGE`, and `SC TRISNAP`) is built for trailers, cutscenes, transitions, and game audio tension states. Instead of fixed-length riser samples, it runs a real-time procedural **Shepard-Risset** illusion that glides endlessly up or down for as many bars as your scene needs.

![SC ENDRISE Interface](../images/sc-endrise-ui.png)

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/sc-endrise-1.1.0-en.webp" src="/media/sc-endrise-1.1.0-en.mp4"></video><figcaption>Before and after at matched loudness, with the plugin window on a live signal (78 s).</figcaption></figure>

---

## The Math Under the Hood (Seamless Wrap, 0 PDC)

Ten octave-spaced voices (`20 Hz .. 20 kHz`) glide continuously through a Gaussian spectral bell. As a low voice fades smoothly in from silence, the highest voice dissolves cleanly near the top. When a voice reaches the edge, its phase is handed to its neighbour and the pan depends on the octave, so the cycle wrap has neither a click nor a stereo jump. Sum normalization keeps the loudness nearly flat: automated tests measure **`0.03 dB`** of spread over a full cycle. **There is no latency.**

The window is laid out like this (plus **7 factory presets** right in the header):
1. **Voice display.** The engine's real voices: pitch over time, brightness = the measured window and gate gain. On the right is the loudness window bell.
2. **Motion.** The big knob is the cycle length in project bars (`Tempo`, `0.5-32` bars per octave) or the speed (`Free`, `0.02-2` octaves per second), with `Up` / `Down` and `Tempo` / `Free` buttons. Below them a status line: playing, waiting for `Play`, or waiting for a MIDI note.
3. **WINDOW.** Gaussian window centre `Center (200-4000 Hz)` and its `Width (1-4 oct)`: narrow = fewer voices and more tonal, wide = denser and smoother.
4. **COLOR.** `Harmonics (0-100 %)` - from a pure sine to a dense synth tone (2nd and 3rd harmonics; they fade smoothly below 18 kHz, so the sound is the same at 44.1, 48, and 96 kHz), a continuous filtered `Noise` (two SVF bands offset by half a cycle with a smooth crossfade), and `Stereo (0-100 %)` - even octaves left, odd octaves right.
5. **OUTPUT.** Gate fade `Smooth (10-500 ms)`, `Mix`, and riser `Level (-24..+6 dB)`.

The footer shows the real output loudness (`LUFS-S`, 3 s) and true peak (4x), and **Advanced** holds what defines the plugin's role in the project:
- **Trigger:** `Always on`, `Host Play` (default: plays only while the project plays, silent on stop), or `MIDI note` (while a note is held). Without a host transport (Standalone) `Host Play` plays nonstop - the status line says so.
- **Mix mode:** `Add` (default) - the input passes untouched and the riser goes on top at the `Mix` level; `Crossfade` - the input is lowered by `Mix`, as in 1.0.0.
- **Generator:** on/off. When off, the riser fades out and the input passes unchanged.
- **MIDI note:** `Retrigger` (a note after silence restarts the cycle, so every hit starts from the same pitch) and `Velocity = level` (note velocity sets the level).

In `Tempo` the cycle is **locked to the project bars and time signature** (6/8, 3/4...): starting from any bar sounds exactly like passing through it in a full playback, and the riser starts at full level, like an audio clip played from the middle.

---

## What the 1.0.1 Test Bench Showed

Before the 1.0.1 release I ran the plugin through an **automated test bench in REAPER** (same settings and input files, measured before and after the fixes):

- **Cycle wrap.** In 1.0.0 one voice jumped from the left channel to the right at every wrap (`24.9 dB` of balance) and clicked. Now there is no jump, and the wrap is no sharper than the middle of the cycle.
- **Transport stopped.** In 1.0.0 the tone kept playing on stop and the input on the bus disappeared. Now by default the riser is silent on stop and the input passes bit for bit (residual `-240 dBFS`).
- **Rendering from the middle.** In 1.0.0 a render from any bar differed from the same stretch of the full render (residual `-16.5 dBFS`), now it matches exactly.
- **A bus under a silent riser.** In 1.0.0 at `Mix 50 %` the bus dropped by `6 dB` even while the riser was silent (MIDI gate closed). In `Add` mode the bus is untouched (`0.0 dB`, a full null).
- **MIDI.** If a `NoteOff` arrived while the plugin was in `Bypass`, the gate in 1.0.0 stuck open. Now notes are released on `Bypass`, and a double `NoteOn` no longer hangs the gate.

---

## DSP Unit Tests

The JUCE-free C++20 library `EndRiseDSP` passes **50 automated tests** (`EndRiseTests`). A few examples:
- **silence with a closed `MIDI note` gate** and `NaN / Inf` safety;
- **loudness stability over a cycle** (`0.03 dB`), click-free wrap up and down, no pan jump of a voice;
- **the `Tempo` phase** depends only on the bar position, 6/8 is respected;
- **a render from any bar** and a loop repeat match the full render;
- **on stop and in `Add`** the input passes unchanged, `Crossfade` follows the 1.0.0 law;
- **`Retrigger`** gives the same start without a click, `Velocity = level` gives the right level;
- **mono output:** every voice centred, harmonics identical across sample rates;
- **all 7 presets** set all 17 parameters, the selection order does not matter;
- **the LUFS-S and true peak meters** are checked against reference sines.

On top of that, the **release gate** checks the window (tooltips, presets, loading 1.0.0 projects) and runs `pluginval` (strictness 10) and `clap-validator`.

---

## Presets

- **`Init (Default)`** - the default values, shown by a new instance (`Free`, `Host Play`, `Add`)
- **`Cinematic Riser (4 Bars)`** - the same, but a 4-bar cycle locked to the project
- **`Endless Abyss Drop (Down)`** - an endless fall
- **`Sci-Fi Tension Synth + Noise`**
- **`Subtle Thriller Drone (Low)`**
- **`Fast EDM Buildup (1 Bar)`**
- **`MIDI Triggered Stinger`** - triggered by a MIDI note with `Retrigger`

Your own settings go through the **preset menu**: `Save as`, `Import`, `Export` (JSON files in `%APPDATA%\Silent Corner\ENDRISE\Presets`, easy to share).

---

## What's New in 1.1.0

- **About 6 times less CPU.** All 10 voices now come from a single phase. Checked the output against 1.0.1 on every factory preset: the difference stays below `-150 dBFS`, the rounding level of 32-bit audio.
- **No overload at the start.** In `Tempo`, the first block after `Play` or a timeline jump could take the whole 64-sample buffer and click. Now it takes less than a fifth of that time.
- **A bypassed plugin costs almost nothing:** the generator does not run in `Bypass`, and the input passes bit for bit.
- **No stuck MIDI notes** when the DAW switches the plugin off with its own button instead of the `Bypass` parameter.
- **`A/B` is saved with the project:** both slots are there after a reload. An `A/B` switch is a single undo step.
- **No silent preset overwrites:** `Save as` asks before replacing another preset of yours with the same name.
- **No Visual C++ Redistributable needed.** Version 1.0.1 required it.
- **The window no longer opens past the screen edge:** if the saved size does not fit, the largest one that fits is used.
- **Protection from a broken signal:** NaN and Inf from the host or a neighbouring plugin become zero and never reach the output.

**The sound has not changed**, and 1.0.1 projects open as they are. To update, close your DAW and replace the old plugin files with the new ones.

---

## What's New in 1.0.1

- **New window** with the engine's real voices (described above), version in the header.
- **Window size 75-200 %** in the `...` menu.
- **Tooltips on every control:** what it does and when to turn it.
- **Knobs:** double-click to type a value, `Alt`+click for the default, `Shift` for fine adjustment.
- **Your own presets:** `Save as` / `Import` / `Export`.
- **`INSTALL` has a "where to insert it" section** for REAPER, Cubase, Studio One, Bitwig, FL Studio, and Ableton Live (a generator needs a track that processes audio even on silence).

1.0.0 projects open with their saved `Trigger` and `Mix` in `Crossfade` mode, so they **sound as before**. The differences:
- **a switched-off generator** passes the input (in 1.0.0 the output was silent at `Mix 100 %`);
- **in `Tempo` during playback** the cycles follow the timeline and start at full level (before: a `Smooth` fade-in);
- **the `Noise`** is a different white noise implementation with the same spectrum;
- **the wrap has no click or stereo jump**, and a mono output plays every voice (before: the left channel only);
- **at 44.1 kHz** the highest harmonics are slightly quieter than in 1.0.0;
- **automation** of `Center`, `Width`, `Harmonics`, `Noise`, `Stereo`, `Mix`, `Level` is click-free.

---

## Installation and the Full Silent Corner Line

**`SC-ENDRISE-v1.1.0-Win64.zip`** (8.0 MB) includes `VST3`, `CLAP`, `Standalone`, RU/EN guides (`INSTALL_EN.txt`, `TUTORIAL_EN.md`), and the `CHANGELOG.md`. Copy `SC ENDRISE.vst3` into **`%LOCALAPPDATA%\Programs\Common\VST3\`** (no admin rights needed; create the folder if it does not exist) and restart your DAW (vendor: `Silent Corner`). The generator goes on an empty audio track and sounds while the project plays (`Trigger = Host Play`); in Ableton Live the track needs `Monitor = In`, in FL Studio turn the plugin's `Smart Disable` off. Per-DAW details - in `INSTALL_EN.txt` and `START_HERE.txt`.

The release archive, source code, and the whole **Silent Corner** line (`SC LOWCLAMP`, `SC VOXSLOT`, `SC AEROSTAGE`, `SC TRISNAP`, `SC ENDRISE`, `SC LIVENESS`, `SC Tonal Analyzer`) are available on [Boosty](https://boosty.to/silentcorner?utm_source=article&utm_medium=cta&utm_campaign=sc-endrise-en&utm_content=footer).
