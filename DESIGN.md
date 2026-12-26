# The Hip Thrust Club – Design System

## Brand overview
Activewear for women who lift heavy and like it soft: “Soft aesthetic. Serious lifting.”
German-first community brand. Tone: warm, confident, short sentences, du-form.
Audience: gym girls who want oversized pump covers, crop tops, hoodies and longsleeves that look good in and out of the gym.

## Design thesis
A cream studio floor, burgundy type, and full-bleed campaign photography — athletic, quiet, and expensive without looking like a stock template.

## Colors
| Name | Value | Token | Role |
| --- | --- | --- | --- |
| Cream | `#F0DDC3` | `--color-bg` | Page background |
| Burgundy | `#290A17` | `--color-text` | Text, primary buttons, header/footer ink |
| Terracotta | `#CE593B` | `--color-accent` | Accent punctuation, sale, progress |
| Sand | `#E6CFB0` | `--color-surface` | Cards, drawers, quiet surfaces |
| Cream ink | `#F0DDC3` | `--color-on-ink` | Text on burgundy |
| Line | `rgba(41,10,23,.16)` | `--color-line` | Hairline borders |

Merchant settings map into these tokens. Do not introduce extra brand hues.

Contrast: burgundy on cream and cream on burgundy both pass WCAG AA. Terracotta is used for large type, bars, and icons — never as small body text on cream.

## Typography
Two families only, plus logo faces.

- Headings: **Barlow Condensed** 700 (`--font-head`). Tight leading (0.92–1.05), slight tracking on small labels.
- Body / UI: **Manrope** 400/600 (`--font-body`). Line-height 1.5.
- Logo only: HTC Varsity (Graduate) and HTC Script (Yellowtail). Never for nav, prices, or CTAs.

Type scale (mobile → desktop):
- Display: `clamp(2.75rem, 12vw, 6.5rem)`
- H1: `clamp(2rem, 6vw, 3.5rem)`
- H2: `clamp(1.6rem, 4vw, 2.4rem)`
- Body: `1rem`
- Small: `0.8125rem`
- Price: `1rem` / 600

Shopify font pickers in theme settings drive `--font-head` and `--font-body`. Do not hardcode Switzer.

## Spacing and composition
Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96.
Page gutter: 16px mobile, 32px tablet, 48px desktop.
Max content width: 1440px. Heroes and rails are full-bleed.
Radius: 0 on media and buttons (sharp athletic), 999px only on pills/swatches.
Shadows: none. Depth comes from photography and value contrast.
Section padding: 48px mobile, 80px desktop.

## Components
- **Primary button:** burgundy fill, cream label, 48px min height, no radius.
- **Secondary button:** transparent, 1px burgundy border.
- **Product card:** 3:4 image, title, price. Hover swaps to second image on pointer devices.
- **Collection card / tile:** full-bleed photo, label at bottom, cream type on a short gradient.
- **Header:** sticky, cream, wordmark centered on mobile, cart opens drawer.
- **Footer:** burgundy field, cream type, policy links.
- **Inputs:** 48px, cream/sand fill, burgundy border, visible focus ring.
- **Cart drawer:** right sheet, sand surface, free-shipping bar, one upsell, express checkout.
- **Focus:** 2px terracotta outline, 2px offset.

## Homepage
1. Full-bleed hero (image or video, mobile crop, one CTA)
2. Category tiles
3. Best-seller rail
4. Campaign / editorial split
5. New arrivals rail
6. Social proof / UGC + Instafeed app block
7. USP row
8. Newsletter

## Dos and Don'ts
- Do keep copy, images, links, and colors editable in the theme editor.
- Do use `image_url` / `image_tag` with srcset. Lazy-load below the fold. Preload the hero.
- Do keep one type system and one palette.
- Don't invent reviews, scarcity, or guarantees.
- Don't show popups on first paint.
- Don't load render-blocking third-party scripts from the theme.
- Don't use more than two UI typefaces.
- Don't copy Gymshark, TEVEO, Oner Active, or DFYNE layouts.

## Motion philosophy
Motion is short and functional: 180–240ms ease for drawers, rails, and image swaps.
Honor `prefers-reduced-motion`. No autoplay carousels. Hero video is muted, pausable, and skipped on reduced motion / save-data.

## Imagery
Campaign: dark locker / brick gym, hip-height camera, one soft side light.
Product cards: studio shots on warm beige. Crop tops first front; back prints first back.
Hero text never covers a print. Separate mobile crop for the hero.
