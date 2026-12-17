# Deliverable 24 — Before/after visual documentation

Captured from a production build of the same branch, before and after the
changes, with headless Chrome. Phone = 390×844; the "tall" shot is a 390-wide
full-page capture. Files are in `docs/transformation/evidence/`.

| Screen | Before | After | What to look at |
| --- | --- | --- | --- |
| Landing, phone | `before/home-390.png` | `after/home-390.png` | The header: three wrapped lines and a two-line button became one row. The H1 is now the approved slogan, the hero states the comprehensive promise with Tajweed as the main programme, and a WhatsApp line sits under the buttons. |
| Landing, phone, full page | `before/home-390-tall.png` | `after/home-390-tall.png` | The subjects section is new and leads with Tajweed marked «البرنامج الرئيسي»; the footer carries the slogan and the contact channel instead of a payment disclaimer. |
| Landing, desktop | `before/home-1280.png` | `after/home-1280.png` | In-page nav fills the empty middle; the hero and the steps panel are unchanged. |
| Login, phone | `before/login-390.png` | `after/login-390.png` | Deliberately identical: the `field-label` refactor must not move a pixel. |
| Register, phone | `before/register-390.png` | `after/register-390.png` | Same markup, shared label class. |
| Student login, phone | `before/student-login-390.png` | `after/student-login-390.png` (390×900) | Unchanged apart from the format hint, which is now tied to the field for screen readers. |
| Not found | `before/404-390.png` | `after/404-390.png` | Unchanged. |

## What is not shown, and why

There are no dashboard screenshots in either set. Rendering a portal needs a
signed-in session, this workspace has no Supabase credentials for the preview
project, and public sign-up is closed. The guardian workspace change (saves no
longer blank the page) is therefore documented in the diff and the testing
report as **medium confidence, to be clicked on a preview deploy** — not
illustrated here as if it had been seen.

## How these were produced

```bash
NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... npm run build
npx next start -p 3100 &
google-chrome --headless=new --no-sandbox --hide-scrollbars \
  --window-size=390,844 --screenshot=home-390.png http://localhost:3100/
```

Every image in both folders was opened and read by eye before this document was
written; the observations above are what the images show.
