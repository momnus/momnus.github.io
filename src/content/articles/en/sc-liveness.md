---
title: "SC LIVENESS: MIDI Humanizer With Correlated Timing and Dynamics"
description: "Sixth plugin in the Silent Corner suite (VST3/CLAP/Standalone): smooth correlated micro-timing, the same result on every playback, Variation, phrases, chord strum, SWAM anti-portamento guard, live CC1/CC11 breath, and 11 presets."
lang: "en"
key: "sc-liveness"
date: "2026-12-09"
updated: "2026-12-22"
topic: "plugins"
tool: "liveness"
---

Hi, I'm Pavel, a technical sound designer and audio tools developer at **Silent Corner**.

Anyone programming orchestral strings, winds, piano, or drums in MIDI hits the same wall: quantized notes **sound robotic**, while standard DAW `Randomize` sprinkles **uncorrelated white noise onto every note** so the rhythm stumbles instead of breathing.

**SC LIVENESS v1.1.0** is a MIDI-FX plugin (`VST3`, `CLAP`, `Standalone`) in the unified **Silent Corner** dark UI. Place it directly before a virtual instrument (Kontakt, SWAM, Pianoteq, Superior Drummer, BBC SO). It works in REAPER; in Bitwig - per the CLAP spec; in Ableton Live, Cubase and Nuendo it does not work (details in the Install section). Two timing modes: **Live** - no latency, for playing from a keyboard, and **Playback** - for recorded parts, with a latency your DAW compensates.

![SC LIVENESS Interface](../images/sc-liveness-ui.png)

---

## Inside the Plugin (Built for Messy Real-World Sessions)

The main window keeps only what you touch all the time (plus **11 presets** in the header):

1. **Four knobs.** `Timing (0-30 ms)` - a random shift of each note where neighbouring notes drift together (smoothness is set by `Inertia`), so timing breathes across phrases instead of jittering. `Velocity (0-45 %)` - velocity spread. `Strum (0-40 ms)` - bottom-to-top chord roll. `Breath CC` - depth of the `CC1` / `CC11` arch.
2. **Live / Playback and Panic.** The timing mode switch (see below) and a button that releases every note and sends All Notes Off on all 16 channels.
3. **Seed and Variation.** `New` - a new variant of the whole part, `Locked` / `Free` - repeat it on every Play or not, `Var 1-99` - another variant of just one passage.
4. **Last 48 notes display.** The real shift and velocity change of each note, phrase start ticks, and a timing histogram on top of what your settings imply. Next to it: the `CC1` / `CC11` values really sent.

**Everything else lives in `Advanced`**: `Inertia`, `Max Late`, `Kick anchor` (kick MIDI 35 / 36 gets 1/5 of the shift, so the beat stays tight), keyswitches (`Keys below` - notes under the threshold pass unchanged), `Top voice (0..+24)` velocity lift for the top note of chords, `Min vel (0-100)` anti-portamento floor for SWAM, `Legato hold (0-40 ms)`, phrases and legato, CC mode and channel.

Built to stay stable in real sessions: buffers for **16384 MIDI events** are allocated up front, so dense input is not lost. Stop, seek, loop, preset change and `Panic` release every note, and the footer shows how many keys are held and how many notes are stuck (should always be 0). Generated `CC1` / `CC11` goes to the channels the notes are on and no longer fights a curve you drew yourself: `CC mode` (default `Scale` - your curve multiplied by the arch) gives **one CC stream**.

---

## Live and Playback: Which One When

**Live** (default) is for playing from a keyboard and anything where latency is not an option. The plugin reports no latency to the DAW, so **notes can only come late**: by `Timing` on average, at most `2 x Timing` (with `Max Late = Auto`; chords are rolled by `Strum` on top). The footer tells you how late the part is on average, e.g. `avg +8 ms - shift track by -8 ms to compensate`: move the track that much earlier and the part sits on the grid.

**Playback** is for recorded parts. The plugin reports a latency, the DAW compensates it, and notes move both ways around the grid - earlier and later, symmetrically, like a live player. The default latency is **126 ms** and it does not change when you turn or automate `Timing` (91 ms without `Legato Overlap`, 616 ms with CSS compensation). Playback only:
- **CSS Delay Comp** - Cinematic Studio Strings notes go out early by the sample delay (legato 100 / 250 / 330 ms depending on velocity, phrase start and short notes 60 ms);
- **Legato Overlap** (see below);
- **a 25 ms chord window** that groups chords across audio block boundaries.

**A preset does not switch the mode**: for the CSS compensation of the `CSS Strings` preset to work, switch to Playback yourself.

---

## The Same Result on Every Play

