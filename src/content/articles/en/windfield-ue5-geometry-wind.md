---
title: "How to Make Wind in Unreal Engine 5 That Reacts to Level Geometry"
description: "How I built WindField, a wind plugin for UE 5.5 in C++ and MetaSounds: one wind for audio, foliage and Niagara, the corner cases it handles, and CPU numbers."
lang: "en"
key: "windfield-ue5-geometry-wind"
date: "2026-12-09"
updated: "2026-12-30"
topic: "unreal"
tool: "windfield"
---

Hi, I'm Pavel, a technical sound designer and game audio integrator.

If you've ever built ambience in Unreal Engine, you know the usual wind recipe. Take a good stereo WAV loop (or a couple of layers for different weather), play it as a 2D bed, and place [Audio Volumes](https://dev.epicgames.com/documentation/en-us/unreal-engine/audio-volumes-in-unreal-engine) on the buildings so the highs get rolled off indoors.

It works, it's cheap, and it has been shipping in games for years. But it has two problems you hear the moment you start walking around a more complex level.

First, that wind is "blind". Moving air has no sound of its own. We only hear it when it hits a wall, pulls a draft through a doorway, whistles in wires or shakes branches. A plain 2D loop doesn't care whether you're standing in an open field, just stepped around the corner of a house or looked into a narrow alley. The built-in occlusion in [Sound Attenuation](https://dev.epicgames.com/documentation/en-us/unreal-engine/sound-attenuation-in-unreal-engine) doesn't help either: it's designed for point 3D sources and checks a single ray from the emitter to the player.

Second, the audio lives separately from the picture. The stock `WindDirectionalSource` in UE5 can bend foliage, but on its own it sends nothing to Niagara or [MetaSounds](https://dev.epicgames.com/documentation/en-us/unreal-engine/metasounds-in-unreal-engine). You end up with an odd scene: the trees outside the window are getting hammered by a squall, snow is flying sideways, and your headphones are calmly playing the same flat background loop.

Even big studios rarely build a full wind system (like the 3D field simulation in [God of War](https://www.gdcvault.com/play/1026027/Wind-Simulation-in-God-of)), because it takes a lot of time. I wanted a lightweight, free solution built entirely on native UE 5.5 (C++ and MetaSounds, no Wwise or FMOD) that you can drop into a project in five minutes. That's how the **WindField** plugin came about (MIT license).

Below I'll go through how it works from a sound designer's point of view, which spots in a level usually break wind audio, and what it actually costs on the CPU.

---

## One wind for the whole world

The core idea is simple: the audio listens to the same subsystem as the rest of the level instead of running its own gusts in isolation from the scene.

The world has a single wind field (`UWindFieldSubsystem`). It knows the direction, the strength, the current weather zone and the schedule of passing gusts. The same data goes into a [Material Parameter Collection](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-material-parameter-collections-in-unreal-engine) (`MPC_Wind`) for foliage and into Niagara for particles. When a gust rolls through the map, you first see the grass bend in the distance, and a second later the wave reaches your ears.

On top of that, the actor that plays the sound gets a listener component (`Wind Listener`). Five times a second it casts rays around the player and sends a set of ready-to-use parameters to the MetaSound: how enclosed you are by walls, which side is open, and whether there's a narrow passage or wires nearby.

![WindField data flow: UWindFieldSubsystem -> WindListenerComponent / MPC_Wind / Niagara -> MetaSound](../images/windfield-dataflow-en.png)

The best part: **you don't have to give up your field recordings**. A lot of sound designers don't like purely synthesized wind, because a real recording of a pine forest or a frozen steppe simply has more texture. In the plugin, the main workflow is to drop your own regular stereo WAV loop into the ready-made `MS_WindBed_Sample` preset. All the geometry, gusts and panning hook up to it automatically.

---

## Four places where regular wind breaks

While testing the plugin on different maps, I ran into a bunch of small things you never think about on paper. Here are the four most telling cases.

### 1. Awning, fence and wall

Everyone's first idea is the same: "cast one ray up, and if it hits a roof, we're indoors". In practice this breaks immediately. The player steps under an ordinary awning over an entrance, and the sound drops off a cliff as if they'd walked into a bunker.

So instead of a single upward ray I use a 5-ray sky cone, plus 8 horizontal rays at ear height. Rays on the side the wind is blowing from carry more weight (60%), and the upwind ones also trace downward from above to measure the obstacle height. You hear the difference right away: an 8-meter wall still shelters you 15 meters behind it, while a 1-meter fence no longer does.

<figure class="clip"><video class="loop" muted loop playsinline controls preload="metadata" aria-label="Top-down view: 8 listener rays and a wall moving from 16 m to 2 m, openness and shelter recalculated live" src="/media/windfield-anim-rays-en.mp4"></video></figure>

Here is the same case in the engine: one walk behind a wall, first with geometry off, then with WindField. Turn the sound on: behind the wall it gets 12 dB quieter. The debug panel shows why: the exposure **exp** drops from 1.00 to 0.31.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/windfield-wall-en.webp" src="/media/windfield-wall-en.mp4" aria-label="Here is the same case in the engine: one walk behind a wall, first with geometry off, then with WindField. Turn the sound on: behind the wall it gets 12 dB quieter. The debug panel shows why: the exposure exp drops from 1.00 to 0.31."></video></figure>

### 2. Open window, closed glass and the room next door

Indoors is where wind gets the trickiest. With the window open, you get a draft coming through and gaps whistling. With the window closed, there should be no whistling, but you should still hear a dull low-frequency wind noise from outside, and specifically from the window's direction.

The plugin handles this with one small data asset on the mesh (`WindObstacleUserData`):
- a lattice fence or a bush gets a permeability value (`Porosity` around `0.4`);
- glass gets zero porosity and an acoustic transmission (`AcousticTransmission`) of about `0.35`. The room stays sealed, the gap whistling disappears, and only the dull directional wind remains.

Another common case is a room with no windows but an open door to a drafty corridor. To avoid dead silence there, a 1-bounce check kicks in: the rays pick up the muffled wind from the adjacent room through the doorway.

The clip shows the same room with the window open and then closed. On the sound monitor you can see that mostly the low rumble gets through the glass.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/windfield-window-en.webp" src="/media/windfield-window-en.mp4" aria-label="The clip shows the same room with the window open and then closed. On the sound monitor you can see that mostly the low rumble gets through the glass."></video></figure>

### 3. Alleys, water and underground

If two walls run along the wind direction, air speeds up in the narrow gap (the Venturi effect), and the plugin automatically raises the local speed by up to `1.2x`. And if the player dives into water (a `PhysicsVolume` with the water flag) or goes underground (`Landscape` terrain overhead), the wind and the 3D gust fronts fade out on their own.

Here is a walk through such an alley. At the mouth the air moves faster than in the open field (x1.18). Deeper in, the walls already give shelter (x0.83), and the sound is quieter there.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/windfield-alley-en.webp" src="/media/windfield-alley-en.mp4" aria-label="Here is a walk through such an alley. At the mouth the air moves faster than in the open field (x1.18). Deeper in, the walls already give shelter (x0.83), and the sound is quieter there."></video></figure>

### 4. Third-person camera and a car at 120 km/h

Third-person games have a classic trap: if you measure shelter from the camera position, the wind starts jumping back and forth every time the camera swings around the corner of a house, even though the character hasn't moved. In `WindField` you just switch the listener mode to `CharacterPositionCameraRotation`: geometry is measured from the character, stereo panning follows the camera rotation.

Vehicles are a similar story. On foot, running into the wind should make the airflow in your ears louder. But put the hero in a closed car, take it up to 120 km/h, and the cabin turns into a hurricane. There's a single knob for this, `MovementAirflowScale`:

```cpp
// Got into a closed cabin: remove the headwind and duck the overall bed a bit
WindListener->SetMovementAirflowScale(0.0f);
WindSubsystem->PushWindDuck(FName("VehicleCabin"), 0.45f, 0.4f);

// Rolled the windows down on the highway
WindListener->SetMovementAirflowScale(0.55f);
```

The same knob at work at 120 km/h: closed car, windows down, roof open. The air speed at your head goes from 4 to 8 to 23 m/s.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/windfield-car-en.webp" src="/media/windfield-car-en.mp4" aria-label="The same knob at work at 120 km/h: closed car, windows down, roof open. The air speed at your head goes from 4 to 8 to 23 m/s."></video></figure>

For bushes, flags and signs around the level you don't need a hand-written Tick in Blueprint: put a `UWindAudioDriverComponent` on the prop, and it drives the volume itself, taking wall shelter into account. On top of that, `MPC_Wind` receives the player's current openness (`0` in a room, `1` outdoors), which is handy for killing close-up snow or dust in Niagara as soon as you step under a roof.

---

## Hooking up your own WAV loop in five minutes

To try the plugin you don't need to touch C++ or wire anything in MetaSounds. All the physics is wrapped in one ready-made patch, and for a quick start there's the `MS_WindBed_Sample` template (it already has a click-free test loop inside, so you get sound right away).

If you want to use your own recording (ideally a steady stereo WAV, 20-60 seconds long, normalized to around `-20 LUFS`):

1. Unpack `WindField/` into `Plugins/WindField/` of your UE 5.5 project and enable the plugin in **Edit -> Plugins**.
2. In the Content Browser, turn on Show Plugin Content, find `MS_WindBed_Sample` and create a **MetaSound Source Preset** from it in your own project folder.
3. Open the preset, override the `WindLoop` input with your WAV and assign your `Sound Class`.
4. In the top menu, click **Tools -> Wind Field -> Setup Wind in Current Level** (or just add a `Wind Listener` to an `AmbientSound`) and hit `Play`.

The preset exposes 6 straightforward knobs: base filter brightness (`Brightness_Hz`), how deep the breathing between gusts goes (`GustDepth`), the push on a passing front (`FrontBoost`), the level of singing wires and gaps (`EdgeLevel`), how much low rumble comes through walls (`RumbleMix`) and an overall trim (`Gain_dB`). The graph has overload protection (a level ceiling of `0.90`), so even in a storm the sample won't clip.

If you'd rather play with the procedural wind without any WAV files, it's in there too (`MS_Amb_Wind`). And the **Tools -> Wind Reactor Setup** window lets you batch-tag meshes of wires, antennas and fences in the scene: they'll start "singing" at physically correct frequencies when gusts come through, with no manual actor placement (it even works with Foliage and PCG).

---

## What it costs on the CPU, and how automated tests caught clipping

The first question about any ray-based system: will it tank the frame rate? Since geometry updates 5 times a second (and terrain and openings once a second), the load in UE 5.5 PIE (Win64) turned out to be tiny:

- typical scene (`L_WindField`, 186 singing objects): **0.016 ms** per probe, about **0.037 ms per frame** at 60 FPS, **47 KB** of memory;
- stress scene (`L_Wind_ChaosStress`, 162 objects + terrain): **0.019 ms** per probe, about **0.051 ms per frame**, **40 KB** of memory;
- in terms of voices, it adds exactly one extra 3D voice, and only while a gust front is passing.

To avoid tuning everything blind, I added a QA actor to the plugin. During play, `V` draws all the rays, window bounds and the gust line in 3D, `I` brings up a live **PERF** load panel, and `G` and `F` give you a one-click "with geometry / without" comparison.

![L_Wind_GameplayShowcase scene with 3D rays toggled by V and the PERF panel opened with I](../images/windfield-perf-rays.png)

I also ran the plugin through 48 UE automation tests and automated audio tests (loudness measured per BS.1770-4 at 48 kHz). This paid off: on the first run against the main scene, the test flatly reported **FAIL**, with 5 clips slipping through (`True Peak +0.22 dBTP`, max momentary loudness `-15.44 LUFS`). After calibrating the signal chain, all 9 runs (both the native synth and a custom WAV) came out with **0 clips** and **0 clicks**:
- open field -> sealed bunker: **+11.52 LU** contrast;
- window facing the wind -> sealed room: **+13.98 LU**;
- loudness difference between the procedural synth and your own WAV loop: only **0.01-0.03 LU**.

---

## Known limitations

To keep expectations realistic, here's what the plugin doesn't do:

- **It's not a CFD simulation.** There's no Navier-Stokes flow solving and no recirculation vortices behind a wall; the shadow behind an obstacle falls off linearly. In exchange, everything fits into ~0.04 ms per frame.
- **No split-screen.** The subsystem tracks a single listener point: with two `Wind Listener`s in a level, the first one drives the shared state and the second one logs a warning.
- **No built-in precipitation sounds.** Since 2.4.0 the plugin ships the `MS_WindFoliage` leaf rustle and flying leaves with the `MS_WindLeavesSwirl` sound, but rain and snow are up to your project.
- **No room reverb calculation.** There is a `GetSuggestedReverbSend()` helper, though, so you can drive a send to your reverb bus.
- **The prebuilt binary targets UE 5.5 Win64.** For other engine versions or platforms you'll need to rebuild the plugin from the source archive.

---

## Where to get it, and what's in part two

The plugin is completely free and open source under the **MIT** license, so you can use it in personal and commercial projects. There are two archives:
- `WindField-v2.4.3-UE5.5-Win64-Prebuilt.zip` (4.3 MB) - for Blueprint projects on UE 5.5: no compiling needed in the editor, but packaging a game takes Visual Studio (steps in the README);
- `WindField-v2.4.3-Source.zip` (3.4 MB) - clean C++ source.

In the second article I go deeper under the hood and show the physics and math that hold all of this together: why gusts need a von Karman spectrum and a Poisson process, where the singing-wire formula `f = 0.2 * U / d` (the Strouhal number) comes from, and how Helmholtz resonance in rooms and the 3D fronts are calculated. If you want to play with all the formulas yourself in a browser, there's interactive documentation in `Docs/WindField-Explained.html` inside the plugin archive.

The source code is on [GitHub](https://github.com/momnus/WindField). You can download the `WindField v2.4.3` archives for free on the [WindField page](/tools/windfield/). My other VST3/CLAP plugins (including `SC Tonal Analyzer`) and technical breakdowns are in [Tools](/tools/) and [Articles](/articles/).

---

## Further reading

- [Audio Volumes in Unreal Engine (Epic Games Docs)](https://dev.epicgames.com/documentation/en-us/unreal-engine/audio-volumes-in-unreal-engine)
- [Sound Attenuation in Unreal Engine (Epic Games Docs)](https://dev.epicgames.com/documentation/en-us/unreal-engine/sound-attenuation-in-unreal-engine)
- [MetaSounds in Unreal Engine (Epic Games Docs)](https://dev.epicgames.com/documentation/en-us/unreal-engine/metasounds-in-unreal-engine)
- [Material Parameter Collections (Epic Games Docs)](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-material-parameter-collections-in-unreal-engine)
- [Wind Simulation in 'God of War' (Rupert Renard, GDC 2019)](https://www.gdcvault.com/play/1026027/Wind-Simulation-in-God-of)
- [SoundSeed Air Wind (Audiokinetic Docs)](https://www.audiokinetic.com/library/edge/?source=Help&id=soundseed_air_wind)
- [GPU-Generated Procedural Wind Animations for Trees (NVIDIA GPU Gems 3, Ch. 6)](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees)
- [Vegetation Procedural Animation and Shading in Crysis (NVIDIA GPU Gems 3, Ch. 16)](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis)
- Physics background: [Strouhal number](https://en.wikipedia.org/wiki/Strouhal_number), [Venturi effect](https://en.wikipedia.org/wiki/Venturi_effect), [Helmholtz resonance](https://en.wikipedia.org/wiki/Helmholtz_resonance)
