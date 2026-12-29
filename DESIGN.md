# The Hip Thrust Club – Design System

## Brand overview
Gymwear for women in DACH. Tone: direct, confident, du-form.
Visual direction chosen 2026-12-26: **Iron White**.

## Design thesis
A white floor, black type, and product photography. The UI stays quiet so the clothes carry the colour.

## Colors
| Name | Value | Token | Role |
| --- | --- | --- | --- |
| White | `#FFFFFF` | `--color-bg` | Page, surfaces, button label |
| Ink | `#111111` | `--color-text` | Text and primary CTA |
| Navy | `#1F3A5F` | `--color-accent` | Links, active states, badges only |
| Sale | `#C8102E` | `--color-sale` | Sale price and sale badge |
| On ink | `#FFFFFF` | `--color-on-ink` | Label on the primary CTA |

No cream, burgundy, terracotta, or sand in the chrome. Hairlines use ink at low opacity only as a border, not as a new brand colour.

## Typography
One family: **Archivo**.
- Headings: uppercase, weight 700–800, letter-spacing 0.04em.
- Body: weight 400, 16px.
- Product title: 20–24px mobile, 24–32px desktop.
- Nothing below 12px, including announcement bar and badges.
- Logo wordmark uses Archivo. No script or varsity face in the chrome.

## Spacing and composition
Spacing scale: 4, 8, 12, 16, 24, 32, 48.
Page gutter: 16px mobile, 32px desktop (allowed 24–50).
Card gap: 8px mobile, 10px desktop.
Radius: 0 on buttons and images.
Hero: full width, 70vh on mobile so the next section peeks in at 375×812.

## Components
- **Primary button:** `#111111` fill, `#FFFFFF` label, 48px, radius 0.
- **Product card:** 4:5 image, swatches, name, price, optional NEU/Sale badge, mobile quick-add `+`, desktop second image on hover.
- **Header:** announcement, hamburger / logo / search + cart. Icons 44×44 with aria-labels.
- **Footer:** ink field, white type.
- **Cart drawer:** free-shipping bar, lines, upsell with size choice, sticky subtotal and checkout. No express buttons, no discount field.
- **Focus:** 2px navy outline, 2px offset.

## Homepage
Hero, category tiles, new drop, best-seller rail, editorial split, new arrivals, campaign lookbook, UGC, USP, newsletter.

## Dos and Don'ts
- Keep copy, images, links, and model info editable.
- Do not invent reviews.
- Do not put express checkout on the PDP or in the drawer.
- Do not preselect a size.