The main question for any randomizer: is it a lottery - does every Play sound different? Since 1.0.1, no. The shift and velocity of each note are computed **from its timeline position**, the seed and `Variation`, not from what was played before it. So Play from anywhere gives every note the same shift, and **the render sounds like what you auditioned** (covered by a test: a render from bar 5 matches the full render on bars 5-8). The seed is saved with the project.

If you actually want the lottery, set **`Seed` to `Free`**: every playback start then draws a new seed.

**Variation (1-99)** is for "I like the whole part except these two bars". Draw `Variation` automation over that passage and flip through variants: **only the notes of that passage change**, the rest of the part stays as it was, and the CC arch does not jump. The `New` button changes the seed of the whole part.

---

## Phrases and Legato

- **Phrase Gap (0-500 ms, default 140).** A new phrase starts after a pause with no key held longer than this. The `CC1` / `CC11` arch starts with the phrase and no longer restarts at every short pause: a staccato run is one phrase. `0` = as in 1.0.0, a new phrase at every key release.
- **Vel Arch (0-20, off by default).** A velocity arch over the phrase: softer at the edges, louder around 58 % of it. Arch length comes from the channel's past phrases or 1 / 2 / 4 / 8 bars. On in the CSS Strings, Brass, SWAM and Jazz presets.
- **Legato Overlap / Legato Window (Playback).** If the next note on the same channel arrives within the window after the previous release (60 ms by default) or overlaps it by less, the note is extended to a 20 ms overlap. This is for sampled legato patches like CSS that detect legato by overlapping notes. Don't expect miracles: on SWAM Cello a 20 ms overlap sounds the same as touching notes (the dips at note joins measure the same) - SWAM already plays them legato. In Live, use `Legato hold` instead.

---

## 11 Factory Presets

`Init (Default)` comes first: the default values, shown by a new plugin instance. The rest are tuned using **performance datasets** (`MAESTRO v3`, `Weimar Jazz Database`, `GuitarSet`, `Groove MIDI Dataset`) and orchestral libraries:
- **`Init (Default)`** - the defaults: `Timing 8 ms`, `Strum 14 ms`, `CC1 + CC11`;
- **`Init (Subtle Live)`** - gentle humanization for any MIDI track;
- **`CSS Strings (Legato + CC1/11)`** - Cinematic Studio Strings: `22 ms` legato hold, `CC1 + CC11`, keyswitches below MIDI 36 untouched, velocity kept inside the CSS legato zones, CSS compensation (in Playback);
- **`SWAM Solo Winds (Vel>=85 + CC11)`** - solo winds with anti-portamento floor and live `CC11`;
- **`MAESTRO Concert Piano`** - `14 ms` chord strum, `+15` top-voice lift, `Timing 10 ms`;
- **`Jazz Solo Winds (WJD Feel)`** - expressive jazz phrasing (`14 ms`, `Inertia 0.68`);
- **`Acoustic Guitar (GuitarSet)`** - natural `22 ms` chord roll;
- **`Orchestral Brass Section`** - tight brass section timing with `CC1 + CC11`;
- **`Spiccato / Ostinato Groove`** - crisp short-note groove;
- **`GMD Live Drums (Kick Anchor)`** - live drum pocket anchored on kick;
- **`Analog Synth Chords & Pads`** - subtle chord spread and living `CC1` motion.

**Save your own settings as a preset** (`Save as`), import and export them as JSON - all in the header preset menu. A preset **does not change** the timing mode, `Max Late` or CC routing.

---

## What It Looks Like

**A schematic (not a measurement)** of a legato line in Playback with CSS compensation: notes go out ahead of the grid by the sample delay (phrase start - 60 ms), velocity drifts, and `CC1 / CC11` breathe in an arch over each phrase:

![SC LIVENESS schematic: quantized MIDI vs CSS offsets and CC1/CC11 arches](../images/sc-liveness-demo.png)

---

## Automated Tests

- **53 checks (`LivenessTests.exe`):** Bypass passthrough, `MAESTRO` Chord Strum + Top-Voice Lift, `SWAM` `vel >= 85` + `CC11`, `Legato Hold` ordering, `GMD Kick Anchor` (`2.8 ms` vs `14.3 ms` for the snare), note release on Stop / seek / loop, 3000 events in one block with no loss, one CC stream with a drawn curve, 126 ms Playback latency at any `Timing`, a render from bar 5 = the full render, `Variation` changes only its passage, the `TIMING` scale labels never overlap at any scale. Every 1.0.1 fix is covered by a test that failed on 1.0.0.
- **Release gate:** `pluginval` (strictness 10), `clap-validator`, tooltips, preset round trip, and loading a 1.0.0 project.

---

## What's New in 1.1.0

