# D. Execution plan

## Order of work, and why in this order

1. **Read the four resources** and write the map, the audits and this plan.
   Done first because the brief asks for evidence before implementation, and
   because two of the four resources turned out not to be what their names
   suggest (no Neon repository; The Agency is prose, not software).
2. **Close the quality gate** (the red test). A branch whose suite is red cannot
   support any claim about the next change.
3. **Fix what the public sees and what the browser carries**: homepage claims,
   mobile header, metadata/robots/sitemap, owner email out of the bundle,
   admin bootstrap back to the server.
4. **Fix what happens when something goes wrong or takes time**: route error
   boundary, portal loading states, non-blanking saves in the guardian
   workspace, `aria-live`/`aria-busy`.
5. **Extend the design system** so the fixes are reusable rather than one-off:
   alert and field components, semantic tokens, a documented rule for gold.
6. **Verify**: tests, lint, types, build, and phone-width screenshots of every
   changed screen inspected by eye.
7. **Write the remaining deliverables** from what the verification produced,
   not from intention.

## Roles applied (The Agency personas, as review lenses)

| Stage | Persona | What it contributed |
| --- | --- | --- |
| Audit | `design/design-ux-architect` | The five-persona walkthrough and the "dead end" findings |
| Audit | `engineering/engineering-code-reviewer` | The findings table, and separating "already good, do not touch" from "broken" |
| Prioritisation | `product/product-sprint-prioritizer` | P0–P3 order and the blocked/not-blocked split |
| Implementation | `engineering/engineering-frontend-developer` | Standards for the Next.js changes (server-first, no new dependencies) |
| Design | `design/design-ui-designer` | Alert/field patterns, the gold rule, header behaviour at 390 px |
| Verification | `testing` + code reviewer | The test plan and the diff review |

They are markdown checklists. Nothing from The Agency was installed or copied.

## Skills used

- The project's own standards: `docs/REVIEW_PACKAGE.md` and the seven earlier
  documents, so this work does not contradict the access model.
- Design Hillclimb's **process** (criteria → baseline → reversible round →
  blind comparison) for judging my own changes. The council itself is not
  available without external model access and the owner's permission, so the
  blind comparison is documented as unavailable rather than simulated
  (`18_HILLCLIMB_PREP.md`).
- Neon-skills working standard: every claim carries evidence; nothing is called
  done before it is run and seen.

## Deliverables and where they live

| # | Deliverable | File |
| --- | --- | --- |
| A | Repository map | `00_REPOSITORY_MAP.md` |
| 1 | Technical audit | `01_TECHNICAL_AUDIT.md` |
| 2 | UX/UI audit | `02_UX_UI_AUDIT.md` |
| B | Current state report | `03_CURRENT_STATE_REPORT.md` |
| 3 / C | Product improvement roadmap | `04_PRIORITY_ROADMAP.md` |
| D | Execution plan | `05_EXECUTION_PLAN.md` |
| 4 | Design system documentation | `06_DESIGN_SYSTEM.md` |
| 5 | Implemented improvements | `07_IMPLEMENTED_IMPROVEMENTS.md` |
| 6 | Functional testing report | `08_FUNCTIONAL_TESTING_REPORT.md` |
| 7 | Technical testing report | `09_TECHNICAL_TESTING_REPORT.md` |
| 17 | Growth funnel | `10_GROWTH_FUNNEL.md` |
| 18 | Landing page and conversion recommendations | `11_LANDING_CONVERSION.md` |
| 19 | Tracking and analytics implementation report | `12_ANALYTICS_TRACKING.md` |
| 20 | Completed work summary | `13_COMPLETED_WORK_SUMMARY.md` |
| 21 | Outstanding issues | `14_OUTSTANDING_ISSUES.md` |
| 22 | Remaining recommendations | `15_REMAINING_RECOMMENDATIONS.md` |
| 23 | Deployment instructions | `16_DEPLOYMENT_INSTRUCTIONS.md` |
| 24 | Before/after visual documentation | `17_BEFORE_AFTER.md` + `evidence/` |
| 11 | Hillclimb preparation (scope, council, criteria, disclosure) | `18_HILLCLIMB_PREP.md` |

Deliverables 8–16 (brand guidelines, social audit, strategy, pillars, calendar,
roadmap, templates, production briefs, KPI framework) belong to the parallel
brand/social workstream and are not produced here.

## Boundaries observed

- Branch `preview/platform-transformation-20261216` only. `main` untouched.
- No deploy, no environment or billing change, no Supabase write, public signup
  untouched, no paid service, nothing published externally.
- The one database item (P0-1) is prepared and documented, not applied.
