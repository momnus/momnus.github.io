---
title: "What Is Playing Now? Asking Wwise with Get State and Get RTPC"
description: "How to ask Wwise what music is playing: Get State and Get RTPC in Unity, nodes for Unreal, returning after an insert, one variation for three events."
lang: "en"
key: "wwise-get-state-get-rtpc"
date: "2026-12-30"
topic: "wwise"
tool: "music-state"
---

Hi everyone. Picture an online naval battle, team against team. The music runs on Wwise states and follows the score in broken masts: base while it is even, "winning" if we have broken more, "losing" if we have lost more. Two ships collide, a boarding fight begins, and for four seconds it needs music of its own. From here on I will call that piece an insert.

The base music has to go silent for that time, so a stinger will not do (more on stingers at the end). Switching the insert on is easy, it is a single `Set State`. But what do you set four seconds later? Whatever was playing before the collision? And what if our team has broken a mast in the meantime?

Wwise itself already knows the answer. You can ask it which state is set right now (`Get State`) and what value a parameter has (`Get RTPC`). It is a great trick and not an obvious one: game code usually only sends things to Wwise and never reads anything back.

I used it in two Unity games: in a battle like this one and in a VR race. Later I wanted to do the same in Unreal and could not: the integration has no `Get State` node. Now I have my own.

I will start with the battle. Then comes the race, where three speakers in a car have to play the same random variation. At the end I will show where it is easy to go wrong with the answers of Wwise, and build the node for Unreal.

For this article I built a test bench: a separate Wwise project with synthesised music. All the videos were recorded on it, and I also wrote the sound to a file and compared it with the answers of `get`. The bench, the Unity components and the Unreal plugin with the nodes are in the [archive](/tools/music-state/).

---

## How to bring the music back to where it was interrupted

The first idea is to store the state in a variable of your own with every `Set State`. As long as one place in the code switches the music, that is enough.

In a battle, different events switch it: the start, every broken mast, the finale. Forget to update the variable in one of them and you bring back the wrong music. Wwise keeps the state itself, and nobody has to update it separately: that is where it was set in the first place.

So we ask Wwise. Twice:

1. **Before the insert: what is set now?** Remember the number of the state.
2. **Four seconds later: is the insert still set?** If yes, put back what we remembered. If no, leave everything alone.

![Two questions to Wwise: what is set now, asked before the insert, and is the insert still set, asked after it](../images/wwise-get-state-two-questions-en.png)

The second question is easy to forget. But the battle does not stop for the boarding fight: our team has broken a mast, and the game has already set "winning". Without the check the script brings back the base music although we are in the lead.

The battle being online does not make this any harder. Every player has their own Wwise, and the state in it follows the score of their team: the same mast means "winning" for us and "losing" for the other side. So we ask our own Wwise, and there is no need to send the music state over the network.

In Unity this is one coroutine:

```csharp
private IEnumerator PlayAndReturn()
{
    uint before = InsertState.StateId();       // 1. What was before?
    InsertState.SetValue();
    yield return new WaitForSeconds(Seconds);
    if (InsertState.IsActive())                // 2. Does it still play?
        AkSoundEngine.SetState(InsertState.GroupId, before);
}
```

