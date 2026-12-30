---
title: "SC AEROSTAGE: Put Dry Close-Mic Stems on a Concert Stage"
description: "Third plugin in the Silent Corner C++20 suite: 320 Hz de-mud and a silky 10 kHz air shelf, 4-tap early reflections, constant-power Pan, dynamic stereo width with a switchable Mono Safe, and glue that never adds level."
lang: "en"
key: "sc-aerostage"
date: "2026-12-09"
updated: "2026-12-22"
topic: "plugins"
tool: "aerostage"
---

Hi, I'm Pavel, a technical sound designer and audio tools developer at **Silent Corner**.

The third plugin in the suite (**SC AEROSTAGE v1.1.0**, following `SC LOWCLAMP` and `SC VOXSLOT`) solves a classic problem on orchestral buses, strings, brass, and dry close-mic recordings. Close mics often sound narrow, boxy around `300 Hz`, and stuck right in front of the listener instead of sitting naturally inside a concert space.

Placing a dry stem onto a believable stage usually requires **four separate plugins**:
- **an EQ** to dip low-mid boxiness (`~320 Hz`) and add a silky air shelf (`10 kHz`);
- **a room processor with early reflections** to push the source back without drowning it in a long reverb tail;
- **a stereo widener in M/S** with a Side high-pass filter so widening never breaks mono compatibility;
- **a gentle output glue stage** to round off sharp peaks.

All four stages are combined into **one zero-latency C++20 plugin** (`VST3`, `CLAP`, `Standalone`) with a top view of the stage that shows where the source actually landed - measured from the output.

![SC AEROSTAGE Interface](../images/sc-aerostage-ui.png)

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/sc-aerostage-1.1.0-en.webp" src="/media/sc-aerostage-1.1.0-en.mp4"></video><figcaption>Before and after at matched loudness, with the plugin window on a live signal (107 s).</figcaption></figure>

---

## Inside the Chain (and Why PDC Is 0)

The front panel has **four groups**, each with its own toggle:

1. **TONE (De-Mud & Air).** The `Mud` bell (`-6..+3 dB`, frequency `160-550 Hz` in Advanced) removes close-mic boxiness, and the `Air` high shelf (`-3..+6 dB`, corner `6-15 kHz`) adds air without harshness.
2. **SPACE (Stage Room).** A 4-tap cross-coupled early reflection network: room size `Room (0.5x-2.0x)`, `Pre-Delay (0-30 ms)`, and high-frequency absorption `HF Damp (2-14 kHz)` in Advanced. Reflection timing is identical at 44.1-192 kHz. `Depth` pushes the source back: more reflections, and the direct sound up to 2.5 dB quieter and a bit darker.
3. **STAGE (Dynamic Width).** Base `Width (0-200 %)` - the big knob on the right - and `Dyn Spread` (in Advanced): parts louder than their own average over the last 3 seconds open wider, up to `+55 %` width at 100 %. So a quiet stem and a hot one open the same way.
4. **MONO SAFE.** A 24 dB/oct Side high-pass (`40-300 Hz`) keeps the lows centred. It works together with STAGE and can now be switched off: if the double basses are on the right in the recording, they stay on the right.

Separately there is **`Pan`**: a constant-power placement of the direct sound. The centre of the source moves, while its width and the room reflections stay in both channels - at the extremes the far channel does not vanish, and the near wall answers first. `Pan` also works with STAGE off.

Advanced also holds **GLUE** and **OUTPUT**. `Glue` no longer adds level: below the threshold the gain is exactly 1, above it peaks are softly rounded under `0 dBFS`. `Softness` sets the threshold (`25 %` = `-3 dBFS`, `100 %` = `-12 dBFS`). `Trim (-12..+12 dB)` always applies, also with `Glue` off.

All filters and delay lines run in the time domain without FFT buffers, so **there is no latency and no delay compensation (PDC) is needed**. The reflection tail is reported to the host honestly: 1 second (the real decay to -90 dB at maximum `Room` and `Pre-Delay` is 0.83 s).

---

## The Window: Where the Source Really Is

The **header** holds the preset selector with arrows, undo/redo, `A/B`, **`Delta`** (hear only what the plugin adds or removes), click-free `Bypass`, and the `...` menu.

On the left is a **top view of the stage**: the dashed ring is the set position (`Pan`, `Depth`), the dot and sector are the position, width, and depth measured from the output signal. You see what really happened: a mono source, for example, widens only through the SPACE reflections, and `Width` will not open its sector.

On the right: `Width`, **correlation** (with the minimum over 5 seconds), loudness loss when folded to mono, and `Listen in mono` (not saved with the project). The footer shows the **status**: correlation, a warning when it goes below zero, mono or stereo input, and how much Side is left under the Mono Safe frequency.

---

## What the 1.0.1 Test Bench Showed

Before the 1.0.1 release I ran the plugin through an **automated test bench in REAPER** (same input files and settings, measured before and after the fixes):

