# A mobile code app

`get_code_app` answers `interfaceRecord.type`: `MOBILE` for a mobile app, `WEB` for a web
app. A mobile app's `app/` is an Expo SDK app routed by expo-router: screens in
`app/src/app/`, styled with Uniwind classes over heroui-native components. There is no
HTML and no DOM: never import `react-dom`, and never use `window`, `document` or
`localStorage`. Its records and automations go through `src/data/bindings.ts` and
`src/data/callables.ts`, as for a web app, so § An app's records and § Calling an
automation in the skill hold.

The flow, the hold, the pull and the push are the same. What differs:

| | Web app | Mobile app |
|---|---|---|
| create | `create_code_app {name}` | `create_code_app {name, type: "mobile"}`, only when the task says `Platform: mobile`. Never guess it from other words. It takes no `themeId` and no `designSystemId`. Then call `get_code_app`. If its `interfaceRecord.type` is not `MOBILE`, this tenant made a web app instead. Report the task `failed`, and name the new app's id so the person can delete it. |
| skills always read | `alwaysInPrompt` for `app-builder` | `alwaysInPrompt` for `mobile-app-builder`, then `mobile-kit`, `expo-router` and the others whose description covers your work |
| files the engine owns | `app/vite.config.ts`, `app/src/main.tsx`, `app/src/index.css` | the template's own files, listed below |
| preview | the app | a web export of the phone app; `previewUrl` answers 404 until your first push builds |
| ships by | `publish_code_app` | a release to the app stores, which you never make: the person releases it in UnifyApps |

In `<localPath>/app`, a mobile app builds with these, in this order:

| Step | Command | Takes |
|---|---|---|
| dependencies | `bun install --ignore-scripts` | about a second |
| style types | `./node_modules/.bin/uniwind generate-artifacts --css ./global.css --dts ./uniwind-types.d.ts` | under a second |
| types | `./node_modules/.bin/tsc --noEmit` | about 2 seconds |
| lint | `./node_modules/.bin/oxlint --format unix src` | under a second |
| bundle | `EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 ./node_modules/.bin/expo export -p web --output-dir <a folder in temp>` | about 10 seconds |

Run the style types step again after a pull that changed `global.css`: without it every
`className` is a type error. `uniwind-types.d.ts` and the bundle's folder are build
output and never go up. Never write the bundle into `app/dist`.

A change is ready when types, lint and the bundle pass. On every push the engine runs
the app's own `build` script, `bun scripts/build.mjs`, which also bundles for iOS and
Android and runs the app's checks. Never run it locally: read the errors a failed push
hands back and fix those.

Never edit the template's own files. The engine writes some of them on every build, and
the engine's skills describe the rest as they are:

- `app/app.config.ts`, `app/metro.config.js`, `app/babel.config.js`, `app/babel-plugins/`,
  `app/eas.json`, `app/bunfig.toml` and `app/scripts/`;
- `app/global.css`, `app/src/app/_layout.tsx` and `app/src/navigation/headers.ts`;
- the files already in `app/src/lib/` (a new wrapper file there is yours);
- the template's components in `app/src/components/`: BarList, ChoiceRow, DateRow,
  DateText, ErrorScreen, FilterChips, FormScreen, HeaderButton, IconTile, QueryState,
  SafeAreaView and Section (a new file there is yours);
- the five bindings in `app/src/data/bindings.ts` (its `ENTITY` map is yours).

A mobile app's colours come from one of six palettes: `emerald`, `terracotta`, `indigo`,
`teal`, `amber` or `graphite`. Before every build, the engine writes the palette named on
the `PALETTE:` line of `PLAN.md`, at the top of the checkout, into `global.css`. To change
the colours, change that line. When the checkout has no `PLAN.md`, the app keeps the
template's colours: never create one, and say so in your report. Other colours cannot be
built yet: say that in your report too.
Never remove a package. Add one with native code (camera, maps, location, push
notifications, biometrics) only with
`EXPO_OFFLINE=1 ./node_modules/.bin/expo install <name> -- --ignore-scripts`, which picks
the version this Expo SDK supports and runs none of the app's scripts, and load it only through a wrapper in
`app/src/lib/`, as the app's rules and `mobile-kit` describe, so the preview shows a
fallback instead of crashing. Say in your report that the feature works on a phone only
after a new development build.
