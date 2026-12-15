---
user-invocable: false
name: native-build-size
description: Makes a MOBILE app's builds smaller. It works out, from the app's published pages and modules, which gated native blocks and native libraries the app never uses, writes them as nativeExclusions in the app's Build configuration, offers the publish and a new test build, and then asks the person to check the new file's size against the old one. It asks before replacing lists that are already set, and says why when nothing can be left out. It also forces a named library or block out of every build, after a hard warning and a yes, or keeps one in every build. Use when the person asks to reduce, shrink or cut the size of an APK, AAB, IPA, test file, store build or release build, says the app is too big or slow to download, or asks to set native exclusions, excluded libraries or disabled blocks, or to remove, exclude, keep or add back a native library or block.
---

# A smaller build for a mobile app

Every build of a mobile app carries every native block and library the platform has, whether the
app uses them or not. The tool `mcp__plugin_ua_application-builder__update_native_exclusions`
reads the app's published pages and modules, works out what the app never uses, and writes it in
the app's Build configuration (Settings > App Build Config) as two lists:

| List | What it leaves out | Where it shrinks |
|---|---|---|
| `disabledBlocks` | Gated blocks no published page uses (a calendar, a map, a chart...) | Android and iOS |
| `ignoredLibraries` | Native libraries no block needs: camera, barcode scanning, speech recognition, voice mode, Lottie | Android only, except the camera family, which iOS drops too |

PDF and video always stay: the media viewer every page mounts uses them. Every other key in the
Build configuration is kept. A person can also force a library or block out of every build, or
keep one in every build whatever the pages use (§ Force a library or block by hand).

The main session runs this skill; no builder agent does. Call the tool with `host` (the tenant
from `solution context`) and `appId`.

## Steps

1. **The app.** It must be a MOBILE app. Take its id from `solution context` or `cache app`; ask
   which app only when the solution has more than one mobile app.
2. **Publish first when pages changed.** The tool reads the published app, never drafts. When the
   person changed pages since the last publish, or you did in this session, say a page not yet
   published is not counted, and offer the publish first as `ua-change` § Releases says.
3. **Write the lists.** Call `update_native_exclusions` with `host` and `appId`. Then act on its
   answer:
   - `updated: true`: the lists are written. Say what `stored` leaves out in plain words (the
     libraries by what they do, such as "the camera and barcode scanner", and the blocks by name),
     and every line of `warnings`.
   - `updated: false`: the Build configuration already holds these lists; nothing was written. Go
     on to step 4 only when the app was not published or built since they were set.
   - `needsConfirmation: true`: the Build configuration already has lists, maybe set by hand. Show
     `existing`, `derived` and `dropped` (what a replace takes out of the current lists, so it goes
     back into the build), then ask with AskUserQuestion: "Replace the excluded blocks and libraries
     of <app name> with the new lists?", with "Replace them" first and "Keep the current lists".
     On the yes, call `update_native_exclusions` again with `host`, `appId` and `replace: true`.
   - A `warnings` line that starts "No exclusions were added": the app has something that can show
     blocks no page names (a Copilot or CopilotVoice block, the Copilot chat, a Module block whose
     page is picked by a binding, or a module that was never published). Say that line, say a
     build of this app cannot get smaller this way while it has that, and stop: a new build would
     be the same size. Only a library or block the person forces out by hand is still left out
     (§ Force a library or block by hand).
4. **Publish.** A build reads the published app, so the lists reach a build only after a publish.
   Offer it as `ua-change` § Releases says.
5. **A new build, then the size check.** Offer a new test build with the `native-release` skill: a
   test APK is the quickest to compare. An over-the-air update cannot carry this; only a new build
   or store release can. When the build ends, give its link and ask the person to check the new
   file's size against the old one, and to open the pages that use the camera, scanner, dictation,
   voice or animations, if any, to see they still work.
6. **Keep it current.** Tell the person to ask again after every publish that adds pages or blocks.
   A block added later is missing from the build on both platforms when it is in `disabledBlocks`,
   and shows nothing on Android (on iOS too for the camera) when a library it needs was left out.

## Force a library or block by hand

A person can choose a library or block themselves, and the choice holds on every later run. The
tool keeps it in the Build configuration as `nativeExclusionsForced` and applies it on top of what
the pages need. Each call also works the lists out from the pages again, so everything in § Steps
3 applies to its answer too.

| The person asks to | `update_native_exclusions` with | Before the call |
|---|---|---|
| Remove a library from the build | `force: { excludeLibraries: [...] }` | Hard warning and a yes (below) |
| Remove a block from the build | `force: { excludeBlocks: [...] }` | Hard warning and a yes (below) |
| Keep a library in every build | `force: { includeLibraries: [...] }` | None |
| Keep a block in every build | `force: { includeBlocks: [...] }` | None |
| Let the pages decide again | `unforce: { libraries: [...], blocks: [...] }` | None |

Every call also takes `host` and `appId`. Forcing a name one way takes it off the other side.

### Removing a library or block

1. **Hard warning first.** Before any question, say plainly, as its own paragraph:

   > **Warning: this can break the app or its build.** Removing a library or block takes it out of
   > every build of <app name> until you add it back. A block that is removed is missing from every
   > page that shows it, on Android and iOS. A library that is removed makes every block that needs
   > it show nothing, on Android (and on iOS too for the camera libraries). A wrong name can make
   > the build fail. Remove only what you are sure the app never uses.

   Name each library and block the person asked to remove, exactly as they wrote it. For
   `react-native-pdf` and `react-native-video`, add that the media viewer on every page uses them,
   so files and videos stop opening across the app.
2. **Ask.** With AskUserQuestion: "Do you really want to remove <names> from every build of <app
   name>?", with "No, keep them in the build" first and "Yes, remove them". Ask again for every new
   removal; a yes covers only the names it showed.
3. **On the yes,** call `update_native_exclusions` with `host`, `appId` and
   `force: { excludeLibraries }` or `force: { excludeBlocks }`, with the names as the person gave
   them. Show `forced` and every line of `warnings`, then go on from § Steps 4. On the no, change
   nothing.

### Keeping a library or block

Call `update_native_exclusions` with `host`, `appId` and `force: { includeLibraries }` or
`force: { includeBlocks }`, with no question. Then say in one line that it is now in every build of
the app, so the build may be bigger, and go on from § Steps 4.

### Letting the pages decide again

Call `update_native_exclusions` with `host`, `appId` and `unforce`, with no question. Say the pages
decide those names again from now on, and go on from § Steps 4.

When any answer has non-empty `forced` lists, say what is forced each way, so the person knows the
choice still holds.

## Refusals

| The tool says | What to do |
|---|---|
| not a mobile app | Only a mobile app has these builds. Ask which mobile app is meant. |
| a code-builder app | A code app's build is made from its own code; this skill does not apply. |
| no published version | The lists are worked out from what a build ships. Offer to publish first, then call again. |
| the Build configuration is not valid JSON | Nothing was written. The person fixes it in the app builder under Settings > App Build Config, then ask again. |
| `nativeExclusions` is not two lists of names | Nothing was written. The person fixes or removes `nativeExclusions` in Settings > App Build Config, then ask again. |
| `nativeExclusionsForced` is not lists of names | Nothing was written. The person fixes or removes `nativeExclusionsForced` in Settings > App Build Config, then ask again. |
| the app changed since it was read | Call again. |
| no such tool | This tenant cannot work out the lists from chat yet. Say so in one line: a person can set `nativeExclusions` by hand in the app builder under Settings > App Build Config. |
