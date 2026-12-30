---
title: "FMOD User Properties: Reading Event Data in Unity and Unreal"
description: "FMOD User Properties: how to set event properties in FMOD Studio and read them in Unity (C#) and Unreal Engine (C++ and Blueprint). Types, limits, code."
lang: "en"
key: "fmod-user-properties"
date: "2026-12-29"
topic: "fmod"
tool: "fmod-user-properties"
---

Hi everyone. Every sound in a game carries data that makes no sound itself. A music track has a tempo and a key. A voice-over event belongs to a unit. And the hum of a generator behind a wall has a price: how many occlusion rays you are willing to spend on it.

Usually all of this lives in a separate table in the engine, and that table has to be kept in sync with the FMOD project by hand. It always breaks the same way:

- the composer changed the tempo, and the rhythm mechanic still counts with the old number;
- a new unit with voice lines was added, and a programmer has to add it to the "unit ID - event" table;
- an important sound needs nine occlusion rays, a background one needs two, and the setting lives in code where the sound designer never goes (and rightly so).

The simplest option that comes to mind is to store these numbers and strings right on the event. FMOD Studio has **User Properties** for that: you set them in the editor, they get built into the bank, and the game reads them with one call. It is a small feature, the manual gives it half a page, and it is easy to walk past. Below I show how to add properties, how to read them in Unity and Unreal Engine, what real projects hang on them, and where they let you down.

