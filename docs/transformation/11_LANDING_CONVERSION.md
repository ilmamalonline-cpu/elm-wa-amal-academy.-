# Deliverable 18 — Landing page and conversion recommendations

## What changed on the page, and why

| Change | Reason |
| --- | --- |
| Header rebuilt for 390px: compact brand, toggle, one short CTA that expands at `sm` | It wrapped to three lines on every phone |
| False claims removed ("no child logins", "payments are simulated") | Both were untrue; a trust claim that fails is worse than silence |
| Subjects section added (Quran, Tajweed, Nur al-Bayan) | Three subjects were taught and described nowhere a visitor could see |
| In-page nav on desktop (`المواد`, `كيف تبدأ`) | Gives a not-ready visitor a path that is not "register" |
| Footer states what the academy teaches instead of a payment disclaimer | Same space, useful information |

## The contact channel is now live

The owner chose WhatsApp and supplied the link and number on 2026-12-17:
`https://wa.link/lhspfv`, +20 112 181 2422. Before publishing it, the link was
checked: it returns a 301 to `api.whatsapp.com/send?phone=201121812422` with the
academy's Arabic greeting pre-filled, which confirms both the destination and
the number.

It appears in four places, all reading one constant (`lib/academy/contact.ts`):
under the hero buttons, in the footer, on the register page (for a user whose
confirmation email never arrives — there is still no SMTP), and on the login
page (for a guardian who cannot get in).

## What the page still needs, in order

1. **A reply behind that channel.** The link is only as good as the answer. This
   is an operational commitment, not a page change.
2. **One proof element that is true.** Not a testimonial and not a count. The
   cheapest honest options: the teacher roster once teachers exist (the database
   already models it), or a short "how a first week works" paragraph written by
   the academy.
3. **Programme detail pages** (`/programs/quran`, `/programs/tajweed`,
   `/programs/nur-al-bayan`). Needed for both conversion and SEO: the three
   subject names are what families search for. Copy must come from the academy.
4. **A pricing statement, or an explicit "fees on request".** Right now the page
   says nothing about money, and a parent will assume the worst. Only the owner
   can supply this.
5. **FAQ** answering the four questions the current copy invites: what happens
   in the first session, does my child need a device, are lessons recorded, what
   if we miss a session.

## Conversion rules the page should keep

- One primary action per view. Gold is reserved for it (see the design system).
- No countdowns, no fake scarcity, no invented numbers.
- Every claim on the page must be checkable inside the product or the database.
- Phone first: the hero, the CTA and the subjects must all be reachable within
  one thumb-scroll.

## What was deliberately not done

No contact channel, no pricing, no testimonials, no teacher names, no FAQ
written on the academy's behalf. Each needs a fact only the owner has, and a
plausible invention in any of them would be a lie on a page whose job is trust.
