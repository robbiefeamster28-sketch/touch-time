# Tests

Browser tests for the whole app (about 220 checks), run with Playwright and Chromium
against a fresh build of `www/`.

```bash
npm test             # all suites
npm test -- stars    # one or more suites by name
```

| Suite | Covers |
|---|---|
| full | every tab, all drill/test/practice pages, timers, builder, backup, sync between devices |
| accounts | sign-up checks, profiles, passwords, reset email, backup sign-in, deactivate |
| practice / fromhere | practice runs, 15-second break, skip, start from any drill |
| dotd | practice topics, drills-of-the-day cards, swipe, arrows, dots |
| gktest | goalkeeper and long-pass drills and practices |
| stars / stats | test star ratings; anonymous usage counts (nothing personal sent) |
| swipe | sideways topic rows on touch and mouse |
| offline | no internet needed, bundled fonts, phone backup sharing |
| replay / update / statusline | intro replay (#intro), website auto-refresh, stats status line |

Playwright and Chromium come pre-installed in Claude Code cloud sessions. Elsewhere:
`npm i -D playwright && npx playwright install chromium`.
