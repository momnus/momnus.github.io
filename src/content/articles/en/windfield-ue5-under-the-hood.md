---
title: "Inside WindField: The Wind Physics Behind a UE 5.5 Plugin"
description: "The math behind the WindField plugin for UE 5.5: von Karman spectrum, Poisson gusts, Strouhal number with lock-in, Helmholtz resonance and GPU sync."
lang: "en"
key: "windfield-ue5-under-the-hood"
date: "2026-12-09"
updated: "2026-12-30"
topic: "unreal"
tool: "windfield"
---

In the [first part](/articles/windfield-ue5-geometry-wind/) I showed **WindField** from a sound designer's perspective: how to hook up your own WAV loop in five minutes, which geometry corner cases it covers, and why all of it fits into ~0.04 ms per frame.

Now let's look under the hood. The first question programmers usually ask: why drag building aerodynamics and textbook formulas into a game when you could just run an LFO over noise?

You can hear the answer in about thirty seconds. A plain LFO breathes too regularly, and random noise without the right spectrum comes across as restless radio static. At the same time, real wind physics, once you simplify it down to a perception model (without heavy Navier-Stokes CFD), turns out to be surprisingly cheap. Below are the five building blocks the plugin rests on.

---

## 1. Why an LFO sounds fake: the von Karman spectrum and Poisson gusts

If you modulate a wind filter with a simple LFO or a couple of sine waves, the brain quickly locks onto the rhythm and immersion falls apart. In real atmospheric wind, energy is distributed across frequencies according to the **von Karman** turbulence spectrum: lots of slow, heavy "rolls" of air and a smoothly decaying tail of small, fast fluctuations.

Instead of a standalone LFO inside the MetaSound, the `WindField` subsystem computes a deterministic turbulence envelope 20 times a second as a pure function of `(Seed, Time)`:

1. Take the integral length scale of the eddies from the Eurocode wind-load standard (`EN 1991-1-4`):
   `L_u(z) = 300 * (max(z, 1) / 200)^alpha`, where the exponent `alpha` depends on terrain roughness (sea, open field, forest, city).
2. From it, get the characteristic eddy time `T = L_u / U`, where `U` is the mean wind speed.
3. Sum 32 sine waves spaced logarithmically up to 8 Hz, weighted by the von Karman spectrum `4*T / (1 + 70.8 * n^2)^(5/6)` (where `n = f * T`), with deterministic phases derived from `Seed`.

The result is a living, non-periodic breathing of the air that is identical on every client without any network replication.

![Gustiness envelope over 2 minutes: von Karman spectrum and Poisson 3D fronts](../images/windfield-gust-envelope-en.png)

On top of this bed, large **gust fronts** roll across the map. The gaps between them are drawn from a Poisson process, because real gusts don't arrive evenly: two in a row, then a long lull. Each front has an asymmetric profile (25% of its length for a steep rise and 75% for a long tail) and a finite width across the wind (~50 meters in the `Default` profile). A gust sweeps through the level as a local band and only affects the objects it actually passes through.

<figure class="clip"><video class="loop" muted loop playsinline controls preload="metadata" aria-label="A gust front rolling through a row of reeds at 11.2 m/s: steep 25% leading edge, long 75% tail" src="/media/windfield-anim-gust-front-en.mp4"></video></figure>

A small lesson from practice: when I first attached a 3D sound to the passing front (`MS_Amb_GustFront`), it sounded unnatural, like an invisible train flying past and punching through your head as a single point. One field in the Attenuation settings fixed it: **Non-Spatialized Radius** (`8 -> 2 m`). From a distance you hear the gust coming from the right direction, and when the band covers the player, the sound gently spreads around the head.

---

Here is such a gust in the scene: the front rolls through the bushes to the character, and the wind rises and settles. The debug panel shows how far away the front is, its width and strength, and the sound monitor shows the gust envelope in the plugin matching the one in the sound.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/windfield-gust-en.webp" src="/media/windfield-gust-en.mp4" aria-label="Here is such a gust in the scene: the front rolls through the bushes to the character, and the wind rises and settles. The debug panel shows how far away the front is, its width and strength, and the sound monitor shows the gust envelope in the plugin matching the one in the sound."></video></figure>

## 2. How eight rays work out wall shadow, height and terrain

Computing geometry every frame is pointless: the ear can't follow shelter changes faster than about half a second anyway. So the listener casts rays **5 times a second** (and terrain and window refinement only once a second).

Eight horizontal rays go out at ear height. Openness toward the side the wind is blowing from weighs 60%, all-around openness 40%. Then comes the trick with obstacle height: on the three main upwind rays (up to 60 m), the plugin fires a trace from the top down just past the obstacle's edge to find its height `H`.

