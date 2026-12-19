# Questions and reports for settings no tool changes

## Contents

- When to ask
- How to ask
- Which question
- What to do with the answer

## When to ask

Only when the build touches that area. Never as a list of everything. At most
three questions in one build, highest in the table first; turn the rest into
`Security:` lines. Do not ask what a read-back already answers, or ask twice.

## How to ask

- A builder agent puts the question and its recommended answer in its report,
  the way [SKILL.md](../SKILL.md) says; the session that talks to the person
  asks it.
- One short question at a time, in plain words, with the recommended answer
  first.
- Always offer "skip". A skip or no answer never stops the build.

## Which question

| Build event | Question | Recommended |
|---|---|---|
| App with password sign-in | "Should people sign in through your company login instead of a password?" | Yes: single sign-on with a second factor |
| External identity provider added or used | "Should a first-time sign-in create an account automatically?" | No |
| Same | "Is a second sign-in step enforced by that provider?" | Yes |
| Password sign-in kept | "Can an admin set the password rules: 12+ characters with upper, lower, number and symbol, expiry within a year, last 5 not reused?" | Yes |
| Any provider set up | "How long should a session last, and one session per person?" | 24 hours or less, one |
| Role created or mapped to a team | "Should anyone outside this team see these records?" | No |
| Admin or sensitive page | "Can an admin create a permission group for it?" | Yes |
| File upload added | "Is malware scanning on for uploads, and are executable types blocked?" | Yes, and test it once |
| API access profile or public sign-in | "Is there a gateway limit on sign-in and one-time codes?" | Yes |
| AI agent created | "Which models are allowed, and can an admin turn on the guardrails?" | Name them; yes |
| Agent with knowledge from a connected app | "Should each user only get answers from what they can already open there?" | Yes |
| New no-code app | "Can an admin tick the three expression options under developer options?" | Yes |
| Going to production | "Has someone checked who has accounts, who can use the admin console and how long run logs are kept?" | Check, keep logs short |

## What to do with the answer

1. A tool can apply it (provider on or off with `set_app_sign_in_provider`, team
   members, page mapping, model): apply it after a yes, then read back.
2. Only an admin can: the `Security:` line of [SKILL.md](../SKILL.md), with
   the steps below.
3. "No" or "skip": continue, and do not bring it up again in this build.
4. "Already done": take it as told, and say you could not see it.

## Steps to give the admin

- Sign-in provider (app settings, identity providers): give the app its own
  provider, not only the shared one; use single sign-on; turn
  automatic account creation off; session expiry 24 hours or less; one session
  per person; temporary, packaged and externally kept sessions off; where
  offered, single-tab sessions and restricted cross-session types on.
- Custom or external session provider: confirm it is fully configured and trusts
  only a verified identity.
- Platform console: its own sign-in uses single sign-on or a second factor, and
  has a session timeout.
- Global AI setup: personal-data masking, grounding, relevance, every harm
  category for prompts and answers, prompt-attack filter, profanity or blocked
  words, denied topics, both blocked messages, allowed models only.
- Each agent: guardrails attached and on, with the same filters, a
  hallucination check model, knowledge limited to its own, end-user connection,
  training-date limit where offered, user details sent to the model only if
  needed, variable logging off when it handles personal data.
- Run logs: Settings, data retention, a short window.
