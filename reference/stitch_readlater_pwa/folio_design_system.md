---
name: "Folio Editorial"
description: "A calm, paper-inspired mobile-first design system for saving and reading long-form links without visual clutter."
---

## Overview

Folio is a personal read-later PWA designed for focused, distraction-free reading on mobile devices. The aesthetic blends **Tactile Editorial Minimalism** with crisp typographic hierarchy: warm sage-tinted paper surfaces, deep olive-moss primary actions, and burnt-ochre accents for saved highlights and favorites. The interface stays quiet so the user's saved articles, tags, and reading time remain the focal point.

## Colors

The palette pairs a calm, sage-tinted paper ground (`#F4F6F3` / `#F9FAEF`) with deep olive moss (`#2A4900` / `#3F6212`) for primary actions and burnt ochre (`#AC3400` / `#C2410C`) for bookmarks, favorites, and active highlights.

- **Primary:** Deep olive moss for primary buttons, active navigation states, and key reading actions.
- **Secondary (Ochre Accent):** Burnt orange-ochre used sparingly for favorite stars, unread indicators, and tag highlights.
- **Surfaces:** Soft, low-glare paper tones (`surface`, `surface-container-low`, `surface-container`) that step subtly in luminance to separate cards and input fields without heavy shadows.

```yaml
colors:
  primary: "#2A4900"
  on-primary: "#FFFFFF"
  primary-container: "#3F6212"
  on-primary-container: "#E8F5D6"
  secondary: "#AC3400"
  on-secondary: "#FFFFFF"
  secondary-container: "#FFEDE8"
  on-secondary-container: "#5D1900"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  background: "#F4F6F3"
  on-background: "#1A1C16"
  surface: "#F4F6F3"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#EDF0EA"
  surface-container: "#E4E8DF"
  surface-container-high: "#DCE1D6"
  on-surface: "#1A1C16"
  on-surface-variant: "#43493B"
  outline: "#74796A"
  outline-variant: "#C4C9B7"
```

## Typography

Folio uses a three-font editorial pairing: **Fraunces** for screen titles and long-form article headlines, **Inter** for crisp UI controls, search inputs, and body copy, and **IBM Plex Mono** for URLs, domains, reading-time estimates, and tag counts.

```yaml
typography:
  display-lg:
    fontFamily: "Fraunces"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Fraunces"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.3px
  headline-lg:
    fontFamily: "Fraunces"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Fraunces"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Fraunces"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 27px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Designed mobile-first for `390px` viewports using a single-column **Fluid Grid** with `16px` horizontal page margins and a strict `4px` / `8px` spacing scale. Persistent bottom navigation (`Biblioteca`, `Tags`, `Salvar`) anchors the main destinations with safe bottom padding (`80px`+) on scrollable content.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Folio relies on **tonal layering** and **1px hairline borders** (`outline-variant`) rather than drop shadows. Cards sit on `surface-container-lowest` (`#FFFFFF`) against the `surface` (`#F4F6F3`) background with a crisp `1px` border. Floating bottom navigation bars use a subtle hairline top divider and solid `surface-container-lowest` fill without glassmorphism or blur.

## Shapes

A soft editorial shape language keeps the interface approachable and structured: `12px` corners on article cards and form containers, `8px` on buttons, inputs, and filter chips, and `9999px` only for small status dots or circular icon buttons.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and quiet: immediate state feedback on tap (`100ms`) and gentle decelerating transitions (`200ms`) for filter switches or bottom-sheet reveals. Nothing loops or pulses decoratively.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, direct, and helpful in Brazilian Portuguese. Avoid hype or productivity jargon.
- **Capitalisation:** Sentence case across all headings, buttons, tags, and navigation labels.
- **Terminology:** Use "Links", "Não lidos", "Favoritos", "Arquivados", and "Tags". Never mix "Artigos" and "Bookmarks" as top-level system nouns.
- **Action Labels:** Verb-first labels (`Salvar link`, `Marcar como lido`, `Abrir original`).
- **Numbers & Metadata:** Always pair domain and reading time in monospace (`nexo.com.br · 7 min`) using `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
