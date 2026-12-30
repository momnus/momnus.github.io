---
title: "Music from the Car's Own Speakers: Wwise Multi-Positioning on the Move"
description: "How to put music into the speakers of a moving car with Wwise multi-positioning: one event, one voice, a channel per point. Unity and UE code, measurements."
lang: "en"
key: "wwise-multiposition-car-music"
date: "2026-12-30"
topic: "wwise"
tool: "car-music"
---

Hi everyone. I once worked on a VR project about cars: Unity, Wwise, a headset, a cabin, a steering wheel. At first the music in the car played as general ambience: it was simply there, not attached to anything in the cabin.

On a flat screen nobody would notice. In a headset people turn their heads all the time: a glance at the mirror, at the passenger, over the shoulder. The cabin stays where it is, the hands stay on the wheel, and the music travels with your ears. The brain catches that at once, and the car turns into a picture with a radio on top.

We were not happy with that and started looking for a way to put the music into the speakers: left, right and a subwoofer in the back. We tried Wwise multi-positioning, one sound from three points, and ran into two problems right away:

- the points stood still while the car drove off, so we had to patch the code;
- nobody controlled the random fragments of the music.

We ended up with three events and code that kept them together. It worked. Channel masks, which let you do it with a single event, did not occur to us back then. I will show both how we did it and how to do it with less effort.

