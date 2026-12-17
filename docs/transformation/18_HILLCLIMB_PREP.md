# Phase 11 — Design Hillclimb

## Status, 2026-12-17

**Permission granted** by the owner on 2026-12-17 to share interface
screenshots with external models. The council package is built in
`docs/hillclimb/`: the filled scoring brief, the blind comparison brief, and
four screenshots of the current landing and sign-in pages with a manifest.

**No council has run and no score exists.** The judge lanes are unreachable from
this environment: `delegate-skills` is not installed, no model endpoint or API
key is available to this task, and no paid service may be used. The manual path
is prepared end to end — one work folder per judge, one command to collect the
replies — and needs an operator (or a machine with delegate lanes) to supply
three replies. `docs/hillclimb/README.md` has the exact commands.

## What the process actually requires (read from the repository, not assumed)

- A council of models **from different makers** that can read images, called
  through `delegate-skills`.
- 3–5 criteria agreed before the first capture, fixed for the whole climb.
- The baseline scored twice to measure noise; each round a blind, unlabelled
  A/B between the kept version and the new one; a round kept only on a majority
  with no score drop beyond noise; a losing round reverted, never patched
  forward.
- Node 18+ and git; `--manual` mode exists when `delegate-skills` is absent: the
  script writes one folder per judge and a person hands each folder to a model.

## Proposed scope

Mode: **council review first** (each judge scores the unchanged screen once,
report only), then a full climb only if the review finds the screen worth
iterating. A full climb costs six judge calls for the baseline and six per
round, with a default budget of four rounds; a review costs one call per judge.

Screen: the public landing page at phone width, because it is the only screen
every visitor sees and the only one whose quality can be judged without a
session.

## Proposed council

Three judges, each from a different maker, each image-capable. The exact model
names would be whatever the available delegate lanes expose at the time — this
document does not name models it has not verified. If only two makers are
reachable, the council runs with two and the report says so, rather than
substituting a second model from the same maker.

## Proposed criteria (fixed before capture)

| Key | Question the judge answers |
| --- | --- |
| `clarity` | Within five seconds, is it obvious what this is and what to do next? |
| `trust` | Does it read as a serious educational institution, or as a template? |
| `mobile_layout` | Does the 390px layout hold together — header, hero, cards, footer? |
| `hierarchy` | Does the eye land on the most important element first, and only then on the rest? |
| `arabic_typography` | Are the Arabic line heights, spacing and RTL details correct, or visibly off? |

Each judge returns an overall score out of 10, a per-criterion score and a
one-sentence verdict.

## The exact information that would be shared

- Four PNG screenshots, unlabelled and without metadata: the landing page at
  390×844 and 1280×900, the login page at 390×844, the register page at
  390×844.
- A brief of at most 200 words: what the product is (a Quran academy's
  guardian-facing platform), who the visitor is (a parent in the Gulf), and the
  five criteria above.
- Nothing else. No source code, no URL, no repository name, no account, no
  database, no analytics.

## What would be redacted, and what would not be sent at all

The screenshots are of public pages rendered with no session: they contain the
academy's own brand, Arabic copy, and form fields with no values. They contain
no personal data, no child names, no email addresses, no UUIDs and no cookies.

**No dashboard screenshot would be sent, ever**, even with permission: the
guardian, teacher and admin screens show family names and account identifiers.
If the climb is ever extended to a portal, the screenshots would have to be
taken against seeded fake data in a throwaway environment, and that is a
separate decision.

## What is missing before this can run

1. ~~The owner's explicit permission.~~ Given on 2026-12-17.
2. Three judge replies. The `--manual` path needs a person to hand each prepared
   folder to a model and paste the reply back; a machine with `delegate-skills`
   configured can run the same commands without `--manual`.

## Until then

Improvements in this branch were judged by the standards in the brief —
verified requirements, usability checks, automated tests and code review — and
that is exactly how they are reported. No independent score is claimed, no
council feedback is paraphrased, and nothing is presented as a completed
Hillclimb.