- **Fast short notes no longer fall behind.** In 1.0.1, in `Playback` with `CSS Delay Comp` on, a run of notes under 220 ms drifted later and later: in a test with 8 bars of 16ths (120 BPM) the lag grew to 6.6 s and some notes never played. Now the lag does not build up and no notes are lost.
- **The plugin tells you when the latency changes.** If a preset, `CSS Delay Comp` or `Legato Window` changes it during playback, the new value appears at the bottom of the window. If the timing jumps, restart playback.
- **A factory preset is a single undo step,** and the DAW records the change as one edit.
- **`A/B` is saved with the project:** both slots are there after a reload. An `A/B` switch is a single undo step.
- **No silent preset overwrites:** `Save as` asks before replacing another preset of yours with the same name.
- **`TIMING` scale labels no longer overlap.** Before, in `Playback` with `CSS Delay Comp`, the numbers to the right of zero were printed on top of each other.
- **No Visual C++ Redistributable needed.** Version 1.0.1 required it.
- **The window no longer opens past the screen edge:** if the saved size does not fit, the largest one that fits is used.
- **Protection from a broken signal:** NaN and Inf from the host or a neighbouring plugin become zero and never reach the output.

1.0.1 projects open as they are. To update, close your DAW and replace the old plugin files with the new ones.

---

## What's New in 1.0.1

- **The same result on every Play.** Note shifts and velocity are tied to the timeline, the render sounds like what you auditioned; `Variation` 1-99 gives another variant of just one passage (details above).
- **Live and Playback modes, phrases and legato.** Live - no latency, Playback - a latency your DAW compensates, with notes moving both ways around the grid; new `Phrase Gap`, `Vel Arch`, `Legato Overlap` and `CSS Delay Comp` parameters (details above).
- **No stuck or lost notes, one CC stream.** Stop, seek, loop, preset change and `Panic` release every note, dense input of up to 16384 events is not lost; `CC1` / `CC11` go to the note channels in one stream with your curve (`CC mode`, default `Scale`).
- **New window.** Last 48 notes display, four main knobs, everything else in `Advanced` (described above).
- **Window size 75-200 %** in the `...` menu.
- **A tooltip on every control:** what it does and when to turn it.
- **Double-click a knob** to type a value, `Alt`+click to reset it, `Shift` for fine adjustment.
- **The plugin version** is shown in the header.
- **Your own presets:** `Save as` / `Import` / `Export` (JSON).
- **`Init (Default)` comes first.** A new instance shows it instead of `Init (Subtle Live)`; the default sound has not changed.
- **The REAPER Lua script is no longer shipped.** If you used it in 1.0.0: the VST does everything (moving notes ahead of the grid for Cinematic Studio Strings is in Playback mode).
- **Honest DAW support.** Instead of "any DAW" - a list of where LIVENESS works and where it does not (Installation section below).

1.0.0 projects open **with every saved value**, new parameters take their defaults. They **sound slightly different**, though:
- **Note shifts:** the exact shifts are now tied to the timeline (that is the lottery fix);
- **Live:** peaks at `2 x Timing` instead of `2.4 x Timing + Strum`;
- **CC phrases:** pauses shorter than 140 ms no longer start a new CC phrase (`Phrase Gap = 0` restores the old behaviour);
- **New features stay silent:** `Vel Arch` is off by default, and `Legato Overlap` and the 25 ms chord window work only in Playback, so old (Live) projects do not hear them;
- **Note length:** notes keep their length;
- **Drawn `CC1` / `CC11`:** multiplied by the arch instead of two streams fighting.

---

## Installation and Download

`SC-LIVENESS-v1.1.0-Win64.zip` (about 8.1 MB) includes `VST3`, `CLAP`, `Standalone`, plus RU/EN guides (`INSTALL_EN.txt`, `TUTORIAL_EN.md`). Copy **one format**: `SC LIVENESS.vst3` into `%LOCALAPPDATA%\Programs\Common\VST3\` or `SC LIVENESS.clap` into `%LOCALAPPDATA%\Programs\Common\CLAP\` (no admin rights needed; create the folder if it does not exist), restart your DAW, and insert it **before your virtual instrument**.

Where this works in 1.0.1. LIVENESS must **sit before the instrument and pass MIDI to it**, and not every DAW allows that:
- **REAPER** (VST3 or CLAP) - first in the track FX chain, tested;
- **Bitwig** (CLAP, a note effect before the instrument) - per the CLAP spec, not tested by me;
- **Ableton Live, Cubase, Nuendo** - not supported: there the VST3 build is an audio effect, it goes after the instrument and does not pass MIDI to it;
- **FL Studio, Studio One** - not tested.

The release archive and the whole **Silent Corner** line (`SC LOWCLAMP`, `SC VOXSLOT`, `SC AEROSTAGE`, `SC TRISNAP`, `SC ENDRISE`, `SC LIVENESS`, `SC Tonal Analyzer`) are available on [Boosty](https://boosty.to/silentcorner?utm_source=article&utm_medium=cta&utm_campaign=sc-liveness-en&utm_content=footer).
