# Landing page design review: independent judge brief

You are one judge on a design council. Score the landing page of Elm wa Amal Academy from the evidence in this directory. Other judges score the same evidence independently; you will never see their scores and they will never see yours. Judge only what the evidence shows.

This is a review, not an implementation task. Do not create, edit, or delete any file. Do not run builds or tests. Read files only.

## Product

Elm wa Amal Academy (أكاديمية علم وعمل) is an Arabic-first online academy that teaches the Quran, Tajweed (its main programme) and Nur al-Bayan to children, in live one-to-one sessions on Zoom. A parent (the guardian) holds the only account, manages child profiles, and follows schedules and session outcomes; lesson materials stay in Zoom. This landing page is what a parent arriving from social media sees first: it has to explain the academy, earn trust, and lead to either creating a guardian account or asking a question on WhatsApp.

## Evidence

- `manifest.json` lists every image with its state, language, theme, window size, and what it shows. Read it first.
- `home-390.png` — the landing page at phone width, above and just past the fold.
- `home-1280.png` — the landing page at desktop width.
- `login-390.png` — the guardian sign-in screen at phone width.
- `register-390.png` — the guardian registration screen at phone width, including the published price.

Open every image.

## Rubric

Use whole numbers from 0 to 10 for each criterion and overall. Apply these anchors.

- **10**: you cannot name a concrete defect for this criterion that the evidence shows.
- **8-9**: only minor polish defects.
- **5-7**: noticeable defects a careful person would hit in normal use.
- **2-4**: defects that defeat the criterion's purpose in common cases.
- **0-1**: the criterion fails broadly.

Any score below 10 must be justified by at least one finding.

1. **Clarity.** Within a few seconds, is it obvious what this is, who it is for, and what to do next? Do headings describe what is under them? Name any element that does not help the parent do what they came for, even if it works and is well made.
2. **Trust.** Does it read as a serious educational institution a Gulf parent would hand their child to, or as a generic template? Consider specificity, restraint, and whether every claim looks checkable.
3. **Mobile layout.** At 390px: does the header hold on one line, do the hero, cards and price block breathe, is anything clipped, overlapping or cramped?
4. **Hierarchy.** Does the eye land on the most important element first and then move in a sensible order? Is one action clearly primary?
5. **Arabic typography.** Are line heights, spacing, punctuation and RTL details correct for Arabic, or visibly off? Are Latin numerals and identifiers handled sensibly inside RTL text?

Then give an **overall** score from 0 to 10 for the page as a whole, as a parent would experience it, and a one-sentence **verdict** in plain words.

## Settled decisions

These are deliberate. Do not deduct for them and do not propose reversing them. If the evidence shows one implemented incorrectly, that is a defect.

- Arabic is the default and only language shown here; an English toggle exists and is not part of this capture.
- The palette (deep green, antique gold, warm parchment) and the Amiri/Tajawal type pairing are the academy's identity and stay.
- The page states that lesson materials and Zoom links stay outside the platform. That is the product, not a gap.
- The price (49 USD a month for 8 individual sessions) is approved and provisional; do not propose removing it, only how it is presented.
- A WhatsApp contact link is deliberate; it is the academy's chosen channel.

Anything not listed is open, including whether an element should exist at all.

## Output

End your reply with exactly one fenced `json` block and nothing after it:

```json
{
  "verdict": "one sentence: what you think of this page",
  "scores": { "clarity": 0, "trust": 0, "mobile_layout": 0, "hierarchy": 0, "arabic_typography": 0, "overall": 0 },
  "findings": [
    {
      "criterion": "clarity | trust | mobile_layout | hierarchy | arabic_typography",
      "severity": "high | medium | low",
      "evidence": "file path(s) and where in the image",
      "defect": "what is wrong, concretely",
      "fix": "a concrete design change that would remove it"
    }
  ],
  "strengths": ["up to three things that already work well and must be kept"]
}
```

Use these keys for the criteria, spelled exactly: clarity, trust, mobile_layout, hierarchy, arabic_typography. Findings describe what the evidence shows, not guesses about code. One defect per finding.
