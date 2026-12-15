# The brief: the critic's one round of questions

Read by the [brief](../nodes/brief.md) step. `B` is
`node "${CLAUDE_PLUGIN_ROOT}/skills/app-verify/scripts/browser.mjs" RUN/browser`.
Anything passed to the review (the address, `--width`, `--pages`, `--flows`,
`--page`, `--no-tickets`, `--nitpicks`) already answers its question. Ask the
rest at once, then do not ask again until the report, with one exception: the
sign-in-again question of the auth pass.

1. **The app**: its deployed URL. Not the builder, not a preview of a draft:
   the review is of what users get.
2. **The account.** `B open-page <url>` loads the app signed in as the
   person on the tenant. An app with its own sign-in page needs a window
   the person can see: open it with `B open-page <url> --headed`, and ask
   them to sign in there once, with the test account they name, before the
   explorer starts. On the app's sign-in page `open-page` exits 5 with a
   line saying not to ask anyone to sign in; here the window stays open on
   that page, so ask the person to sign in there, then run
   `B open-page <url>` again. The window stays open for the whole run: ask
   the person not to close it, since a browser started again has no window
   and the explorer cannot sign in to it. Credentials never go in
   chat, a file or a brief.
3. **Scope**: whole app (default cap 25 pages), named flows, or **single
   page** (`--page`). A single page is explored and used completely, every
   dialog, menu and after-action state included, and nothing else is walked.
4. **Actions that are off limits.** Default: never pay, purchase, delete,
   send, post, invite, publish, or submit a real form without a yes for that
   specific action. Also ask whether the app's **core actions** may be
   performed with harmless test input ("May I create records, fill and submit
   forms, search, filter, upload a small file, with test data, and delete
   those records afterwards?"). Many
   surfaces only exist after acting: results, loading, success and error
   states, row actions, dialogs. Without a yes, those go under "not reached".
5. **Optional passes**: the app's own dark mode when it has a switch, 200%
   zoom, keyboard only.
6. **The auth pass.** Only for an app with a sign-in page of its own: "At
   the very end, may the explorer sign out through the app and open a
   private page, so we see that it asks to sign in? You then sign in again
   in the browser window, as the same account." An app signed in through
   the tenant account skips it: signing out there would end the run's
   browser, and the report says so.
7. **Roles.** The role of the account the walk runs as, and whether the walk
   should repeat as a second test account (its role; the person signs in as
   it in the window when its turn comes). The second run is a new
   `/ua:review-loop` run after the first report, signed in as that role,
   into `./app-critique/<app-slug>-<stamp>-<role>/`; an issue only one role
   sees names the role.
8. **Notifications.** When the brief allows core actions, name the one that
   sends a notification (an assignment, an approval, a comment), so the
   notifications pass can time its arrival. Asked only when the app has a
   bell or a toast is likely; otherwise the pass records "not reached".
9. **The design.** "Is there a design to compare with?" First read the
   app's design store in this folder,
   `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-design-spec/scripts/store.mjs" status --app <app id> --json`:
   when it lists screens with a spec, say which pages have one and offer to
   use them. Otherwise the options are a Figma link, an HTML file (a saved
   artifact counts), screenshots, or none. On none, or for a page with no
   spec, the pass is skipped for that page and the report says "no design":
   never a finding. On a new source, run the web design intake once before
   the explorer starts (a Figma frame through the `ua:design-capture` agent;
   its result never comes into chat) so the store holds the specs and the
   next run asks nothing. Then write `RUN/design.md`: one row per page and
   width with a spec (page, screen, width, spec file, design picture). The
   deployed app is compared at the design width; a 375 spec is compared only
   when the brief also names the app's preview route, the one place the
   browser can be put at 375.
