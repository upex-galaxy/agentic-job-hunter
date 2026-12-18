# LinkedIn inbox reader for the new messaging DOM

Locator: `odd/tasks/linkedin-inbox-new-dom.md` · Engram mirror: `odd/linkedin-inbox-new-dom/tasks`
Branch: `feat/inbox-reader-new-dom` (stacked on `fix/watcher-scripts-linux`, which holds the Linux watcher fixes)

## Objective

Make `scripts/wait-inbox.sh` read the LinkedIn conversation list again, so the watcher emits `MENSAJE` for unread recruiter threads.

## Problem

Checked on 2026-12-18 against the owner's real `/messaging/` page:

- 4 of 5 selectors in `config/selectors.json` match nothing. LinkedIn now uses hashed atomic classes (for example `etwa2n etwf2f`).
- Rows are `div[role=listitem]` with a `div[role=button]` inside. There is no `<a href="/messaging/thread/...">`, so the old `id = href` scheme no longer works: every row would have collapsed to `id: ''`. (Resolved in T1/T2: the thread id is recovered from `componentkey`, so `id` stays a thread URL.)
- Each row has three `<p>`: name, date, snippet.
- The `componentkey` attribute that starts with `messaging` and contains `_participant_facepile_` carries the thread id in base64 (see T1).
- Unread signal at the start: unknown. Calibrated in T1 as an aria-label "Unread messages" on the row.
- Found during the review follow-up: `playwright-cli --raw eval` prints the result as a quoted JSON string, so the watcher's `"null"` and array checks never matched real output.

## Why

Without a working reader the watcher only emits `LATIDO` and the agent never sees new recruiter messages (`docs/selectors.md`).

## Scope (authorized by the owner: "adaptá el vigilante al HTML nuevo")

- Reader JS in `scripts/wait-inbox.sh` and the schema of `config/selectors.json`.
- The fake-DOM tests in `tests/scripts.test.ts` ("lectura real de la bandeja").
- Docs: `docs/selectors.md`, `docs/STATUS.md`, and the thread-navigation step in `.agents/skills/linkedin-browser/SKILL.md` (the id is no longer a URL).

Out of scope: sending messages, recruiter replies, any LinkedIn write.

## Constraints

- Read only on LinkedIn. No message is opened or marked as read during calibration.
- Selectors rely on structure and attributes (`role`, element order, `componentkey`), not hashed classes.
- `id` must never be empty: a row without an id is skipped, not collapsed.
- The contract stays `[{id, name, snippet, unread}]` or `"null"` on login.
- Recruiter data stays on the machine. Fixtures use invented names.
- Never navigate to `/messaging/` or `/messaging/?filter=unread`: both auto-open a thread and mark it read. During calibration the agent opened `?filter=unread`, which opened and marked read the owner's only unread conversation; the owner was told.

## TDD

Mode: off. Source: no TDD setting found in the project or the session. Runner for checks: `bun test` (Bun 1.4.4).

## Tasks

- [x] T1 Calibrate the unread signal with the owner (which rows are unread) and confirm the id from `componentkey` is unique and stable across reloads. Route: inline (read-only probes). Evidence: 14/14 unique ids stable after reload; unread label "Unread messages" seen once on the owner's only unread row, matching the owner's screenshot. The second confirmation is deferred to T4 (no unread row left).
- [x] T2 New reader: `config/selectors.json` schema and the JS in `scripts/wait-inbox.sh`; skip rows with no id. Update the fake DOM and assertions in `tests/scripts.test.ts`. Route: delegated writer (2+ non-trivial files, writer trigger).
- [x] T3 Docs: `docs/selectors.md`, `docs/STATUS.md`, `linkedin-browser` thread step (open a thread by clicking its row, not by URL). Route: decided at T3.
- [x] T5 Review follow-up (owner approved): unwrap the quoted `--raw eval` output in `read_inbox`; return `unreadable` and emit `ERROR` when rows exist but none can be read; tests for both; fix `docs/selectors.md` validation snippet and this document's Problem section. Route: delegated writer for `scripts/wait-inbox.sh` + `tests/scripts.test.ts` (writer trigger: 2 non-trivial files); docs inline.
- [x] T4 Live check with the owner's session: the reader returns the visible rows with correct unread flags; set `"validated": true`. Route: inline.

## Acceptance criteria

- On the real page, the reader returns one entry per visible conversation, each with a non-empty unique `id`, and `unread` matches what the owner sees.
- `bun test` passes; the fake-DOM test uses the new structure.
- Login pages still return `"null"`.

## Checks

`bun test`, `bash -n scripts/*.sh`, live probe through `playwright-cli` (read only).

## Delivery

Strategy: ask-on-risk. Forecast: about 150 to 250 authored changed lines. Push and PR remain the owner's decision.

## Progress

