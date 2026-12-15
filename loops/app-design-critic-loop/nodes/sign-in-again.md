# sign-in-again

**Job.** After the auth pass, the person signs in again in the browser window, and the page the app returns to is
recorded for the flow critic and the report.

## Do

1. Read `RUN` from `R/<piece>/proofs/brief.json` (`run`) and the design width `<W>` from `RUN/brief.md`. No
   `RUN/AUTH_SIGNIN_NEEDED`: the auth pass did not run. Write the skipped proof below with the reason `RUN/auth.md`
   gives, and stop here. When it still says `not run: pending`, the brief said yes but the explorer never reached
   the auth pass: the reason is "the explorer did not reach the auth pass", and the summary's Passes line says
   `auth not run: not reached`.
2. The browser window shows the app's sign-in page, asked for with a private URL. One AskUserQuestion: "Sign in
   again in the browser window as the same account, then answer done."
3. After the answer, read the address bar:
   `node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" RUN/browser eval "location.href"`, and capture
   the page: `node "${CLAUDE_PLUGIN_ROOT}/loops/app-design-critic-loop/scripts/capture.mjs" --browser RUN/browser --out RUN/auth/return --width <W>`.
4. Did the app return to the private page that was asked for, or to its first page? Write the result into
   `RUN/auth.md` and remove `RUN/AUTH_SIGNIN_NEEDED`.
5. Write the proof `R/<piece>/proofs/sign-in-again.json`.

## Done when

```json
{ "returnedTo": "<the address the browser shows>", "asked": "<the private address>", "same": true }
```

With no auth pass: `{ "skipped": true, "why": "<the brief said no | the app signs in through the tenant account | the explorer did not reach the auth pass>" }`.

## If it fails

- The person cannot sign in: write `"same": null` with their words in `"why"`; the report says the return was not
  checked.

## Know this

- An app signed in through the tenant account skips the auth pass: signing out there would end the run's browser.

## Do not

- Do not type, store or ask for a credential in chat or a file; the person signs in in the window.
- Do not sign out again.
