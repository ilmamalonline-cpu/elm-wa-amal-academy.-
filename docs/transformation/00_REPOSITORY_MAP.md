# A. Repository map

What each supplied resource actually is, verified on 2026-12-16 by cloning it
and reading it, not from its name or its README claim alone.

| Resource | What it is | Verified how | Used for |
| --- | --- | --- | --- |
| `ilmamalonline-cpu/elm-wa-amal-academy.-` | The academy platform: Next.js 16 + React 19 + TypeScript + Tailwind 4, Supabase Auth/Postgres/RLS, deployed on Vercel | Cloned; `npm install`, `npm run build`, `npm test`, `npx eslint .`, `npx tsc --noEmit` all run | The only implementation target |
| `amElnagdy/design-hillclimb` | A skill that runs a council of *other makers'* models over screenshots of one screen, in rounds, and reverts a round that loses | Cloned; README, `skills/design-hillclimb/SKILL.md`, `scripts/council.mjs`, tests read | Phase 11 process design only. Blocked on external model access and the owner's explicit permission |
| `msitarzewski/agency-agents` | A catalogue of markdown persona prompts ("agents") for coding assistants. No runtime, no service, no API | Cloned; 25 top-level directories, 18 declared divisions in `divisions.json`, agent files are frontmatter + prose | Review lenses for this work. Six personas selected, listed below. Nothing installed |
| "Neon Skills" | **Not a repository.** The owner sent `neon-skill.zip` in WhatsApp on 2026-12-07; its content is a general six-phase working system (every step carries evidence, nothing is called done before it is tested and seen) | Searched the filesystem and GitHub for a repository of that name: none exists. The file itself is not in this workspace | Already in force as the standard for this work; applied, not re-imported |

## The academy repository, as it is

- Default branch `main` at `4bdb3ce` (2026-10-18). Not touched.
- `preview/guardian-platform-repair-2026-11-16` at `b320908` (2026-12-06): the repaired baseline.
- `preview/academy-implementation-20261128` at `8b1f426` (2026-12-08): student accounts, tests, `docs/`. **The base for this work.**
- Working branch for this task: `preview/platform-transformation-20261216`.
- 1.6 MB of source, 22 routes, 8 SQL migrations, 11 test files (59 tests), 7 earlier design documents in `docs/`.

Route inventory: `/`, `/login`, `/register`, `/student-login`, `/student-activate`, `/student-reset`, `/teacher-invite`, `/dashboard` (router) and four portals (`guardian`, `student`, `teacher`, `admin`), `not-found`, plus six API routes under `/api/student-*` and `/auth/callback`.

## Design Hillclimb: what it needs before it can run

Read from the repository, not assumed:

- Judges are models **from different makers**, called through `delegate-skills`; a judge sees only screenshots and a brief, never the agent's reasoning and never another judge's score.
- 3–5 criteria are fixed before the first capture. The baseline is scored twice to measure noise; each round is a blind, unlabelled A/B between the kept version and the new one; a round is kept only on a majority plus no score drop beyond noise; a losing round is reverted, never patched forward.
- Requirements: Node 18+, git, image-reading judges, and `delegate-skills`. Without it there is a `--manual` mode: the script writes one folder per judge and a person hands each folder to a model and saves the replies.
- Cost: with three judges, one review is three calls; a climb is six calls for the baseline and six per round.

Consequence for this project: running the council means sending screenshots of the platform to third-party model providers. That is an external disclosure and is held until the owner says yes. `docs/transformation/18_HILLCLIMB_PREP.md` holds the prepared scope, council, criteria and the exact information that would be shared.

## The Agency: the six personas selected, and why

| Persona file | Used for |
| --- | --- |
| `product/product-manager.md` | Framing the roadmap by user value rather than by cosmetic list |
| `product/product-sprint-prioritizer.md` | P0–P3 ordering and dependency sequencing |
| `design/design-ux-architect.md` | Information architecture and flow review of the five personas |
| `design/design-ui-designer.md` | Visual system and component-level review |
| `engineering/engineering-frontend-developer.md` | Implementation standards for the Next.js work |
| `engineering/engineering-code-reviewer.md` + `testing/*` | Review pass over the diff and the test plan |

They are read as review checklists. No text from them is copied into the codebase, and none of them runs as software.

## What was deliberately not done

- Nothing was copied between repositories. Design Hillclimb's script and The Agency's prompts are not part of this codebase.
- No dependency was added for this work. Everything implemented uses what the project already has.
- Licences: both third-party repositories are MIT; the academy repository is the owner's own.