- 2026-12-18: Mapping done (delegated, read-only). Branch created.
- 2026-12-18 T1 (in progress): conversation rows are `[role=listitem]` that contain a `componentkey` with `_facepile_`; other listitems are message bubbles of the open thread. `atob` of the facepile suffix holds the real thread id (`2-…`, same as `/messaging/thread/<id>/`): 14 of 14 unique and stable after reload, so `id` stays a thread URL. Unread row (the owner's only unread conversation, second to last) carried an element with aria-label "Unread messages"; `<strong>` in snippets is "InMail" / "via LinkedIn", not unread. `/messaging/` auto-opens the newest thread and marks it read; `/messaging/thread/new/` lists the rows without opening one, so it becomes `inbox_url`. The unread row later showed as read: the agent's visit to `?filter=unread` opened it.
- 2026-12-18 T2 done, delegated writer (writer trigger: 3 non-trivial files). Commit `d18127d`. Checks: `bun test` 56 pass, 3 skip, 0 fail; `bash -n` ok. Parent ran the generated JS on the owner's real inbox (`/messaging/thread/new/`, no row clicked): 14 rows, 14 unique thread-URL ids, names and snippets non-empty, all `unread: false` (correct, nothing unread at that moment). Writer's open question 1 (URL-safe base64 or missing padding) did not occur on real data; open question 2 (another aria-label containing "unread" on a read row) stays unconfirmed.
- 2026-12-18 T3 done, inline (docs only). Commit `398951d`: `docs/selectors.md` rewritten, `docs/STATUS.md` updated, `linkedin-browser` agent sessions open `/messaging/thread/new/`.
- Next: T4 needs one real unread conversation to confirm `unread: true`, then `"validated": true`.
- 2026-12-18 Review: `gentle-ai review assess` (base `0b0b08d`, committed-only) gave high risk (process boundary, shell source; 7 files, 211 lines). The owner granted review. Four lenses (risk, resilience, readability, reliability) ran; the review was approved and acknowledged. Nine non-blocking findings (informational): unread label could match other aria-labels (3 findings), greedy thread-id regex, rows dropped silently, missing failure-path tests, `docs/selectors.md` validation snippet drops the id and greps the script line, and this document's Problem section still says the id scheme is gone. Checked on real data: all 14 ids are 58 chars, end in `=`, and the next byte is `"` (0x22), so the greedy regex does not over-read today.
- 2026-12-18 T5 done. Delegated writers for scripts/tests (writer trigger), docs inline. Commits `f641242` (unwrap quoted eval output, `unreadable` -> immediate ERROR, retry while `[]` up to `RENDER_WAIT_SECONDS`=10) and `1f1940f` (docs). Running the real `read_inbox` showed two bugs the fake-DOM tests could not catch: quoted `--raw eval` output and a ~1 s render delay after `goto` (t+0s 0 rows, t+1s 14). Checks: `bun test` 62 pass, 3 skip, 0 fail; `bash -n` ok; real `read_inbox` on the owner's inbox returned 14 rows, 14 unique thread-URL ids, 0 unread (correct), in about 12 s, no row clicked.
- Next: T4 (confirm `unread: true` with a real unread conversation, then `"validated": true`). Unread scoping (review finding 1) is decided then.
- 2026-12-18 Second review (base `35f6de1`, 6 files, 134 lines, high risk): owner granted; four lenses ran; approved and acknowledged. Six non-blocking findings: R2-001 and R3-002 (`scripts/wait-inbox.sh:39-40`), R2-002 (`docs/selectors.md:34`), R3-001 and R3-003 (retry loop, `scripts/wait-inbox.sh:50-57`), R4 (`unreadable` is not retried during render). R4 checked on the real page, 3 runs: listitems and keyed rows appear together (t+0s 0/0, t+0.5s 14/14), so no early `unreadable` was observed. Optional hardening offered to the owner: treat `unreadable` like `[]` until the wait ends.
- 2026-12-18 R4 hardening (owner approved): `unreadable` is retried like `[]` during `RENDER_WAIT_SECONDS`; a persistent one still becomes ERROR. Delegated writer; commit `a22099b`. Checks: `bun test` 63 pass, 3 skip, 0 fail; `bash -n` ok; real `read_inbox` again 14 rows, 14 unique ids, 0 unread.
- 2026-12-18 Third review (base `fc4de5b`, 3 files, 18 lines): owner granted; approved and acknowledged. Two non-blocking findings: R2-001 (this document, line 79: the hardening entry says "commit below" instead of naming `a22099b`) and R3-001 (`tests/scripts.test.ts:351-357`, the new retry test).
- 2026-12-18 T4 done, inline. The owner asked the agent to mark one conversation as unread; the agent used the row's "More options" > "Mark as unread" on the conversation it had opened by mistake in T1, without opening any thread. Real `read_inbox`: 14 rows, only that row `unread: true`. The marker is a `<span aria-label="Unread messages">` holding the count. `unread_label_pattern` is now anchored to the whole label (`^(unread messages?|mensajes? sin leer|mensajes? no leídos?)$`), which settles the unread false-positive findings of review #1; re-run gave the same result. `"validated": true`. `bun test` 63 pass, 3 skip, 0 fail. Spanish labels are a guess: LinkedIn in Spanish was not tested.
