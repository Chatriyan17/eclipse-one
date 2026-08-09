# 03 — Colour

The system is **achromatic with a single high-voltage accent**. Black, white, and a
disciplined grey ramp carry ~97% of every surface; Codelinear Yellow appears only where
action or emphasis is intended. The restraint is the identity — the moment yellow becomes
decorative, the brand reads as generic.

## Core palette

| Token | Hex | RGB | Role |
|---|---|---|---|
| **Codelinear Yellow** | `#FFC700` | 255, 199, 0 | Sole accent. Primary buttons, active states, emphasis. |
| **Ink** | `#000000` | 0, 0, 0 | Headlines, primary text on light. |
| **Paper** | `#FFFFFF` | 255, 255, 255 | Default page surface. |

> **Recommended.** Production ships three yellows — `#FFC700`, `#FFC107`, `#FFC915`.
> Standardise on **`#FFC700`**; it is the most-used and the most saturated.

## Dark surfaces

| Token | Hex | Role |
|---|---|---|
| **Carbon** | `#111111` | Primary dark section background (observed on major dark bands). |
| **Void** | `#0D0D0D` | Deeper dark for nested cards and inset panels on Carbon. |
| **Absolute** | `#000000` | Full-bleed black bands used for maximum contrast moments. |

Three dark values give hierarchy without borders. Never place Carbon on Void without a
lightening step — the difference is too small to read as intentional.

## Light surfaces

| Token | Hex | Role |
|---|---|---|
| **Paper** | `#FFFFFF` | Default. |
| **Mist** | `#FAFAFA` | Alternating band, subtle section separation. |
| **Fog** | `#F5F5F7` | Cards and wells on Paper. |

## Text ramp

| Token | Hex | Use | On |
|---|---|---|---|
| **Ink** | `#000000` | Headlines, high-emphasis body | Light |
| **Ink Soft** | `#101415` | Nav links, dense UI text | Light |
| **Graphite** | `#333333` | Body copy | Light |
| **Slate** | `#666666` | Secondary text, meta, captions | Light |
| **Slate Light** | `#6F6F6F` | Tertiary, timestamps | Light |
| **Ash** | `#777777` | Disabled, placeholder | Light |
| **Silver** | `#B7B7B7` | Body copy and secondary text on dark | Dark |
| **Paper** | `#FFFFFF` | Headlines on dark | Dark |

## Usage ratio

Target proportion on any given screen:

```
Neutral (black/white/grey) ████████████████████████████████████████████████  ~90%
Dark surfaces              ████                                              ~7%
Codelinear Yellow          █                                                 ~3%
```

**Rule of one:** at most one yellow element competing for attention per viewport. A yellow
primary button and a yellow highlight rule in the same fold is one too many.

## Where yellow is allowed

✅ Primary buttons (`Let's Talk`, `Start a System Diagnostic`, `Explore System`)
✅ Active nav / tab indicator
✅ A single emphasised word or underline in a hero headline
✅ Small data-point accents in charts (one series)
✅ Focus rings

## Where yellow is not allowed

❌ Large background fills or full-width yellow bands
❌ Body copy or long text runs
❌ Yellow text on white — **fails contrast at 1.7:1**
❌ Icon fills across a whole set
❌ Gradients or yellow-to-orange blends
❌ Two different yellows in one composition

## Accessibility

| Combination | Ratio | Verdict |
|---|---|---|
| `#000000` on `#FFFFFF` | 21:1 | ✅ AAA |
| `#333333` on `#FFFFFF` | 12.6:1 | ✅ AAA |
| `#666666` on `#FFFFFF` | 5.7:1 | ✅ AA (body), ✅ AAA large |
| `#777777` on `#FFFFFF` | 4.5:1 | ✅ AA — floor for meaningful text |
| `#000000` on `#FFC700` | 15.4:1 | ✅ AAA — **the correct way to use yellow** |
| `#FFFFFF` on `#FFC700` | 1.4:1 | ❌ Never |
| `#FFC700` on `#FFFFFF` | 1.7:1 | ❌ Never for text |
| `#FFFFFF` on `#111111` | 18.9:1 | ✅ AAA |
| `#B7B7B7` on `#111111` | 9.3:1 | ✅ AAA |
| `#FFC700` on `#111111` | 11.2:1 | ✅ AAA — yellow text is fine on dark only |

**The single rule that prevents most errors:** yellow is a *surface* on light backgrounds
(black text on yellow) and a *mark* on dark backgrounds (yellow text on near-black). It is
never a text colour on white.

## Semantic colours

Not observed in production. **Recommended**, tuned to sit beside the accent without
competing:

| Token | Hex | Use |
|---|---|---|
| Success | `#0E7A4F` | Confirmations, healthy status |
| Warning | `#B26A00` | Caution — deliberately desaturated so it never reads as the accent |
| Error | `#C0362C` | Failures, destructive confirmation |
| Info | `#1F5FA8` | Neutral system messages |

Keep semantic colours out of marketing surfaces entirely — they belong to product UI.
