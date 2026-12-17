# Landing page: which version is better?

You are one judge on a design council. This directory holds two captures of the same screen of Elm wa Amal Academy, in folders `A` and `B`. One is newer than the other; you are not told which. Other judges answer independently and you will never see their answers.

This is a review, not an implementation task. Do not create, edit, or delete any file. Read files only.

## Product

Elm wa Amal Academy (أكاديمية علم وعمل) is an Arabic-first online academy teaching the Quran, Tajweed (its main programme) and Nur al-Bayan to children in live one-to-one sessions on Zoom. A parent holds the only account and follows their children's schedules and session outcomes. This landing page is what a parent arriving from social media sees first.

## Evidence

Each folder has the same layout: `manifest.json` describes every image. Open the matching images side by side.

## What to decide

For each criterion say which capture is better, `A`, `B`, or `same`:

- **clarity** — is it obvious what this is and what to do next?
- **trust** — does it read as a serious institution, or as a template?
- **mobile_layout** — at 390px, does everything hold together?
- **hierarchy** — does the eye land in the right place first?
- **arabic_typography** — are the Arabic details correct?

Then say which is better **overall** for the parent using this screen. Answer `same` when you cannot name a concrete difference that matters to them.

Name every **regression**: something that works in one capture and is broken or worse in the other. Give the file and where in it.

## Settled decisions

The same list as the scoring brief: Arabic only in these captures; the green/gold/parchment palette and the Amiri/Tajawal pairing stay; materials and Zoom links stay outside the platform; the 49 USD monthly price is approved and provisional; the WhatsApp link is deliberate. A difference that only follows one of these is not a reason to prefer either capture.

## Output

End your reply with exactly one fenced `json` block and nothing after it:

```json
{
  "better": { "clarity": "A | B | same", "trust": "A | B | same", "mobile_layout": "A | B | same", "hierarchy": "A | B | same", "arabic_typography": "A | B | same", "overall": "A | B | same" },
  "why": "one or two sentences on the overall choice",
  "regressions": [
    { "worse_in": "A | B", "evidence": "file path(s) and where", "what": "what is worse" }
  ]
}
```