- **Glue.** In 1.0.0, `Glue` at `Softness 25 %` raised loudness by `+3.9 LU`. Now the `Glue ON/OFF` difference is `0.0 LU`.
- **Pan.** In 1.0.0 `Pan` did nothing with STAGE off, and on a mono track `Pan +100` went silent. Now `Pan` also works without STAGE, the L+R power sum matches the centre position (within 0.5 dB), and the far channel does not vanish.
- **Mono Safe.** An orchestra bus with lows only on the right, `Orchestra Bus Air & Glue` preset: in 1.0.0 everything under 140 Hz was forced to the centre (channels nearly equal). Now the preset has Mono Safe off, and the lows stay on the right (the left channel under 140 Hz is 13 dB below the right).
- **Mono track into stereo.** In 1.0.0 the right channel was read from a buffer the host does not fill: correlation `-0.88`. Now `+0.92`, balance close to centre.
- **Turning SPACE back on after a pause.** In 1.0.0 an old tail from the delay lines played (`-57 dBFS`), now silence.
- **Clicks.** `Room` and `Pre-Delay` automation on a chord: 6 clicks in 1.0.0, 0 now. Toggling `Bypass` during playback: 1 click before, 0 now.

**One honest caveat:** on wide uncorrelated material (pink noise, a stereo room) `Mono Safe` removes the Side under its frequency, and the overall level drops by about 1.5 dB at any `Pan`. This is not a bug, it is the **price of mono lows**: if you want the lows as recorded, switch Mono Safe off.

---

## DSP Unit Tests

The JUCE-free C++20 library `AeroStageDSP` passes **40 automated unit tests** (`AeroStageTests`). A few examples:
- **silence** and `NaN / Inf` safety;
- **`De-Mud & Air` response** (`320 Hz: -4.01 dB`, `14 kHz: +3.56 dB`);
- **`Dynamic Width` + `Mono Safe`** (pure `50 Hz` side cut by `-35.3 dB`, `1.5 kHz` side boosted by `+5.1 dB`);
- **`Glue` at `-20 dBFS`** keeps the level at any `Softness`, hot stereo stays under `0 dBFS`;
- **`Pan` is constant-power**, the far channel stays, reflections in both channels;
- **`Dyn Spread`** opens the same at `-20` and `-6 dBFS`;
- **reflection timing** identical at 44.1-192 kHz, the real tail no longer than the declared 1 second;
- **the position measured in the window** matches the set `Pan`, the width follows `Width`;
- **on silence the plugin sleeps** and uses almost no CPU.

On top of that, the **release gate** checks the window (tooltips, presets, loading 1.0.0 projects) and runs `pluginval` (strictness 10) and `clap-validator`.

---

## Presets

The plugin header has a selector with **6 factory presets** (they also show up as the program list in your DAW). A preset sets every parameter at once, and you can keep tweaking the knobs afterward:

- **`Init (Default)`**
- **`Close-Mic Brass to Hall`**
- **`Orchestra Bus Air & Glue`** (Mono Safe off: on a mixed bus the basses and cellos keep their seats)
- **`Wide Lush Strings (Mono-Safe)`**
- **`Intimate Chamber Woodwinds`**
- **`Deep Ambient Pad Pushback`**

Your own settings go through the **preset menu**: `Save as`, `Import`, `Export` (JSON files in `%APPDATA%\Silent Corner\AEROSTAGE\Presets`, easy to share).

---

## What's New in 1.1.0

- **`A/B` is saved with the project:** both slots are there after a reload. An `A/B` switch is a single undo step.
- **No silent preset overwrites:** `Save as` asks before replacing another preset of yours with the same name.
- **No Visual C++ Redistributable needed.** Version 1.0.1 required it.
- **The window no longer opens past the screen edge:** if the saved size does not fit, the largest one that fits is used.
- **Protection from a broken signal:** NaN and Inf from the host or a neighbouring plugin become zero and never reach the output.

**The sound has not changed**, and 1.0.1 projects open as they are. To update, close your DAW and replace the old plugin files with the new ones.

---

## What's New in 1.0.1

- **New window with the top view of the stage** (described above), version in the header.
- **Window size 75-200 %** in the `...` menu.
- **Tooltips on every control:** what it does and when to turn it.
- **Knobs:** double-click to type a value, `Alt`+click for the default, `Shift` for fine adjustment.
- **Your own presets:** `Save as` / `Import` / `Export`.

1.0.0 projects open with every saved value. **Some things will sound different**, though:
- **with `Glue` on**, quiet and mid-level material is 2-8 dB quieter than in 1.0.0 (the level no longer rises) - bring it back with `Trim`;
- **`Trim`** now always applies;
- **a non-zero `Pan`** on a stereo source gives a different balance (the far channel does not drop to zero); `Pan 0` sounds as before;
- **`Dyn Spread`** opens quiet stems wider and hot ones narrower than before;
- **Mono Safe** stays on in old projects, as it was.

---

## Installation and Download

**`SC-AEROSTAGE-v1.1.0-Win64.zip`** (8.0 MB) includes `VST3`, `CLAP`, `Standalone`, RU/EN manuals (`INSTALL_EN.txt`, `TUTORIAL_EN.md`), and the `CHANGELOG.md`.

**Windows 10/11 x64 setup:** copy `SC AEROSTAGE.vst3` into `%LOCALAPPDATA%\Programs\Common\VST3\` (**no admin rights needed**; create the folder if it does not exist; the fallback with admin rights is `C:\Program Files\Common Files\VST3\`) and restart your DAW. Look for `SC AEROSTAGE` under vendor `Silent Corner`.

The release archive, source code, and the whole **Silent Corner** line (`SC LOWCLAMP`, `SC VOXSLOT`, `SC AEROSTAGE`, `SC TRISNAP`, `SC ENDRISE`, `SC LIVENESS`, `SC Tonal Analyzer`) are available on [Boosty](https://boosty.to/silentcorner?utm_source=article&utm_medium=cta&utm_campaign=sc-aerostage-en&utm_content=footer).