The stock class `AK.Wwise.State` can only set a state, [as people have pointed out in the Audiokinetic Q&A](https://www.audiokinetic.com/qa/8043/getting-a-state-value-in-unity). `AkSoundEngine` can read it, so there is a small wrapper next to the coroutine:

```csharp
public static uint StateId(this AK.Wwise.State anyStateOfGroup) =>
    AkSoundEngine.GetState(anyStateOfGroup.GroupId, out uint id) == AKRESULT.AK_Success ? id : 0;

public static bool IsActive(this AK.Wwise.State state) =>
    state.IsValid() && state.StateId() == state.Id;
```

Both are extension methods, so they live in a separate `static class`.

`StateId()` takes only the group from `InsertState`. It returns the number of the state that is set in that group now, not the number of the insert itself.

Now the same battle twice. The ships collide, and our team breaks a mast while the insert is playing. The top row in the videos is the answer of Wwise, the row below is what you hear.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/01-insert-checked-en.webp" src="/media/01-insert-checked-en.mp4"></video><figcaption>The second question is on, the music stays on &quot;winning&quot; (16 s, with sound).</figcaption></figure>

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/02-insert-unchecked-en.webp" src="/media/02-insert-unchecked-en.mp4"></video><figcaption>The same insert without the second question. We are in the lead, yet the base music is back (16 s, with sound).</figcaption></figure>

In the second video the base music will go on until the game sets the next state.

---

## How to pick one random variation for three speakers

The second case is the race from the [article about music in a car](/articles/wwise-multiposition-car-music/). There the music came from three speakers: left, right and a subwoofer, each with its own event. The music had random variations inside, and if every event picks for itself, the speakers all play different things. I promised to come back to this separately.

The events cannot agree with each other on their own, so the code rolls one dice for all of them. But first it has to know how many sides the dice has. The race music ran on states too: intro, ahead, behind, victory, defeat. The number of variations differed from state to state, from one to eight. Roll an eight-sided dice where there are only two variations, and Wwise gets a number that does not exist.

How it works:

1. Three events start together. The first one has a callback, `AK_MusicSyncEntry`: it comes at the Entry Cue of every new fragment, that is, at its musical beginning.
2. In the callback we ask `Get State`: which state is set.
3. We look up in our own list how many variations this state has and roll the dice within that range. The list (`States` in the code below) is filled in the inspector.
4. We write the number into a global RTPC. It takes effect with the next fragment, for all three events at once. For this the transitions of the Switch Track have to stay on `Exit Cue`, which is the default.

```csharp
private void OnFragment(object cookie, AkCallbackType type, AkCallbackInfo info)
{
    int now = Mathf.RoundToInt(Variation.GetGlobalValue());        // what starts right now
    StateVariations active = Array.Find(States, s => s.State.IsActive());
    Started?.Invoke(active?.State, now);
    if (active != null)
        Variation.SetGlobalValue(Random.Range(0, active.HowMany)); // the dice for the next fragment
}
```

The first line reads the number of the fragment that is starting right now, and `Started` tells the rest of the game about it. The roll itself does not need this. Why it has to be read before the roll, I will explain below.

On the Wwise side you need three things:

- a Music Switch Container that chooses a playlist by the state;
- a track of the type Switch Track inside the segment, with every variation on a sub-track of its own;
- a Switch Group for this track, driven by an RTPC (the `Use Game Parameter` checkbox in the settings of the group).

![The Switch Group Variation in Wwise: Use Game Parameter is on, the parameter Dice from 0 to 2 switches V0, V1 and V2](../images/wwise-get-state-switch-group.png)

In the group, the parameter `Dice` chooses one of three switches. In the segment, every switch has its own sub-track, `V2` did not fit into the picture:

![A music segment in Wwise: a track of the type Switch with the sub-tracks V0 and V1](../images/wwise-get-state-segment.png)

Why an RTPC and not a plain switch? My own old comment on that very group in the Wwise project answers this: "Switch local, RTPC - global. We need global changes". A switch is set for every game object separately, so it would have to be sent to all three speakers. An RTPC without an object is one for all.

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/03-speakers-bridge-en.webp" src="/media/03-speakers-bridge-en.mp4"></video><figcaption>The race, three speakers, one variation. The player is now ahead, now behind. The letters are the fragments found in the recording, grey is the bridge, a short transition segment before a new state, which also plays at the very beginning (24 s, with sound).</figcaption></figure>

---

## Why the sound may drop out when the state changes

The number is rolled at the start of a fragment, while the state changes whenever it likes. On the bench the music for "behind" has three variations and the music for "ahead" has two. Say the dice came up with the third, and the player overtook the opponent while the fragment was playing. "Ahead" has no third variation.

In that case the Switch Track simply stays silent until the next callback:

<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/04-speakers-no-bridge-en.webp" src="/media/04-speakers-no-bridge-en.mp4"></video><figcaption>The same race. The number is left over from the previous state, and a whole fragment goes missing at the change (24 s, with sound).</figcaption></figure>

Instead of waiting for an unlucky roll, I made the worst dice possible on the bench: it always lands on the last variation. A recording from Unreal, six changes to a state with fewer variations:

| | Silence in 30 seconds |
|---|---|
| The dice is rolled only in the callback | 6 s, one fragment at every change |
| The same, but a bridge plays before the new state | 0 s |

A bridge is a short segment that Wwise puts between two states (the `Transitions` tab of the switch container, the `Transition Segment` section). The callback comes on it too. By then the state is already new, so the code has time to roll the right number before the new music begins.

In the game itself the number of variations went down in one place only: at the finish of one of the tracks, from eight to two. There was a bridge there, and the number had time to change.

If a bridge does not suit the music, there is another way: roll the dice with every `Set State` as well, within the range of the new state. On the bench this left no silence either.

---

## What exactly get tells you

There are four places where it is easy to go wrong with the answers of `get`.

**Get State tells you what is set, not what you hear.** The music reaches the new state at a transition point: on the next beat, on the bar, at the end of the fragment. You can see it in the videos: the top row changes earlier than the sound below it.

**Right after set you get the old value.** Wwise applies changes with the next audio frame. To check it I changed the state on the bench from `Base` to `Ahead` ("winning" in the battle) and the RTPC from 0 to 1. This is what the engine returned:

| When asked | State | RTPC |
|---|---|---|
| Before `set` | Base | 0 |
| Right after `set` | Base | 0 |
| One audio frame later | Ahead | 1 |

Hence a simple rule: ask first, set later. And one more consequence: if the mast falls and the ships collide in the same frame, you will remember what was there before the mast. Start such an insert a little later, at least a couple of game frames. In Unreal, on the bench, the new state was visible on the very next tick. But the sound there was rendered in step with the game, and in a normal run it may take a couple of ticks.

**You can tell which variation is playing only until the new roll.** `Get State` and `Get RTPC` together name the fragment that is starting now. The label on the screen of the bench is made of these two answers. Ask at the beginning of the callback: the RTPC still holds the number the fragment was chosen by. Read it, remember it, then roll. I compared these answers with the recording: 60 fragments out of 60 matched on the bare Wwise engine and 30 out of 30 in Unreal. The silent fragments are part of that count: a number the state does not have gives them away in advance.

The exception is the bridge. The callback comes on it as well, but the state is already new while the number is still the old one. That answer does not describe what is playing, so skip it. It is easy to spot: if there is a bridge at every transition, it is the first callback after a change of state.

**Ask an RTPC for its global value.** In Unity it is `GetGlobalValue`, in Unreal set the type to `Global` on the `Get RTPC Value` node and leave `Actor` empty. If you ask about an object that has a value of its own, you will get that one.

---

## Unreal: there is no Get State node

The Wwise integration for Unreal has `Set State` and `Get RTPC Value`, but no `Get State`. I checked the source code of version 2023.1: it is neither in Blueprint nor in `FAkAudioDevice`. [The same complaint](https://forums.unrealengine.com/t/caching-a-wwise-state/1749506) has been on the Epic forum since March 2024 without a reply. If your version is newer, look for `Get State` in the Blueprint palette first: it may have been added by now.

The engine itself can answer, nobody has just brought it out to a node. From C++ it is one call:

```cpp
#include "AkStateValue.h"
#include "Wwise/API/WwiseSoundEngineAPI.h"

AkStateID Now = 0;
if (IWwiseSoundEngineAPI* Wwise = IWwiseSoundEngineAPI::Get())
    Wwise->Query->GetState(State->GetGroupID(), Now);   // State is UAkStateValue*
```

The `Build.cs` of your module needs `AkAudio` and `WwiseSoundEngine` for this.

I wrapped it into a plugin with three nodes:

- `Get Wwise State` - the number of the state that is set now;
- `Is Wwise State Active` - whether this very state is set;
- `Set Wwise State By Id` - puts back by number what you remembered.

The boarding fight looks like this with them:

![A Blueprint graph: check that the insert is not playing yet, remember the state, set the insert, wait, check and put the state back](../images/wwise-get-state-blueprint-insert.png)

The first check on the left is there in case the ships collide again while the insert is playing. Without it the graph asks once more what is set now, remembers the insert itself and brings that back four seconds later. The Unity component guards against this slightly differently: while the coroutine is running, it does not start a second time (left out of the code above).

I ran both versions in UE 5.3, with collisions at 3.3 and 5.3 seconds. One letter is one second, `B` is the base music, `F` is the insert:

| Graph | What played |
|---|---|
| With the first check | `BBBB FFFF BBBBBBB` |
| Without it | `BBBB FFFFFFFFFF`, the insert stayed forever |

One more detail: the nodes have execution pins on purpose. A pure node is evaluated again in every place its wire goes to. Take the answer straight from such a node instead of a variable, and "what was there before" turns into "what is there now".

The dice for three speakers can be built in Blueprint too, no C++ needed beyond these nodes:

![A Blueprint graph: three events, a callback on the first one, reading the number, finding the active state and rolling the dice](../images/wwise-get-state-blueprint-shared.png)

In the recording from UE all three speakers played the same thing for 30 seconds out of 30.

---

## When you do not need this

- **A short sound on top of the music.** In the same battle a short accent played for every broken mast. That is a job for a Stinger: `Post Trigger`, and the fragment plays on top while the state stays as it was. There is nothing to bring back. On the bench I changed the state right under a stinger, and the music moved on without trouble. You need an insert made with a state when the base music has to go silent for that time.
- **One place in the code switches the music.** Your own variable is enough.
- **All the parts are in one event.** For example, three speakers are packed into one three-channel file. There is only one dice then, and Wwise copes by itself. Three events make sense when the speakers need different volume, buses or effects.

---

## To sum up

| Task | What to ask | When |
|---|---|---|
| Bring the music back after an insert | `Get State` | before the insert and once more after it |
| Roll a dice with the right number of sides | `Get State` | in the `AK_MusicSyncEntry` callback |
| Find out which variation is playing | `Get State` and `Get RTPC`, type `Global` | at the beginning of the same callback, before the roll |

The bench is built with Wwise 2023.1, Unity 2022.3 and UE 5.3 on Windows, I have not tested other versions.

The Unity components, the Unreal plugin with both graphs, the Wwise project with ready banks and the measuring program are in the [archive](/tools/music-state/), and the README explains step by step how to run them.

---

## Sources

- [Unreal Engine forum - Caching a Wwise State, March 2024](https://forums.unrealengine.com/t/caching-a-wwise-state/1749506)
- [Audiokinetic Q&A - Getting a State value in Unity](https://www.audiokinetic.com/qa/8043/getting-a-state-value-in-unity)
- [Music from the Car's Own Speakers: Wwise Multi-Positioning on the Move](/articles/wwise-multiposition-car-music/)