The numbers below are measurements from a test bench: I built a separate demo (its music is synthesized by a script) and recorded what the driver hears in each ear. The bench is in the archive attached to the [Boosty post](https://boosty.to/silentcorner/posts/a0ef74a7-4020-4352-9bfe-3ff26ce406fe?utm_source=article&utm_medium=cta&utm_campaign=wwise-multiposition-car-music-en&utm_content=intro), so you can open it and go for a drive.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/03-driver-view-en.webp" src="/media/03-driver-view-en.mp4"></video><figcaption>The view from the driver's seat at 180 km/h (112 mph). The head turns, the speakers stay in the car (12 s, with sound, best in headphones).</figcaption></figure>

---

## Three events and random fragments

The most obvious option: three speakers are three game objects, each with its own event.

- the left part plays on the left;
- the right part plays on the right;
- the sub plays in the back.

All three objects sit inside the car and travel with it. Wwise works out panning and volume for each of them, and no code has to move the points. Turn your head to the right, and the right speaker ends up in front of your nose while the sub moves to your right ear.

If there is one car and the music is one long loop, you can stop here. After that the downsides begin, and there are two.

**Three voices instead of one.** You hear one song, but Wwise plays three sounds, and so it goes for every car with music. For a single car that is nothing. But put five more next to it, each with music of its own, and you spend eighteen voices on radios alone (and this is VR, where the CPU is busy as it is).

**Randomization turns into chaos.** Music is often built from fragments: a random container picks the next piece, and the track takes longer to get old. But there are three events, so there are three containers, and each rolls the dice for itself. The left speaker went to one fragment, the right one to another, the sub to a third.

I checked how bad it gets. I made four fragments, started three events with random containers and recorded a minute. For counting I used one-second tones instead of music (the frequency tells you which fragment is playing):

![Which fragment each speaker plays: three events matched 3 times out of 60, one event 60 out of 60](../images/wwise-car-music-random-en.png)

Out of 60 fragments all three speakers agreed three times. The rest of the time at least one of them was playing a different spot in the track. The picture shows the first 24 fragments, and in those the three never agreed once. Dice are dice: a second run gave six matches, and with four fragments the average should be one in sixteen.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/04-random-three-events-en.webp" src="/media/04-random-three-events-en.mp4"></video><figcaption>Three events, each with its own random fragment (16 s, with sound).</figcaption></figure>

The bottom half of the picture is where we are heading: one event, one roll of the dice, every speaker plays the same spot.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/05-random-one-event-en.webp" src="/media/05-random-one-event-en.mp4"></video><figcaption>The same four fragments, but a single event (16 s, with sound).</figcaption></figure>

In our project we took the dice away from Wwise and rolled them ourselves, once for all speakers: with callbacks, an RTPC and switches. It is not an obvious trick, so controlled randomization inside music will get a separate article. One thing matters here: as long as the parts live in different events, they cannot agree with each other on their own, and code has to do it for them.

---

## Multi-positioning: one event, several points

Wwise has a feature for exactly this job. You can give a game object several positions at once, and the same sound will be heard from each of them. It still takes one voice: the engine works out panning for every point, and the mode decides how to combine them.

Two modes are of interest here:

- `MultiSources` - the volumes of the points add up. Good when there really are many sources: a row of torches, a bunch of identical fans.
- `MultiDirections` - the loudest point wins in each direction. Good when there is one source but the sound comes from several sides: openings in a wall, a shoreline, the speakers of one car stereo.

In Unity you can get there without code. The `AkAmbient` component has a Large Mode: place the points in the scene and you are done. For a river bank or a humming fence it works great.

We put three points into the cabin, press Play, drive off. And the music is glued to the head again.

![Left: stock AkAmbient on the move, all three points have collapsed into one in the middle of the cabin. Right: the points are sent every frame and stay where the speakers are](../images/wwise-car-music-points-en.png)

---

## Why AkAmbient does not drive

`AkAmbient` is made for places that never go anywhere. It collects the points and hands them to Wwise once, at the start. A river bank needs nothing more.

Then a second component steps in, `AkGameObj`. It sits on every object that makes sound and watches it move: the object moved, so a new position goes to Wwise. A single one. And Wwise dutifully forgets the three old points and puts this one in their place.

While the car is parked, all is well. It rolls a centimetre, and the three speakers are gone.

It is a sneaky bug, because the music does not disappear. On the bench the point ended up almost under the driver, and the music even stayed wide, with left and right still audible. You only notice when you turn your head. I took the part of the left speaker, recorded it with the head straight and turned by 90 degrees, and compared how far the balance between the ears moved:

- stock `AkAmbient` on the move - by 0.8 dB. The head has turned and the balance is almost the same, so the music has turned with it;
- speakers that really stay in the car - by 7.6 dB (each of them already has its own part here, we will get to that below).

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/01-stock-akambient-en.webp" src="/media/01-stock-akambient-en.mp4"></video><figcaption>Stock AkAmbient at 180 km/h. The head keeps turning, the balance between the ears barely changes (12 s, with sound).</figcaption></figure>

The first idea is to switch `AkGameObj` off, since it ruins everything. We do, and it gets even funnier: nobody moves the points now, and the music stays behind on the road. At 180 km/h it is fifty metres away after one second, while the attenuation on the bench ends at twelve. After that, complete silence. This is what we ran into in the project: the multi-position sound stood still.

---

## The fix: send the points ourselves

If the points have to move, let's move them. The recipe has two steps:

1. Switch off `AkGameObj` on this object, so that it does not overwrite the points with its single position.
2. Send all three points to Wwise again every frame.

The idea in that VR project was the same: the points were sent again on the move. Below is a short version that I wrote for the bench:

```csharp
[DefaultExecutionOrder(-25)]   // the order of the integration itself, explained below
public class MovingPoints : MonoBehaviour
{
    public string PlayEvent;
    public Transform[] Points;
    private AkPositionArray _array;

    private void OnEnable()
    {
        // The integration adds AkGameObj with the first event. We add it ourselves and switch it off at once
        if (!TryGetComponent(out AkGameObj single)) single = gameObject.AddComponent<AkGameObj>();
        single.Register();
        single.enabled = false;

        _array = new AkPositionArray((uint)Points.Length);
        Send();
        AkSoundEngine.PostEvent(PlayEvent, gameObject);
    }

    private void Update() => Send();

    private void OnDisable()
    {
        AkSoundEngine.StopAll(gameObject);
        _array.Dispose();
    }

    private void Send()
    {
        _array.Reset();   // one buffer for the whole life
        foreach (Transform p in Points) _array.Add(p.position, p.forward, p.up);
        AkSoundEngine.SetMultiplePositions(gameObject, _array, (ushort)_array.Count,
            AkMultiPositionType.MultiPositionType_MultiDirections);
    }
}
```

The check is simple: compare a recording at 180 km/h with one made in a parked car. The levels in both ears matched to a tenth of a decibel. For the driver's ears the car no longer moves.

---

## FixedUpdate or Update

You can also send the points from `FixedUpdate`. A car is physics, so that is the natural place to reach for. Ours was a racing game, and the points had to be updated all the time. I no longer remember the details, but the commit history shows it: first there was `FixedUpdate`, then we replaced it with `Update`.

By default `FixedUpdate` runs 50 times a second, while a headset shows 72, 90 or 120 frames. The head is updated every frame, the speakers less often: they fall behind, then catch up. At 180 km/h the lag gets close to a metre, so the right speaker manages to visit the back seat and return.

It sounds scary, but here is what the measurement showed:

![Chart: up to 108 km/h the balance swings by 0.4 dB, at 180 km/h by 1.4 dB, at 288 km/h by 3.5 dB. When sent every frame, zero](../images/wwise-car-music-update-rate-en.png)

This was measured at 90 frames per second, and each speaker already has its own part there (more on that below; while all points play the same mix, there is almost no swing). Up to about a hundred kilometres per hour the balance wanders by 0.4 dB, and in music hardly anyone will notice. At 180 it is 1.4 dB, at 288 it is 3.5 dB, and going by the numbers the stereo image should wobble. At 72 frames the swing is a bit stronger: 1.9 and 4.6 dB. For city driving this is harmless, but for racing games and planes send the points in `Update`. It is a one-word change in the code, so it is easier to always do it.

---

## The moment inside the frame matters

The code above already has the right order. In the first version of the bench the points went out in the same `Update`, but after the car had moved (order 100), and that exposed one more trap: the points are sent every frame, there should be no lag, and yet at speed the balance of the left speaker is not what it is in a parked car.

The order turned out to be the reason. The Wwise integration sends the listener position at the very start of the frame: `AkGameObj`, which does it, has execution order -25, while ordinary scripts have 0 (the lower the number, the earlier it runs). Then the car moves: on the bench an ordinary script moves it in `Update`. And only after that, when everything has already shifted, the points go out. So in Wwise the head is in the old place and the speakers are in the new one.

![Order inside a frame: if the points are sent after the movement, the speakers get one frame ahead of the head](../images/wwise-car-music-frame-order-en.png)

One frame at 180 km/h and 90 frames per second is 56 centimetres. The speakers move half a metre ahead of the driver and stay there for the whole ride, and the balance of the left one shifts by 2.4 dB. That is more noticeable than the lag from the previous section: the speakers are slightly in front of the driver, so when they lag they pass by the ears, and when they run ahead they come together in front of the face.

One line cures it: give the script the same order, `[DefaultExecutionOrder(-25)]`. Yes, both positions are now one frame old. But they are equally old, and the ear only hears the difference between them.

---

## A separate part for each speaker

The points travel now, but they all still play the same thing: the whole mix. The left part sounds on the left, on the right and in the back, so the difference between the ears is less than a decibel. Three speakers, and the stereo is almost gone.

Besides coordinates, a point has a **channel mask**: the list of the file's channels that it plays. `AkAmbient` does not have this setting, so it is easy to walk past. We did, although judging by the project archive, the 2021 integration already had a class for masks. We make one file with three channels (left, right, centre) and hand them out:

- the left speaker plays only the left channel;
- the right one plays only the right channel;
- the sub in the back plays the centre channel, where I put the kick and the bass.

One thing changes in the code: the same `SetMultiplePositions` function gets an array where every point has a mask next to its position. In the component from the archive you pick the channels of each speaker in the inspector.

The difference between the ears grew from 0.8 to 11 dB. One event, one voice. The recording matched the version with three events completely, with no difference even at -120 dB. So it sounds the same, and we got two voices back.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/02-own-channel-per-speaker-en.webp" src="/media/02-own-channel-per-speaker-en.mp4"></video><figcaption>Own channel for each speaker, 180 km/h. The head keeps turning, and the balance follows it (12 s, with sound).</figcaption></figure>

And the randomization fixed itself. A fragment is now a three-channel file, and the random container picks it once for all three speakers: 60 matches out of 60. No callbacks or RTPC needed for that any more.

The trick is not new. The [Wwise SDK documentation](https://www.audiokinetic.com/en/library/edge/?source=SDK&id=soundengine_3dpositions.html) describes almost our case: a car whose stereo music plays from its own speakers. Infinity Nikki spread the music across a theatre stage in a similar way, and the [Audiokinetic blog](https://www.audiokinetic.com/en/community/blog/infinity-nikki/) has a write-up. Sending the points on the move is still up to you, though.

---

## Three traps along the way

**The channel array in Unity.** The integration has a ready class for masks, `AkChannelEmitterArray`. In version 2023.1.4 it did not work for me: with three points Wwise returned `AK_InvalidParameter`, and there was silence in the headphones.

I went to look. The class writes 52 bytes per point, while the engine expects 56, because the structure is aligned in memory. The first point is read correctly, the second one already starts in the wrong place, and the rest is garbage. In the component from the archive I fill the buffer myself, with the right stride. I have not checked other versions of the integration: if your masks give you silence, look here first.

**The sub in the LFE channel.** It seems logical: a subwoofer means LFE. In headphones it will vanish completely. To Wwise headphones are an ordinary stereo output, and the LFE channel is dropped in a stereo downmix. The measurement confirmed it: in the centre channel the sub is there, in LFE it is digital silence.

So put the bass part into the centre channel.

**Panning for desktop speakers.** On a PC the integration, both in Unity and in Unreal, computes panning for ordinary speakers by default. In headphones the left part then goes almost entirely into the left ear: a difference of 19 dB instead of 11. In Unity you switch it with `AkSoundEngine.SetPanningRule`, in Unreal with `Set Panning Rule`. All the other measurements in this article were made in headphone mode.

---

## The same thing in Unreal

In Unreal the story is the same, only without a ready-made mode: there is no Large Mode at all, and when asked about it Audiokinetic [answers](https://www.audiokinetic.com/qa/12542/there-akambient-large-mode-unreal-there-unity-integration): call `Set Multiple Positions` in Blueprint. For points with their own channels there is a neighbouring function, `Set Multiple Channel Mask Emitter Positions`.

Here it is `AkComponent` that wipes the points: it sends its single position every time the actor moves. In Unity we switched such a component off. Here the event plays on that very component, so it stays, and the points have to be sent after it: every frame and always after the movement.

I tested this in UE 5.3: the same speakers, the same 180 km/h. The table shows the left part and its level in each ear:

| How the points are sent | Left ear | Right ear | Difference | What came out |
|---|---|---|---|---|
| The car is parked | -12.4 dB | -23.3 dB | 10.9 dB | this is how it should sound |
| Once, at the start | -17.4 dB | -28.2 dB | 10.8 dB | the points are wiped |
| Every frame, but before the movement | -17.4 dB | -28.2 dB | 10.8 dB | the points are wiped |
| Every frame, after the movement | -13.1 dB | -20.4 dB | 7.3 dB | the points are intact but ran ahead |
| The same, plus the listener at the end of the frame | -12.4 dB | -23.3 dB | 10.9 dB | same as in the parked car |

In rows two and three the difference between the ears is almost right, everything is just 5 dB quieter: in this measurement the head looks straight ahead. A head turn would give away the missing speakers, as it did in Unity (I did not record one in Unreal).

Row four looks nearly done, but the difference between the ears dropped by 3.6 dB. This is the same trap with the order inside the frame. The integration updates the listener in the middle of the frame, and the camera moves to its new place closer to the end. For Wwise the head is always one frame in the past, and at 60 frames per second that is already 83 centimetres.

In Unity we adjusted the speakers to the head. Here the opposite is easier: move the listener to the end of the frame, after the camera. The listener in Unreal is an `AkComponent` too, the integration creates it by itself, and all you have to do is get hold of it:

```cpp
UAkComponent* Listener = FAkAudioDevice::Get()->GetSpatialAudioListener();
Listener->SetTickGroup(TG_PostUpdateWork);
```

Judging by the integration code, it is the listener itself that lags. That means any sound travelling together with the camera runs ahead (I only measured the speakers). These lines affect the whole game. In the component from the archive they are on by default, with a checkbox next to them to turn it off.

And one last thing, units. Unreal counts in centimetres. If your attenuations in Wwise are drawn in metres, set `Attenuation Scaling Factor` to 100. Otherwise ten metres of audibility turn into ten centimetres, and the music disappears.

---

## What to choose

| | Three events | One event and points with masks |
|---|---|---|
| Voices per car | 3 | 1 |
| Randomization of fragments | every speaker on its own, a shared one is up to your code | one for all |
| Code | almost none for movement; callbacks, an RTPC and switches for shared randomization | a component that moves the points |
| Own volume, bus or effect for a speaker | yes | no, everything is shared |
| File preparation | three mono files | one three-channel file |

The second-to-last row is a good reason to stay with three events. If the player has a separate bass control in the stereo menu, or the sub goes through its own bus with distortion, a single voice will not give you that: its channels leave together.

In all other cases I would start with one event. The trick works wherever one sound comes from several places and the whole construction moves: an aircraft cockpit, a train, a boat with engines on both sides, a platform with speakers at a concert.

The order in which I would do it:

1. Mix the music into a three-channel file: left, right, and centre for the bass.
2. Build an ordinary sound in Wwise with 3D positioning and attenuation. If you need random fragments, use a random container with the same kind of three-channel files.
3. Put the component from the archive on a separate empty object inside the car, set the event, the speakers and the channel of each. It has to be a separate object: the points apply to every sound of the object, and the car's engine would start playing from the speakers too.
4. Get up to speed and turn your head. The music should stay in the car.

What I have not tested:

- sound through HRTF and the spatial plugins of headsets: the measurements use the ordinary Wwise panning for headphones;
- a physics-driven car: on the bench a script moves it in `Update`, while a `Rigidbody` moves before that, so the order inside the frame is different there;
- other versions: the bench is built with Wwise 2023.1, Unity 2022.3 and UE 5.3 on Windows;
- diffraction from Spatial Audio. According to the documentation, a sound with it is always treated as `MultiDirections`, whatever you choose.

The components for Unity and Unreal, the demo scene, the Wwise project with ready banks and the measuring program are in the [archive](https://boosty.to/silentcorner/posts/a0ef74a7-4020-4352-9bfe-3ff26ce406fe?utm_source=article&utm_medium=cta&utm_campaign=wwise-multiposition-car-music-en&utm_content=footer), and the README explains step by step how to run them. And if you handle music in a moving object differently, tell me in the comments, I would love to compare notes.

---

## Sources

- [Wwise SDK - 3D positions, several positions for one game object](https://www.audiokinetic.com/en/library/edge/?source=SDK&id=soundengine_3dpositions.html)
- [Audiokinetic Q&A - is there a Large Mode in Unreal](https://www.audiokinetic.com/qa/12542/there-akambient-large-mode-unreal-there-unity-integration)
- [Audiokinetic blog - spatial music of the theatre in Infinity Nikki](https://www.audiokinetic.com/en/community/blog/infinity-nikki/)