Openness behind a wall is calculated like this:

```text
Openness = clamp(x / (LeeLengthFactor * H * (1 - Porosity)), 0, 1)
```

A numeric example. Take `LeeLengthFactor = 8` and a solid wall (`Porosity = 0`):
- behind an `8 m` wall at a distance of `15 m` we get `15 / (8 * 8) = 0.23`, so you're still in a quiet wind shadow;
- behind a 1-meter fence at the same `15 m` we get `15 / (8 * 1) -> 1.0`, so the fence no longer shelters you at all.

Two more things that really bring an open world to life:
- **Height above ground.** Near the ground, wind is slowed down by houses and trees, while on a roof it blows harder following the logarithmic law `ln(z_e / z0)` (with a correction for building height). On a 20 m roof among detached houses the wind blows `2.4` times faster, above a forest `1.8` times, among city high-rises `1.5` times.
- **Terrain around the player.** Once a second the plugin drops a ring of 8 downward traces at a 60 m radius and uses the height differences to compute a speed multiplier based on the Jackson-Hunt model: on an exposed ridge the wind accelerates up to `1.8x`, and in a hollow it dies down to `0.5x`.

The final touch is converting airflow speed at the ears into loudness. Acoustic pressure is proportional to the square of the speed (`+12 dB` when the wind doubles). The player's own movement speed is subtracted here too: running into the wind sounds louder, running with it sounds quieter, and falling from a height in dead calm produces its own headwind whistle.

![Hill ridge in L_Wind_TerrainStorm: rays, Jackson-Hunt terrain (+15.7 m, 1.42x) and wire lock-in at 225 Hz](../images/windfield-terrain-rays.png)

---

## 3. Singing wires: the Strouhal number and "howl, then fade"

When airflow passes a thin wire, an antenna or a grille, it sheds a chain of vortices behind it (a Karman vortex street). The frequency of that whistle, the aeolian tone, is set by the Strouhal number (for a cylinder `St` is almost always around `0.2`):

```text
f = 0.2 * U / d
```

Let's run the numbers. A `10 mm` (`0.01 m`) wire in a `10 m/s` wind sings at `0.2 * 10 / 0.01 = 200 Hz`. A gust picks up to `20 m/s` and the tone slides up to `400 Hz`. Only the crosswind component goes into the calculation (`sqrt(1 - (axis · wind)^2)`): a power line running along the wind stays silent, one running across it sings, and a vertical rod sings from any direction.

But if you leave the formula as is, every wire sounds like a smoothly wailing theremin. In reality a tensioned cable or rod has its own natural frequencies (`NaturalFrequency_Hz`). When the vortex shedding frequency comes within `±15%` of one of the wire's harmonics, you get **vortex lock-in**: the note sticks to the harmonic and gets much louder, and when the wind picks up further, it breaks away and fades out.

For example, a power line span `14 mm` in diameter with a fundamental of `75 Hz` produces three distinct "howl, then fade" peaks across a 4-16 m/s wind range, at `5.25`, `10.5` and `15.75 m/s`. To keep a field of identical posts from singing in unison, each instance gets its thickness nudged slightly by a deterministic hash (`DiameterJitter`). As a result, a row of rods sounds like a living chord.

<figure class="clip"><video class="loop" muted loop playsinline controls preload="metadata" aria-label="Sweeping wind from 2 to 22 m/s: the aeolian tone locks in on 1f0, 2f0, 3f0 (±15%), swells and drops out" src="/media/windfield-anim-lockin-en.mp4"></video></figure>

What reaches the mix is a **chorus of the three loudest objects** within 60 m (not all 180 at once). To keep voices from flickering when you walk exactly halfway between two posts, there's hysteresis: each voice is held for at least a second and only gives way to a new one if the newcomer is at least 25% louder.

---

## 4. Rooms, gaps and Helmholtz "buffeting"

As soon as the sky cone sees a roof (`Sky < 0.3`) and the horizontal rays hit walls (`OmniOpen < 0.4`), the listener switches to indoor mode. Outdoors this block simply sleeps and doesn't spend any traces.

Inside a room, adjacent rays that "escape outside" become window and door candidates, and once a second the plugin refines their actual edges by bisection (from `±2°` to `±45°`), along with the opening height and wall thickness. Then three effects come into play:

- **Directional transmission.** A window on the windward side is weighted 5 times more heavily than a leeward one (which keeps a `0.2` share for the suction effect). In the MetaSound this raises both the volume and the filter brightness.
- **Gap whistling.** If an opening turns out narrower than `10 cm`, it joins the 3-voice Strouhal chorus on its own, with the gap width plugged into the formula instead of the wire diameter.
- **Helmholtz resonance.** When wind blows past an open window or door, the room volume acts like a giant bottle. The plugin estimates the volume `V` from the wall polygon and ceiling height and calculates the resonant frequency:

