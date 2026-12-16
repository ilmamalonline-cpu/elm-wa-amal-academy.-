# Deliverable 4 — Design system

The system was already there in embryo (`app/globals.css` `@theme` block). This
document records it, extends it where it was missing, and states the rules that
keep it consistent. Nothing here is aspirational: every token and class below
exists in the code and is used.

## 1. Colour

| Token | Value | Meaning |
| --- | --- | --- |
| `--color-sidr-900` | `#16352b` | Primary ink on light surfaces; the dark panel in the hero |
| `--color-sidr-700` | `#1f5d4c` | Primary action (button fill), links |
| `--color-sidr-600` | `#2d7a63` | Hover state of the primary action |
| `--color-sidr-100` / `-50` | `#e3efe9` / `#f1f7f4` | Quiet brand tints for icon wells and secondary surfaces |
| `--color-gold-700/600/500/300/100` | `#9c7a1f` … `#f7efd9` | See the gold rule below |
| `--color-parchment` | `#fbfaf5` | Page background (manuscript paper, not clinical white) |
| `--color-parchment-dim` | `#f4f1e8` | Nested panels on parchment |
| `--color-ink` / `--color-ink-soft` | `#1a2420` / `#4a554f` | Body text / supporting text |
| `--color-mist` / `--color-mist-dark` | `#eaf0ec` / `#d3ded7` | Dividers, card borders, skeletons |
| `--color-success` / `--color-danger` / `--color-warning` | `#2d7a63` / `#b3473a` / `#bf9b30` | Status text |
| `--color-success-surface` / `-border` | `#eaf4ef` / `#cfe6dc` | Confirmation background |
| `--color-danger-surface` / `-border` | `#fbeeec` / `#f0d3ce` | Error background |
| `--color-info-surface` / `-border` | `#f1f7f4` / `#d7e8e0` | Neutral note background |

**The gold rule.** Gold marks one thing at a time: the single primary action,
or an achievement. It appears on: the primary button's hover glow, the
`badge-gold` label, the 1px accent on a card's top edge, and the brand mark.
It does not appear on body text, on two competing buttons in one view, or as a
section background. Before this rule the homepage used gold in five roles at
once, which is why nothing stood out.

**Status surfaces are flat values, not alpha blends.** An error had to read the
same on parchment, on a white card, and inside the dark hero panel.

## 2. Typography

| Role | Family | Use |
| --- | --- | --- |
| Display | Amiri (`--font-display`) | Page titles and section headings only |
| Body | Tajawal (`--font-body`) | Everything else, including UI labels |
| Numerals and identifiers | body, with `dir="ltr"` on the element | Usernames, emails, UUIDs, times |

Scale in use: 3xl page titles (`text-3xl`), 2xl section heads inside portals,
base body with `leading-7` for prose, `text-sm` for UI, `text-xs` for hints.
Arabic headings never take `uppercase` or letter-spacing: neither exists in the
script.

## 3. Space, radius, elevation

- Spacing follows Tailwind's 4px scale; the working rhythm is 4/6/8 (card
  padding `p-6`, section gap `gap-6`, page gutter `px-4 sm:px-6`).
- Radii: `--radius-card` 1rem (cards), `--radius-button` .625rem (controls),
  `--radius-pill` 999px (badges, the language toggle).
- Elevation: `--shadow-card` at rest, `--shadow-card-hover` for the one card
  that is meant to be looked at (the hero panel), `--shadow-gold-glow` only on
  primary hover.

## 4. Components

| Class / component | Contract |
| --- | --- |
| `.card` | White surface, 1px `mist-dark` border, card radius, rest shadow |
| `.btn-primary` | Filled `sidr-700`, gold-tinted text, hover `sidr-600` + gold glow, `:disabled` at 60% |
| `.btn-secondary` | 1.5px `sidr-700` outline, transparent fill, hover `sidr-50` |
| `.input-field` | White, 1.5px border, focus switches the border to `sidr-600` |
| `.field-label` | 14px semibold, 6px below — one definition for every form |
| `.field-hint` | 12px, `ink-soft`, 6px above — for format rules |
| `.badge-gold` | Pill, gold-100 fill, gold-700 text, 13px semibold |
| `.alert` + `.alert-danger` / `.alert-success` / `.alert-info` | The only feedback pattern; see `components/ui/Alert.tsx` |
| `.skeleton` | `mist` block with a 1.6s pulse, disabled by the reduced-motion block |
| `.skip-link` | Off-screen until focused, then a dark pill at the top of the page |

`Alert` sets `role="alert"` for danger and `role="status"` for everything else,
so a screen reader interrupts for a failure and waits politely for a save.

## 5. Accessibility rules

1. Every interactive element is reachable and shows the global `:focus-visible`
   ring (2px gold, 2px offset). Nothing sets `outline: none` without a
   replacement.
2. Every form control has a `<label for>`; placeholders are never the label.
3. Every page starts with a skip link to the content region.
4. Feedback is announced: `role="alert"` or `role="status"`, never a silent
   colour change.
5. Latin identifiers inside Arabic text carry `dir="ltr"` or `<bdi>`.
6. `prefers-reduced-motion: reduce` stops every animation and transition.
7. Touch targets are at least 40px high (`btn` padding + text size), which is
   why the mobile primary button keeps `py-2` at `text-xs` rather than shrinking
   further.

## 6. Layout rules

- One column on phones; the portal grids move to two columns at `lg`.
- Content is capped at `max-w-7xl`; prose inside a portal is capped at
  `max-w-2xl`.
- The header is one row at 390px: brand, then the language toggle, then one
  primary action. Nothing in the header may wrap.
- RTL is the default and is implemented with logical properties (`ms-`, `me-`,
  `-start-`, `-end-`). Physical `left`/`right` utilities are a bug.

## 7. What changed in this branch

- Added the status surface tokens and `.alert*`, `.field-label`, `.field-hint`,
  `.skeleton`, `.skip-link`.
- Replaced eleven hand-written feedback paragraphs with `Alert`.
- Removed the gold "payments are simulated" chip from every portal header: it
  was a gold element that carried no meaning.