To avoid retelling the documentation I built a test bench: an FMOD Studio 2.03.09 project with nine events, a demo scene in Unity 6 and a UE 5.5 project. The screenshots and numbers in this article come from it, and the whole bench is in the archive attached to the [Boosty post](https://boosty.to/silentcorner?utm_source=article&utm_medium=cta&utm_campaign=fmod-user-properties-unity-ue-en&utm_content=intro), so you can open it and poke around. Along the way the bench caught me making mistakes a couple of times, and I will tell you about those too.

---

## What are User Properties in FMOD Studio?

**In short:** User Properties are name-value pairs that a sound designer attaches to an event by hand in FMOD Studio. The value is a number or a string. At build time the properties are written into the bank, and the game reads them through `EventDescription`. They do not change the sound: you cannot automate, modulate or rewrite them at runtime.

The FMOD Studio manual glossary sums them up in one sentence: custom variables created for events. The details are in the [User Properties section (16.12)](https://www.fmod.com/docs/2.03/studio/advanced-topics.html#user-properties).

To keep them apart from their neighbours:

- A **User Parameter** drives the sound and changes from the game at runtime. A User Property is a constant the game only reads.
- **Built-in event properties** (Cooldown, Max Instances, priority) are settings of the event itself. `getUserProperty` does not read them, although people on the FMOD forum do try ([an example with Cooldown](https://qa.fmod.com/t/obtaining-default-cooldown-property-values-in-ue4/17931)).
- **Tags and Notes** never reach the bank at all. No API can read them from the game.

In FMOD 2.03 only events have User Properties; buses do not. FMOD 2.04.01 (December 2026) added them to banks as well: the [revision history](https://www.fmod.com/docs/2.04/studio/welcome-to-fmod-studio-revision-history.html) says "Extended user properties to banks", and they are read through `Studio::Bank::getUserProperty`.

---

## How do you add a User Property to an event?

**In short:** select the event in the Event Editor browser and look at the panel below the event list: Tags, User Properties and Notes sit there side by side. Click the empty cell in the User Properties row, type a name, press Enter and type a value. FMOD Studio picks the type itself: a number like `128` or `0.8` becomes a float, any other text becomes a string.

![The panel below the events browser in FMOD Studio 2.03.09: five User Properties on the NightRun event](../images/fmod-user-properties-studio-panel.png)

The manual calls this place the overview pane, and from the text it is easy to assume the right-hand Overview panel. I assumed exactly that until I opened Studio: in 2.03.09 the block sits at the bottom left, under the events browser. So look there.

Step by step:

1. Open the Event Editor and select an event in the browser on the left.
2. Find the User Properties row in the panel below the browser.
3. Click the empty cell at the end of the row; it is ready for input.
4. Type the property name, for example `bpm`, and press Enter.
5. Type the value, for example `128`.
6. Rebuild the banks (Build). Until then the game will not see the new property.

Rules from the manual:

- a name is unique within an event;
- a value is a string or a float;
- no limit on the number of properties or string length is documented.

About names the manual says "a string of letters and/or numbers". In practice an underscore works too: the whole demo project is built on names like `beats_per_bar` and `voice_prefix`, and in 2.03.09 they build into the bank and read back from the game just fine.

Agree on letter case in your team right away. Name lookup in FMOD is case-sensitive (numbers below), so `BPM` and `bpm` are different properties to it. I would pick one style for the whole project: lower case with underscores.

If you have hundreds of events, properties can be set by an FMOD Studio script. The scripting API reference does not cover this, but in 2.03.09 the following code works - the demo project was filled with it:

```javascript
var property = studio.project.create("UserProperty");
property.key = "bpm";
property.value = 128;
event.relationships.userProperties.add(property);
```

---

## What data belongs in User Properties?

**In short:** anything that describes the event as a whole and does not change during play. The tempo and key of a music track, the link between a voice-over event and a unit in the game database, per-sound settings for engine systems, service flags. Data tied to a moment in time does not belong here. Neither do values that change in the game: parameters exist for those.

A simple test before adding a property: could the same thing be passed as a parameter or asked from the engine? If so, you do not need a property. A typical miss: storing how loud an impact is for the AI. The game gets that number through a parameter just fine, and there is no reason to build a property for it.

Below are three scenarios that pass this test. The archive has code and a demo scene for each.

### Music track passport

Properties `bpm`, `beats_per_bar`, `key`, `title`, `artist`. Tempo from FMOD tempo markers arrives only in the beat callback, that is, once the track is already playing. But you need to place rhythm targets or show a "now playing" banner before the first beat. FMOD staff recommend exactly this route on the forum:

> Parameters are not the appropriate tool for this task. Instead, we recommend using user properties... They're perfect for storing the BPMs of your music events.
>
> joseph, FMOD, [FMOD forum, 2024](https://qa.fmod.com/t/are-you-able-to-set-a-parameters-default-per-event/22035)

In the demo the on-screen metronome is computed from `bpm` and `beats_per_bar`, with no track callbacks. When the track switches from 128 BPM in 4/4 to 90 BPM in 3/4, there are three dots and they blink more slowly.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/fmod-user-properties-music-en.webp" src="/media/fmod-user-properties-music-en.mp4"></video><figcaption>Track passport - the metronome is computed from bpm and beats_per_bar, the second track brings other numbers (19 s, with sound).</figcaption></figure>

### Unit voice-over through a programmer instrument

In a project with dozens of units and thousands of lines per language, nobody in their right mind creates an event per line. The lines live in an audio table, and each unit gets one container event with a programmer instrument: the game picks the line key and plugs in the sound. The remaining question is how the game knows which event belongs to which unit.

The answer is User Properties on the container event:

- `unit_id` - the unit's ID in the game database;
- `voice_group` - the voice group (`unit`, `herald`); it decides who may interrupt whom;
- `voice_prefix` - the beginning of the key in the audio table.

A line key is built as `<voice_prefix>_<action>_<number>`, for example `knight_move_02`. At startup the game walks the loaded banks, reads `unit_id` from every event and builds a "unit ID - event" catalogue. Game code only has to call `Say(101, "move", position)`. How many lines exist for an action does not need to be stored in properties: the game asks the audio table itself through `getSoundInfo`, trying keys `_01`, `_02` and so on until the first miss.

What you get: a new unit with voice lines appears in the game with no code or table edits. The sound designer creates an event, sets its `unit_id`, drops the files into the audio table folder, and no programmer has to be pulled in.

I ran a similar setup on a commercial project with a large roster of units. I cannot show that data, so the demo has its own cast: a knight, an archer and a herald.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/fmod-user-properties-voice-en.webp" src="/media/fmod-user-properties-voice-en.mp4"></video><figcaption>Unit voice lines - the catalogue built from User Properties, a dropped line, and the herald who interrupts (13 s, with sound).</figcaption></figure>

![Unity demo: the voice catalogue is built from User Properties, the knight speaks a line from the audio table](../images/fmod-user-properties-unity-voice-en.png)

The second frame shows `voice_group` at work. The archer tried to speak while the knight was talking, and his line was dropped: units do not interrupt each other. The herald from the `herald` group interrupted the knight.

![Unity demo: the archer's line is dropped, the herald interrupts the units](../images/fmod-user-properties-unity-herald-en.png)

### Per-event occlusion settings

This scenario is not mine. I picked it up from Nikolaj de Haan: in a [post about Men in Black: Most Wanted](https://www.linkedin.com/posts/nikolaj-de-haan-ba5b482a9_fmods-user-properties-is-a-small-but-powerful-share-7437419846058979328-PqCf/) he described how User Properties drove their occlusion system. There is one system for the whole game, and it behaves differently for different sounds. Their properties:

- `UseOcclusion` - the event takes part in occlusion; an FMOD Studio script adds and removes the flag when banks are built, based on automation on the `Occlusion` parameter;
- `RAD` - the radius of the disc the rays are fired from;
- `ENV` - fewer rays for less important environmental sounds;
- `HGT` - a height offset for the ray origin;
- `OLS` - an override for the default occlusion lerp speed.

This shows nicely how a property differs from a parameter. A parameter carries a value from the game to the sound: "the sound is 0.6 occluded". A property carries a setting from the sound to the game: "to work out my occlusion, fire nine rays from a disc one and a half metres in radius". The engine needs these numbers before the first raycast, and they do not change.

The demo uses this set:

- `use_occlusion` - set by a script on every event that has an `Occlusion` parameter;
- `occ_rays` - the number of rays;
- `occ_radius` - the radius of the disc around the source, in metres;
- `occ_height` - how far the disc is lifted above the source point, in metres;
- `occ_lerp` - the smoothing speed of the value.

The generator has 9 rays and a 1.5 m radius: the wall covers it gradually, and the sound fades smoothly. The drip is fine with two rays and a 0.3 m radius. The wind has no `Occlusion` parameter, the script did not set the flag, and not a single raycast is spent on it. There is no point computing occlusion for a sound that does not get muffled behind a wall.

Rays from the source to the listener are nothing new. In my [wind plugin for UE 5.5](/articles/windfield-ue5-geometry-wind/) I probe geometry with eight rays in exactly the same way, only there they look for the wall the listener is hiding behind.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/fmod-user-properties-occlusion-en.webp" src="/media/fmod-user-properties-occlusion-en.mp4"></video><figcaption>The same wall at the same speed - the generator with 9 rays fades gradually, the drip with 2 rays cuts out almost at once (23 s, with sound).</figcaption></figure>

![Unity demo: the wall blocks 6 of the 9 generator rays, Occlusion 0.67, the drip is silent at this point](../images/fmod-user-properties-unity-occlusion-en.png)

A few more uses from community practice:

- a string property `caption` holding subtitle text on the event, suggested by FMOD staff back in 2014 ([thread](https://qa.fmod.com/t/caption-support/11761));
- a manual copy of Max Instances, because the real value cannot be read from the API ([thread](https://qa.fmod.com/t/obtaining-max-instances-of-an-event/13645));
- the length of a loop region, filled in by a script ([thread](https://qa.fmod.com/t/script-to-extract-loop-length/21747));
- a comma-separated list of audio table keys ([thread](https://qa.fmod.com/t/localization-approaches/24555)).

---

## How do you read a User Property in Unity?

**In short:** get the `EventDescription` through `RuntimeManager.GetEventDescription(eventReference)` and call `getUserProperty(name, out USER_PROPERTY)`. Always check the `type` field before reading the value: on a type mismatch `floatValue()` and `intValue()` silently return `-1`, and `stringValue()` returns an empty string. There is no error, and the wrong value quietly flows into game logic.

The minimal version:

```csharp
using FMODUnity;

FMOD.Studio.EventDescription description = RuntimeManager.GetEventDescription(musicEvent);

FMOD.Studio.USER_PROPERTY property;
if (description.getUserProperty("bpm", out property) == FMOD.RESULT.OK
    && property.type == FMOD.Studio.USER_PROPERTY_TYPE.FLOAT)
{
    float bpm = property.floatValue();
}
```

Three details the documentation does not show:

- The API reference shows the `USER_PROPERTY` struct with public fields `intvalue` and `stringvalue`. In the real wrapper, [fmod_studio.cs](https://github.com/fmod/fmod-for-unity/blob/2.03/Assets/Plugins/FMOD/src/fmod_studio.cs), the union is private and the value is only available through `floatValue()`, `stringValue()`, `intValue()` and `boolValue()`.
- `RuntimeManager.GetEventDescription` throws `EventNotFoundException` if the bank with the event is not loaded yet.
- `stringValue()` creates a new managed string on every call. Do not read it that way in `Update`.

That is why the archive has a `FmodUserProps` helper: it walks an event's properties once through `getUserPropertyCount` and `getUserPropertyByIndex`, puts them in a dictionary and answers from the cache afterwards. It compares names case-insensitively, so `BPM` instead of `bpm` does not turn into "no such property". The core looks like this:

```csharp
int count;
description.getUserPropertyCount(out count);

for (int i = 0; i < count; i++)
{
    FMOD.Studio.USER_PROPERTY raw;
    if (description.getUserPropertyByIndex(i, out raw) != FMOD.RESULT.OK)
    {
        continue;
    }

    string name = raw.name; // StringWrapper -> string

    switch (raw.type)
    {
        case FMOD.Studio.USER_PROPERTY_TYPE.FLOAT:
            props[name] = new UserProp(raw.floatValue());
            break;
        case FMOD.Studio.USER_PROPERTY_TYPE.STRING:
            props[name] = new UserProp(raw.stringValue());
            break;
    }
}
```

And usage comes down to one line per property:

```csharp
float bpm = FmodUserProps.GetFloat(music, "bpm", 120f);
int beatsPerBar = FmodUserProps.GetInt(music, "beats_per_bar", 4);
string title = FmodUserProps.GetString(music, "title", "Untitled");
int unitId = FmodUserProps.GetInt(voiceEvent, "unit_id", 0);
bool occluded = FmodUserProps.GetBool(ambience, "use_occlusion", false);
```

The helper is meant for the Unity main thread: the cache inside is a plain dictionary with no locks.

The Unity editor does not show the properties. For the inspector the integration caches the path, GUID, banks, parameters and length of an event, and User Properties are not on that list. How to bring them back into the editor is covered in the debugging section.

---

## How do you read a User Property in Unreal Engine?

**In short:** out of the box, User Properties in Unreal Engine can only be read from C++. The FMOD integration has no Blueprint node for them. You take `IFMODStudioModule::Get().GetEventDescription(Event)` and call `getUserProperty` on the resulting `FMOD::Studio::EventDescription`. To read properties from Blueprint you need a small `UBlueprintFunctionLibrary` of your own with four nodes - it is in the archive.

FMOD staff confirmed that the node is missing:

> The Event Description, which includes the user properties of the event, hasn't been exposed to Blueprints yet. If you need user properties then you will need to use C++.
>
> richard_simms, FMOD, [FMOD forum, 2021](https://qa.fmod.com/t/fmod-user-properties-in-ue4-bp/17547)

Nothing has changed in the 2.03 integration sources for UE 5.5: `FMODBlueprintStatics.h` and `FMODAudioComponent.h` do not mention user properties.

Reading from C++:

```cpp
#include "FMODEvent.h"
#include "FMODStudioModule.h"
#include "fmod_studio.hpp"

bool ReadBpm(const UFMODEvent* Event, float& OutBpm)
{
    FMOD::Studio::EventDescription* Description =
        IFMODStudioModule::Get().GetEventDescription(Event, EFMODSystemContext::Max);
    if (Description == nullptr)
    {
        return false;
    }

    FMOD_STUDIO_USER_PROPERTY Property;
    if (Description->getUserProperty("bpm", &Property) != FMOD_OK
        || Property.type != FMOD_STUDIO_USER_PROPERTY_TYPE_FLOAT)
    {
        return false;
    }

    OutBpm = Property.floatvalue;
    return true;
}
```

What to watch for:

- Add `"FMODStudio"` to the dependencies in your module's `Build.cs`.
- `EFMODSystemContext::Max` means "pick for me": in the game and in PIE it uses the runtime system, in the editor the auditioning system. The plugin does the same in `UFMODEvent::GetParameterDescriptions`.
- `GetEventDescription` can return `nullptr`; the check is mandatory.
- In C++ the value sits in a union. Read only the field that matches `type`.
- `name` and `stringvalue` are `const char*` in FMOD's memory. Copy them into an `FString` with `UTF8_TO_TCHAR` right away and do not keep the pointer (the documentation does not say how long it lives).

The library in the archive gives you four Blueprint nodes:

- `Get FMOD User Property (Float)`;
- `Get FMOD User Property (String)`;
- `Get FMOD User Property (Bool)`;
- `Get FMOD User Properties` - all properties of an event as a `TMap<FString, FString>`.

I built the library in a UE 5.5 project with the FMOD 2.04.00 plugin and put the result on screen. The banks are the same as in the Unity demo, built in FMOD Studio 2.03.09:

![UE 5.5 demo: music, unit voice and occlusion properties read from the banks by the Blueprint library, the NightRun track is playing](../images/fmod-user-properties-ue-hud.png)

In the demo this is the screen after Play: keys `1` and `2` start a track and the metronome next to it is computed from `bpm` and `beats_per_bar`, `G` and `H` switch the generator and the drip on, `Tab` shows the edge cases. The README walks through assembling the project from the archive step by step.

A small pitfall from that run. At first every property came back as "not found". It turned out I was launching the game with the `-nosound` flag, and in response the FMOD plugin disables its runtime entirely: the log shows `Disabling FMOD Runtime`, banks are not loaded, and `GetEventDescription` returns `nullptr`. For automated tests without sound, drop `-nosound` and set `OutputType=TYPE_NOSOUND` in the plugin settings: the runtime stays on. On a dedicated server and in commandlets this will not work, because there the plugin disables the runtime by itself, flag or no flag. If a server needs the properties, export them to a table ahead of time, for example with `bank_lint.py --dump`.

A nice touch Unity lacks: the UE editor shows the properties. Open an event asset, and at the bottom there is an Event User Properties section with all the values. You cannot edit them there, only look.

Do not confuse this with the `Get Property` node on `FMODAudioComponent`. It reads built-in instance properties (minimum and maximum distance, channel priority) and has nothing to do with User Properties.

---

## Why does a number arrive as a float and true as a string?

**In short:** the User Properties API declares four types: `INTEGER`, `BOOLEAN`, `FLOAT`, `STRING`, but the FMOD Studio editor creates only two. Any numeric value becomes `FLOAT`, everything else becomes `STRING`. A typed `true` reaches the game as a string, and `4` as the number `4.0`. Integers and flags are yours to convert in game code.

This editor limitation was confirmed on the forum: you cannot set a type other than `FLOAT` and `STRING` in the FMOD Studio interface, you have to cast yourself ([thread on types](https://qa.fmod.com/t/realizing-user-property-types/12838)).

I checked it on banks from 2.03.09: wrote edge-case values with a script (some of them on a separate `TypeProbe` event) and read them back directly through the Studio API:

| Written to the property | What came out of the bank |
|---|---|
| `128` | `FLOAT` 128.0 |
| `-3.5` | `FLOAT` -3.5 |
| `0042` | `FLOAT` 42.0, leading zeros lost |
| `true` | `STRING` "true" |
| `12abc` | `STRING` "12abc" |

Hence the pitfall that is easiest to hit in Unity. You type `beats_per_bar = 4`, read it with `intValue()` and get `-1`. The property exists, the call returned `OK`, but its type is `FLOAT`, and the wrapper handed back a placeholder value.

How to live with it:

| What you need | What to type in FMOD Studio | How to read it |
|---|---|---|
| Fractional number | `0.8` | `floatValue()` |
| Integer | `4` | `floatValue()` and rounding |
| Flag | `1` or `0` | `floatValue()` and a comparison with zero |
| String | `knight` | `stringValue()` |
| List | `a, b, c` | `stringValue()` and `Split(',')` |
| Identifier made of digits | `id0042` (with a letter) | `stringValue()` |

In the helper from the archive this is tucked away in `GetInt`, `GetBool` and `GetList`.

---

## When are properties available, and do you need sample data?

**In short:** User Properties are available as soon as the bank containing the event is loaded: they are part of the bank metadata. You do not need to load sample data or start the event. On the demo banks every property reads with the sample loading state at `UNLOADED`. So you can read a track's tempo long before it starts playing.

The [Studio API guide](https://www.fmod.com/docs/2.03/api/studio-guide.html) says that loading a bank loads all of its metadata, while samples are loaded separately.

What the bank check through Studio API 2.03.13 and 2.04.00 showed:

- **Names are case-sensitive.** `getUserProperty("bpm")` returns `OK`, while `"BPM"` and `"Bpm"` return an error.
- **The error code for a missing property** is `FMOD_ERR_EVENT_NOTFOUND` (74), the same as for an event that was not found. In a log they are easy to mix up.
- **Index order does not match input order.** In the bank numbers come first, then strings. Do not rely on a property's index, only on its name.
- **Banks from 2.03.09 load in the 2.04.00 runtime.** The check output on both versions matched line for line.

What follows in practice:

- Read properties after the banks are loaded. In Unity an early call ends with `EventNotFoundException`, in UE with a null pointer.
- The strings bank is only needed to find an event by path. If you go through `EventReference` in Unity or `UFMODEvent` in UE, the lookup is by GUID.
- Properties are shared by all instances of an event. An `EventInstance` has no set of its own; from an instance you go to the description through `getDescription`.
- Reset the cache after reloading banks. The helper has `FmodUserProps.ClearCache()` for that.

The documentation says nothing about the lifetime of strings in C++. I assume the pointer lives as long as the bank is loaded and copy the value right after reading.

---

## What else can you hang on User Properties?

**In short:** any trait that tells the engine to treat an event in a special way. In open-source code and studio documentation, properties switch on a delay for distant sounds, collect labels for a sound radar, pick the quad version of an ambience, exclude events from pause and combine them into groups. A property works as a switch for an engine subsystem on a specific event.

Real examples from other people's projects:

- **Dagor Engine (War Thunder, Enlisted)**, [open-source sound system code](https://github.com/GaijinEntertainment/DagorEngine/blob/main/prog/gameLibs/soundSystem/attributes.cpp):
  - `dstdel` - a "delayable" event: a distant 3D sound starts with a delay equal to the time it would take to reach the listener;
  - `vlbl` - a visual label: the engine exposes a list of playing sounds with position and radius, the basis for a sound radar and debug drawing.
- **Mount & Blade II: Bannerlord**, [modding documentation](https://moddocs.bannerlord.com/audio-modding/audio-modding-event-setup/):
  - `isQuad` - pick the quad version of an ambience instead of stereo;
  - `Pausable` - whether the event takes part in the pause system;
  - `priorityMultiplier` - a multiplier in their own priority system;
  - `battle_ambient_group_id` - a battle ambience group for collective control.
- **Men in Black: Most Wanted** - per-event occlusion settings from Nikolaj de Haan's post: `UseOcclusion`, `RAD`, `ENV`, `HGT`, `OLS`. This case is covered above as a separate scenario.
- **The old FMOD integration for UE4 (1.x)**: `Ambient` connected an event to the engine's ambient zones ([developer announcement on the forum](https://qa.fmod.com/t/occlusion-filters/11856)), and `Occlusion = 1` enabled volume and filtering from the attenuation settings. Since 2.00 the same is done with parameters, but the trick is telling.
- **The "FMOD Studio script - game" channel**: a script computes something the runtime API lacks and writes it into a property. FMOD staff suggested passing the order of audio tracks this way, so the game can meter each of them ([thread](https://qa.fmod.com/t/how-can-i-get-each-tracks-volume-level/17440)).

The pattern is the same everywhere: the sound designer sets a flag in FMOD Studio, and game code turns on the right behaviour based on that flag. The programmer does not have to keep a separate list of "special" events.

My own ideas. I have not seen these in other projects:

- `haptic` and `haptic_gain` - the event itself triggers gamepad vibration with the right preset;
- `caption_sfx` - a subtitle key for non-speech sounds ("[explosion on the right]") in a mode for hard-of-hearing players;
- `licensed = 1` - streamer mode replaces or mutes licensed music;
- `shake` - camera shake amplitude scaled by distance;
- `deprecated = 1` and `replaced_by` - a warning in the log and a hint which event to move to;
- `budget_voices` - a per-event voice limit; the debug overlay highlights events that exceed it.

---

## How do you use User Properties in the editor and for debugging?

**In short:** properties are readable outside the game too. In the Unity editor you can get them in Edit Mode through FMOD's auditioning system, in UE through the same `GetEventDescription`. That is the basis for a window listing every property in the project, a viewport gizmo, a debug overlay and a bank check in CI without the engine. The code for this section is in the archive and was run on the demo project.

**Reading in Edit Mode (Unity).** At runtime the properties come from `RuntimeManager`; in the editor without Play Mode it does not exist. But the integration has a separate FMOD system for auditioning events: `EditorUtils.System`. A small editor script connects it to the helper:

```csharp
[InitializeOnLoad]
public static class FmodUserPropsEditorBridge
{
    static FmodUserPropsEditorBridge()
    {
        FmodUserProps.EditModeProvider = GetAll;
    }

    public static Dictionary<string, UserProp> GetAll(FMOD.GUID guid)
    {
        if (!EditorUtils.PreviewBanksLoaded)
        {
            EditorUtils.LoadPreviewBanks();
        }

        FMOD.Studio.EventDescription description;
        if (EditorUtils.System.getEventByID(guid, out description) != FMOD.RESULT.OK)
        {
            return Empty;
        }
        return FmodUserProps.Read(description);
    }
}
```

This is a shortened fragment; the full file is in the archive. Once it is in place, `FmodUserProps.GetFloat(...)` works in gizmos, `OnValidate` and custom inspectors.

**Occlusion settings gizmo.** The `OcclusionProbe` component reads its settings from the bank in Edit Mode as well, so the gizmo shows the zone the rays will be fired from before you run the game: a sphere of radius `occ_radius` at height `occ_height`. The sound designer changes `occ_radius` in FMOD Studio and rebuilds the bank - the gizmo in the scene updates by itself. On the demo banks, without Play Mode, the component read 9 rays and a 1.5 m radius for the generator, 2 rays and 0.3 m for the drip, and saw that occlusion is off for the wind. The numbers next to the gizmos in the shot below come from the bank, they are not stored anywhere in the scene.

![Unity editor without Play Mode: the OcclusionProbe gizmo shows the occlusion sphere and the numbers from the bank for the generator, the drip and the wind](../images/fmod-user-properties-unity-editor-gizmo.png)

The scene in the shot is built by the menu item `Silent Corner -> User Properties Demo -> Build Gizmo Scene` from the demo.

**User Properties Browser window.** Since the integration does not show properties in the inspector, a separate window does: an "event - properties" table across all banks, search, a "problems only" filter, and CSV export for localisation and game design. It opens from `Tools -> FMOD User Properties -> Browser`.

![The User Properties Browser window in the Unity editor: nine events of the demo project, their properties with types, and an error on the wind event](../images/fmod-user-properties-unity-editor-browser.png)

**Schema check.** The rules are an array at the top of the window script: events under `event:/Music/` must have numeric `bpm` and `beats_per_bar`, events under `event:/VO/` a numeric `unit_id` and string `voice_group` and `voice_prefix`, events under `event:/Ambience/` a numeric `occ_rays`. The check can be run from the command line, and on a violation Unity exits with code 1:

```bat
Unity.exe -batchmode -projectPath <project> -executeMethod SilentCorner.FmodUserProps.EditorTools.FmodUserPropsBrowser.BatchReport
```

On the demo project it found the wind event with no occlusion settings, the same one shown in red in the shot above:

```text
Events: 9, with user properties: 8, problems: 1
event:/Ambience/Wind: missing property 'occ_rays'
```

For the wind that is expected, but this is exactly how you find an event someone forgot to set up.

**Bank check without the engine.** The `bank_lint.py` script loads built banks through the FMOD Studio API from Python and checks the properties against a JSON schema. It needs neither Unity nor UE, only the `api` folder from FMOD Engine (two DLLs and a header with the version number), so it slots into CI right after the bank build. It also catches a name in the wrong case and forbidden values like `status = placeholder` that must not ship.

```bat
python Tools/bank_lint.py Demo/Banks/Desktop "<FMOD Engine>/api" Tools/user_props_schema.json
```

To see how it complains I fed it a deliberately wrong schema: the key `BPM` instead of `bpm`, `title` as a number, and a ban on `voice_group = herald`. The output on the demo banks:

```text
Events: 9, with user properties: 8, problems: 5
  event:/Music/NightRun: 'bpm' has different letter case, expected 'BPM' (FMOD name lookup is case-sensitive)
  event:/Music/NightRun: 'title' must be a number, the bank has the string "Night Run"
  event:/Music/SlowDawn: 'bpm' has different letter case, expected 'BPM' (FMOD name lookup is case-sensitive)
  event:/Music/SlowDawn: 'title' must be a number, the bank has the string "Slow Dawn"
  event:/VO/Herald: voice_group=herald is forbidden by the schema
exit code: 1
```

**Debug overlay.** The `FmodUserPropsDebugOverlay` component lists the playing events and appends each one's properties. The demo scene has a separate view for it (switch with `Tab`): events start and stop, lines appear and disappear.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/fmod-user-properties-overlay-en.webp" src="/media/fmod-user-properties-overlay-en.mp4"></video><figcaption>The debug overlay - the list of playing events and their properties follows the game (20 s, with sound).</figcaption></figure>

At the moment the herald interrupted the knight the overlay printed these lines:

```text
event:/Ambience/Drip       x1   occ_lerp=8   occ_radius=0.3   occ_rays=2   use_occlusion=1
event:/Ambience/Generator  x1   occ_height=0.5   occ_lerp=3   occ_radius=1.5   occ_rays=9   use_occlusion=1
event:/Music/NightRun      x1   beats_per_bar=4   bpm=128   artist=Silent Corner   key=Am   title=Night Run
event:/VO/Herald           x1   unit_id=900   voice_group=herald   voice_prefix=herald
event:/VO/Unit_Knight      x1   unit_id=101   voice_group=unit   voice_prefix=knight
```

The knight is still on the list: the overlay counts instances, and FMOD destroys a stopped instance on the next update.

This is a good home for service properties that have nothing to do with gameplay:

- `owner` - who is responsible for the sound;
- `status` - `wip`, `final` or `placeholder`;
- `ticket` - the task number in the tracker.

A tester hears a broken sound, presses F9 and sees whose it is and which task it lives in.

One warning: properties live in the banks and travel to players with them. Internal comments, people's names and tracker links will sit in a release build in plain view. Either do not write anything sensitive there, or strip service keys with a script before the release bank build.

---

## What to choose: User Properties, parameters, markers or an audio table?

**In short:** User Properties suit constants that describe the event as a whole and are needed before it starts. If a value changes during play, use a parameter. If the data is tied to a moment on the timeline, use markers and the beat callback. If the sound itself changes, as in localised dialogue, you need a programmer instrument with an audio table.

| Tool | When to use it | What it cannot do |
|---|---|---|
| User Properties | A per-event constant: BPM, unit ID, occlusion settings, flags | Change at runtime, differ between instances or sound variations |
| Parameters | A value changes in the game and affects the sound | Hold strings; a different default per event needs separate parameters |
| Markers and beat callback | An event at a specific moment of the track: section change, beat | Deliver data before the event starts |
| Programmer instrument + audio table | The audio file itself changes: voice lines, localisation | Hold metadata; the table only has the key to the sound |
| `setUserData` | Link a playing instance to a game object inside a callback | Be authored in FMOD Studio; it is a pure runtime pointer |
| JSON export by an FMOD Studio script | Lots of structured data, needed without loading banks | Update itself: the file has to be kept in sync with the build |

These tools combine well. For dialogue through an audio table the sound key comes from the game, while the unit ID and the voice group can live in the User Properties of the container event.

---

## What limitations will you run into?

**In short:** a User Property is set for the whole event, which means for every sound variation inside a multi-instrument at once. Values are typed by hand, and a typo in a name shows up only in the game. You cannot change a property without rebuilding the bank. Nested events have their own properties, which cannot be read through the parent event.

One by one:

- **One set of properties per event.** Sound variations inside a multi-instrument have no properties of their own. For voice-over that is exactly right: the properties describe the unit's container event, and the individual lines live in the audio table.
- **Manual input.** FMOD Studio accepts `bmp` instead of `bpm` without a question, and the game just as quietly takes the default value. On the FMOD forum a user called this approach an extra step with a lot more potential for human error ([localisation thread](https://qa.fmod.com/t/localization-approaches/24555)).
- **Read-only.** The [FMOD Studio manual](https://www.fmod.com/docs/2.03/studio/advanced-topics.html#user-properties) says it directly: properties cannot be automated or modulated, and cannot be changed at run time.
- **Nested events.** To find out which nested track is playing, you first get its GUID from the `FMOD_STUDIO_EVENT_CALLBACK_NESTED_TIMELINE_BEAT` callback and then read its own description ([thread](https://qa.fmod.com/t/user-properties-for-referenced-nested-events/22370)). That callback arrives on FMOD's thread, so the cached helper must not be called from it directly.
- **Bulk edits.** You can select several events and give them a common property: bulk editing of User Properties appeared in FMOD Studio 2.01.06 (a line in the revision history; I have not tried this route myself). When values differ per event or there are hundreds of events, a script is faster - and that is what FMOD staff recommend on the forum.
- **Players can see the properties.** A bank can be opened with third-party tools, so there should be no secrets in properties.

---

## How do you catch property typos before building banks?

**In short:** with FMOD Studio scripts. The scripting API exposes an event's properties as an `event.userProperties` array with `key` and `value` fields. The archive has two scripts: Dump User Properties prints every event with properties and a list of those missing required keys, and Sync Derived User Properties sets the properties that can be computed.

The core of the script:

```javascript
var events = studio.project.model.Event.findInstances();

events.forEach(function (event) {
    if (event.userProperties.length === 0) {
        return;
    }
    console.log(event.getPath());
    event.userProperties.forEach(function (userProperty) {
        console.log("    " + userProperty.key + " = " + userProperty.value);
    });
});
```

The check rules are a table at the top of the file: events under `event:/Music/` require `bpm` and `beats_per_bar`, events under `event:/VO/` require `unit_id`, `voice_group` and `voice_prefix`.

How to hook it up:

1. Create a `Scripts` folder in the root of the FMOD Studio project.
2. Put `DumpUserProperties.js` there.
3. Run Scripts > Reload.
4. Open the console through Window > Console.
5. Run Scripts > Dump User Properties.

I took the `key` and `value` fields from FMOD staff answers on the forum; the scripting API reference does not describe them.

The second script removes manual input where the value can be computed from the project itself. It sets `use_occlusion = 1` on events that have an `Occlusion` parameter and clears the flag from the rest.

On the demo project the first run made changes, and the second touched nothing:

```text
Sync Derived User Properties: 2 change(s)
  event:/Ambience/Drip: use_occlusion = 1
  event:/Ambience/Generator: use_occlusion = 1
Sync Derived User Properties: 0 change(s)
```

A find along the way: scripts from the `Scripts` folder also run in the command-line `fmodstudiocl.exe`, with no Studio window. I did not find this in the documentation; it only says that scripts are evaluated every time a project is loaded. The report above was produced exactly that way: the menu items were called by a small wrapper that fires on load. Dump User Properties ran there as well: 9 events, 8 with properties, all required keys in place. So the property check can run in CI in the same step as the bank build.

That gives three lines of defence: the FMOD Studio script catches the error at the sound designer's desk, `bank_lint.py` in CI after the bank build, and the Unity window at the programmer's desk in the editor.

---

## Where do you start in your own project?

**In short:** start with one kind of event whose data is already duplicated in the engine. Music is the easiest: there are two or three properties, and they are obvious. Add User Properties to the events, wire up the helper, remove the duplicate from the engine table. Once the naming scheme settles, add the FMOD Studio script check and move on to voice-over and occlusion settings.

The order I would do it in:

1. Write down the data that currently lives in the engine and describes an event as a whole.
2. Agree on property names and record them in one place.
3. Set the properties on five to ten events and rebuild the banks.
4. Wire up `FmodUserProps` in Unity or `UFMODUserPropsLibrary` in UE.
5. Replace reads from the engine table with property reads and set defaults.
6. Describe the schema in the check rules and put `bank_lint.py` after the bank build.

Three archives are attached: one for Unity, one for Unreal Engine and a separate one with the FMOD Studio project and its audio. The engine archives already contain prebuilt banks, so you need the third one only to change properties and rebuild the banks. What is inside:

- `Unity/FmodUserProps.cs` - the helper with a cache and reads for `float`, `int`, `bool`, strings and lists;
- `Unity/MusicTrackInfo.cs`, `UnitVoice.cs`, `OcclusionProbe.cs` - the three scenarios from the article;
- `Unity/FmodUserPropsDebugOverlay.cs` - the debug overlay;
- `Unity/Editor/` - Edit Mode reads and the User Properties Browser window;
- `Unreal/FMODUserPropsLibrary.h` and `.cpp` - the Blueprint library;
- `Studio/DumpUserProperties.js`, `SyncDerivedProperties.js` - the property check and automatic occlusion flag in FMOD Studio;
- `Tools/bank_lint.py` - the bank check without the engine;
- `Demo/` - the FMOD Studio project with nine events, prebuilt banks and the demo scene sources; the README walks through running the demo in Unity and UE step by step.

The same code is in an open repository on [GitHub](https://github.com/momnus/FmodUserProperties) under the MIT licence.

What it was tested on:

| Part | Where it ran | What came out |
|---|---|---|
| FMOD project | FMOD Studio 2.03.09 | 9 events, an audio table with 11 lines, properties created by script, banks built |
| Reading from banks | Studio API 2.03.13 and 2.04.00 | types, name case, error code, reads without sample data |
| Unity | Unity 6000.0.61f1, FMOD for Unity 2.03.09 | demo scene with voice-over and occlusion, Edit Mode reads, schema check, overlay |
| Unreal Engine | UE 5.5, FMOD for Unreal 2.04.00 | library build, in-game reads, the screenshot above |
| `bank_lint.py` | Python 3.13, Studio API 2.03.13 | found an event without a required property, a name in the wrong case and a forbidden value, exit code 1 |
| FMOD Studio scripts | `fmodstudiocl.exe` 2.03.09 | both scripts ran on the demo project, the Sync report is shown above |

I did not run anything under FMOD 2.02: the signatures are the same there, but that is a check against the sources. I called the script menu items from code at project load and did not click them in the Studio window. If something behaves differently in your version, let me know and I will fix it. And I am genuinely curious what you hang on User Properties: the most unexpected uses will go into the article.

---

## Sources

- [FMOD Studio User Manual 2.03 - User Properties](https://www.fmod.com/docs/2.03/studio/advanced-topics.html#user-properties)
- [Studio API 2.03 - Studio::EventDescription](https://www.fmod.com/docs/2.03/api/studio-api-eventdescription.html)
- [Studio API Guide - Bank Layout](https://www.fmod.com/docs/2.03/api/studio-guide.html#bank-layout)
- [FMOD Studio 2.04 revision history - user properties on banks](https://www.fmod.com/docs/2.04/studio/welcome-to-fmod-studio-revision-history.html)
- [FMOD for Unity 2.03 sources - fmod_studio.cs](https://github.com/fmod/fmod-for-unity/blob/2.03/Assets/Plugins/FMOD/src/fmod_studio.cs)
- [FMOD for Unity 2.03 sources - RuntimeManager.cs](https://github.com/fmod/fmod-for-unity/blob/2.03/Assets/Plugins/FMOD/src/RuntimeManager.cs)
- [FMOD for Unreal 2.03 sources - FMODStudioModule.h](https://github.com/fmod/fmod-for-unreal/blob/2.03-UE5.5/FMODStudio/Source/FMODStudio/Public/FMODStudioModule.h)
- [Event panel in the UE editor - SFMODEventEditorPanel.cpp](https://github.com/fmod/fmod-for-unreal/blob/2.03-UE5.5/FMODStudio/Source/FMODStudioEditor/Private/SFMODEventEditorPanel.cpp)
- [FMOD Studio Scripting API - Menu](https://www.fmod.com/docs/2.03/studio/scripting-api-reference-menu.html)
- [Nikolaj de Haan - User Properties in the occlusion system of Men in Black: Most Wanted](https://www.linkedin.com/posts/nikolaj-de-haan-ba5b482a9_fmods-user-properties-is-a-small-but-powerful-share-7437419846058979328-PqCf/)
- [FMOD forum - BPM through user properties](https://qa.fmod.com/t/are-you-able-to-set-a-parameters-default-per-event/22035)
- [Forum discussion - user properties in Blueprint](https://qa.fmod.com/t/fmod-user-properties-in-ue4-bp/17547)
- [A question about user property types](https://qa.fmod.com/t/realizing-user-property-types/12838)
- [Subtitles through a user property](https://qa.fmod.com/t/caption-support/11761)
- [Properties of nested events](https://qa.fmod.com/t/user-properties-for-referenced-nested-events/22370)
- [Localisation approaches](https://qa.fmod.com/t/localization-approaches/24555)

The archive with the code and the demo project is attached to the [Boosty post](https://boosty.to/silentcorner?utm_source=article&utm_medium=cta&utm_campaign=fmod-user-properties-unity-ue-en&utm_content=footer). The rest of my tools live there too, including the wind plugin mentioned above: [what it does](/articles/windfield-ue5-geometry-wind/) and [how it works inside](/articles/windfield-ue5-under-the-hood/).