```text
f = (343 / (2 * pi)) * sqrt(sum(A / L_eff) / V)
```

For an ordinary living room this frequency lands in the **5-20 Hz** range, below the point where we hear it as a pitch. So the graph has a simple split: if `f < 30 Hz`, we hear the characteristic amplitude pulsing ("buffeting", exactly like driving on the highway with one window cracked open), and if the space is small and `f >= 30 Hz`, a band-pass resonant hum kicks in.

---

## 5. How a single gust reaches both MetaSounds and the grass shader

The most common mistake with MetaSounds is pushing updated parameters from C++ straight into filters and getting crackle (zipper noise). `WindField` keeps a strict split: C++ only measures (5 Hz for geometry, 20 Hz for the front) and sends raw numbers through the registered MetaSound interface `Wind v1.1` (17 float inputs). All the smoothing lives inside the ready-made patch node `MSP_WindGeometry` (`InterpTo` of `0.5 s` for geometry and `0.15 s` for the front).

To keep visuals in step with the audio, the same subsystem writes 4 vectors and the `WindGustEnvelope` scalar into `MPC_Wind` and `NiagaraParameterCollection` every frame:
- `WindDirSpeed` - direction, speed and overall strength;
- `WindFront` and `WindFrontShape` - the front's start point, current distance along the wind, amplitude, leading-edge width and tail width;
- `WindFrontLateral` - the band's lateral offset, half-width, the gustiness envelope, and in the fourth channel (`W`) the listener's current openness (to suppress close-up snow indoors).

In the grass or foliage material, the `MF_WindFront` function computes the gust strength right on the GPU for every pixel with a couple of dot products and two exponentials:

```text
Along = exp(-(D / W)^2)
Lat   = exp(-((dot(Rel, Right) - LatOffset) / HalfWidth)^2)
Gust  = Amplitude * Along * Lat
```

No hundreds of per-tree C++ updates on the CPU: foliage bends exactly when the wave passes through its world coordinates, and a fraction of a second later the same wave hits the player's ears.

<figure class="clip"><video class="loop" muted loop playsinline controls preload="metadata" aria-label="MF_WindFront on the GPU: a gust band sweeps a 140 x 80 m field of grass, Along x Lat" src="/media/windfield-anim-gpu-wave-en.mp4"></video></figure>

---

## Wrap-up and where to get the code

All of this physics lives in the open-source **WindField v2.4.3** plugin for Unreal Engine 5.5 (**MIT** license, no Wwise, FMOD or third-party dependencies). If you want to play with the formulas yourself in a browser (von Karman vs LFO, 8 rays with a wall, a Strouhal calculator with ±15% lock-in, Helmholtz resonance and the 2D `MF_WindFront` gust wave), the archive includes an interactive page, `Docs/WindField-Explained.html`. The source archive has all the C++ modules, the MetaSound patch and 48 automation tests, including statistical checks of the Poisson gusts and front widths.

The source code is on [GitHub](https://github.com/momnus/WindField). You can download the `WindField v2.4.3` archives (a ready-to-use Win64 Prebuilt and clean C++ source) for free on the [WindField page](/tools/windfield/). My other VST3/CLAP plugins and technical breakdowns are in [Tools](/tools/) and [Articles](/articles/).

---

## Further reading and primary sources

- [Strouhal number (Wikipedia)](https://en.wikipedia.org/wiki/Strouhal_number)
- [Aeolian tone (Wikipedia)](https://en.wikipedia.org/wiki/Aeolian_tone)
- [Helmholtz resonance (Wikipedia)](https://en.wikipedia.org/wiki/Helmholtz_resonance)
- [Venturi effect (Wikipedia)](https://en.wikipedia.org/wiki/Venturi_effect)
- [Von Kármán wind turbulence model (Wikipedia)](https://en.wikipedia.org/wiki/Von_K%C3%A1rm%C3%A1n_wind_turbulence_model)
- [Log wind profile (Wikipedia)](https://en.wikipedia.org/wiki/Log_wind_profile)
- [MetaSounds in Unreal Engine (Epic Games Docs)](https://dev.epicgames.com/documentation/en-us/unreal-engine/metasounds-in-unreal-engine)
- [Material Parameter Collections (Epic Games Docs)](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-material-parameter-collections-in-unreal-engine)
- [GPU-Generated Procedural Wind Animations for Trees (NVIDIA GPU Gems 3, Ch. 6)](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees)
- [Wind Simulation in 'God of War' (Rupert Renard, GDC 2019)](https://www.gdcvault.com/play/1026027/Wind-Simulation-in-God-of)
