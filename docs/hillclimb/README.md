# Design Hillclimb — prepared council, no scores yet

The owner gave permission on 2026-12-17 to share interface screenshots with
external models. This directory holds everything a round needs, and the honest
state of it: **the council has not run, and no score exists.**

## What is here

| Path | Holds |
| --- | --- |
| `council/brief.md` | The scoring brief each judge reads: product, evidence, five criteria, the settled decisions, and the exact JSON output |
| `council/compare-brief.md` | The blind A/B brief used in a climb round |
| `evidence/baseline/` | Four screenshots of the current landing and sign-in pages, phone and desktop, plus `manifest.json` |

## What would be shared, exactly

The four images in `evidence/baseline/` and the text of `brief.md`. Nothing
else: no code, no URL, no account, no dashboard, no analytics, no repository
name. The images are public pages rendered with no session — the academy's own
brand and Arabic copy, empty form fields, no personal data.

## The council

Three judges, each a different model maker, each able to read images. Names in
the commands below are labels for the lanes; the actual model behind each one
is whatever the operator puts there. If only two makers are available, run
with two and say so — never substitute a second model from the same maker.

## Criteria (fixed for the whole climb)

`clarity`, `trust`, `mobile_layout`, `hierarchy`, `arabic_typography`, plus an
`overall` score and a one-sentence verdict.

## How to run it

From the repository root, with the skill cloned anywhere:

```sh
CLI=/path/to/design-hillclimb/skills/design-hillclimb/scripts/council.mjs
C=docs/hillclimb/council
SHOTS=docs/hillclimb/evidence/baseline

# 1. Review only (one scoring pass, no edits):
node "$CLI" score "$C" review "$SHOTS" \
  --judges gpt,gemini,grok \
  --criteria clarity,trust,mobile_layout,hierarchy,arabic_typography --manual
```

That command prints one work folder per judge (brief plus the four images). Hand
each folder to its model, save the whole reply to the path it prints, then:

```sh
node "$CLI" collect "$C" review score
```

Read `round-review/score/summary.json` before acting on it: a successful command
can still report missing replies, and a decision with a missing reply stays
pending.

For a full climb, add the baseline noise measurement and the per-round blind
comparison:

```sh
node "$CLI" score "$C" 0 "$SHOTS"  --judges gpt,gemini,grok --criteria clarity,trust,mobile_layout,hierarchy,arabic_typography --manual
node "$CLI" score "$C" 0b "$SHOTS" --judges gpt,gemini,grok --manual
node "$CLI" noise "$C" 0 0b
# after a candidate round n, with $OLD the last kept evidence and $NEW the candidate:
node "$CLI" compare "$C" "$n" "$OLD" "$NEW" --judges gpt,gemini,grok --manual
node "$CLI" diff "$C" "$kept" "$n" --noise "$noise"
```

A round is kept only on a blind majority with no score drop beyond the measured
noise; a losing round is reverted, never patched forward.

## Why it has not run

The judges are model lanes this environment cannot reach: `delegate-skills` is
not installed, no model endpoint or API key is available to this task, and no
paid service may be used. Running the council therefore needs one of:

1. an operator who hands each prepared folder to a model and saves the reply, or
2. a machine with `delegate-skills` configured, where the same commands run
   without `--manual`.

Until then, the interface was improved and reviewed against the brief's own
standards — verified requirements, usability checks, automated tests and code
review — and that is exactly how it is reported. No independent score is
claimed anywhere.
