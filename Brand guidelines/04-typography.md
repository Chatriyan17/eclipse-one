# 04 — Typography

Typography carries almost all of the brand's expression. With a near-monochrome palette,
**weight, scale, and tracking are the identity.** Get these right and the brand is recognisable
with no colour at all.

## Typefaces

| Role | Family | Notes |
|---|---|---|
| **Primary** | **Graphik** | Everything — headlines, body, UI, buttons. Commercial licence required (Commercial Type). |
| Light display | Graphik Light | Used for large headings at weight 300. |
| **Mono** | **Chivo Mono** (Medium) | Observed. Technical labels, code, data, eyebrow tags. Open source. |
| Fallback | Geist / system sans | Loaded in production as fallback. |

**Font stack:**

```css
font-family: "Graphik", "Geist", ui-sans-serif, system-ui, -apple-system,
             "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
```

```css
/* mono */
font-family: "Chivo Mono", ui-monospace, SFMono-Regular, "Geist Mono", Menlo, monospace;
```

> **Licensing.** Production is currently running *Trial* cuts of Graphik
> (`Graphik-Regular-Trial.otf`, `Graphik-Light-Trial.otf`). Trial licences do not permit
> production web use — resolve this before any new deployment.

> **Free substitute** where Graphik is unlicensed (client decks, partner co-branding):
> **Inter** at the same weights and tracking, or **Archivo** (already loaded on the site).
> Inter is the closer match to Graphik's neo-grotesque proportions.

## Weights

Only three. Graphik has more; the brand uses these.

| Weight | Value | Use |
|---|---|---|
| Light | **300** | Large display headings (48px and above). The signature look. |
| Regular | **400** | Body, sub-headings, buttons, nav — the workhorse. |
| Medium | **500** | Names, labels, small emphasis. Rare. |

**Never use 600+.** Bold weights are off-brand — the brand's authority comes from restraint,
and large light type reading as confident is the whole trick.

## Type scale

Observed sizes, normalised into a coherent ramp.

| Token | Size | Weight | Line-height | Tracking | Use |
|---|---|---|---|---|---|
| `display-xl` | 72px / 4.5rem | 300 | 1.10 | −0.025em | System statements ("Intelligence that runs core operations") |
| `display-lg` | 55px / 3.4rem | 400 | 1.08 | −0.036em | Hero H1 |
| `display-md` | 52px / 3.25rem | 300 | 1.00 | −0.025em | Section openers |
| `heading-lg` | 48px / 3rem | 400 | 1.20 | −0.03em | Section titles ("Case Studies") |
| `heading-md` | 32px / 2rem | 400 | 1.25 | −0.02em | Sub-sections |
| `heading-sm` | 20px / 1.25rem | 400 | 1.20 | −0.02em | Card and article titles |
| `title` | 18px / 1.125rem | 400–500 | 1.25–1.45 | 0 | Card headings, people names (500) |
| `body` | 16px / 1rem | 400 | 1.50–1.60 | 0 | Default body copy |
| `body-sm` | 14px / 0.875rem | 400 | 1.25–1.45 | 0 | Meta, roles, footer, small buttons |
| `button` | 15–16px | 400 | 1.5 | 0 to 0.025em | CTAs |
| `eyebrow` | 12–13px | 400–500 | 1.4 | 0.08em, uppercase | Mono labels, section tags |

## Tracking rule

Production tracking is inconsistent (−3px on 48px = −0.063em, vs −1.8px on 72px = −0.025em).
**Use this em-based rule instead** — it scales correctly at every size:

| Size range | Letter-spacing |
|---|---|
| ≥ 48px | **−0.03em** |
| 24–47px | **−0.02em** |
| 17–23px | **−0.01em** |
| ≤ 16px | **0** |
| Eyebrow / mono caps | **+0.08em** |

Principle: the larger the type, the tighter the tracking. Never apply negative tracking to
body copy — it costs legibility for no gain.

## Line length & rhythm

- Body copy: **60–75 characters** per line. Cap at `max-width: 68ch`.
- Display headings: **max 3 lines**, ideally 2. Break lines by meaning, not by fit.
- Paragraph spacing: `1em` between paragraphs, not indentation.
- Never centre body copy. Centred display headings are acceptable in hero and closing bands only.

## Responsive scale

Display type must shrink hard on mobile — 72px does not survive a 375px viewport.

| Token | Desktop | Tablet | Mobile |
|---|---|---|---|
| `display-xl` | 72px | 52px | 36px |
| `display-lg` | 55px | 42px | 32px |
| `heading-lg` | 48px | 36px | 28px |
| `heading-sm` | 20px | 20px | 18px |
| `body` | 16px | 16px | 16px |

Body never drops below 16px — it triggers zoom on iOS and reads as cheap.

## Casing

- **Sentence case everywhere** — headings, buttons, nav, card titles.
- Uppercase is permitted **only** for mono eyebrow labels, with +0.08em tracking.
- Production has a bug worth avoiding: lowercase blog titles like *"the changing nature of sEO"*.
  Acronyms stay uppercase: **SEO, AI, MVP, API**.

## Quick reference CSS

```css
h1 { font: 300 4.5rem/1.1 "Graphik", sans-serif; letter-spacing: -0.03em; }
h2 { font: 400 3rem/1.2  "Graphik", sans-serif; letter-spacing: -0.03em; }
h3 { font: 400 1.25rem/1.2 "Graphik", sans-serif; letter-spacing: -0.02em; }
p  { font: 400 1rem/1.6  "Graphik", sans-serif; color: #333; max-width: 68ch; }
.eyebrow { font: 500 0.75rem/1.4 "Chivo Mono", monospace;
           letter-spacing: 0.08em; text-transform: uppercase; color: #666; }
```
