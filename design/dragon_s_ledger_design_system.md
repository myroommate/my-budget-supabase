---
name: "Dragon's Ledger — Realistic Fantasy Design System"
description: "A dark, tactile high-fantasy design system inspired by an elf adventurer's leather-bound ledger in a dragon's hoard, balancing atmospheric craftsmanship with crisp numeric legibility."
---

## Overview

**용의 장부 (Dragon's Ledger)** is a personal one-page financial ledger reimagined as an ancient, leather-bound adventurer's chronicle resting before a dragon's hoard. Rather than cute mascots or flat pastel UI, the system pairs deep obsidian-forest surfaces, hammered antique gold, and subtle parchment/leather depth with razor-sharp typographic contrast so every Won (`₩`) amount, date, and category is readable at a glance.

The design style blends **Tactile / Skeuomorphic** materiality (engraved inputs, wax-seal actions, metallic mana/gold gauges, and bronze borders) with **High-Contrast Editorial** discipline—keeping numeric zones clean, dark, and uncluttered.

## Colors

The palette is anchored in a deep obsidian-forest cavern ground (`surface`), layered with warm dark-leather container tiers (`surface-container-low` through `surface-container-highest`). Hammered antique gold (`primary`) leads key actions and structural highlights. Income and expense are unmistakably separated: **Elven Emerald** (`secondary`) marks incoming gold and treasure, while **Dragonfire Crimson** (`tertiary`) marks outgoing expedition expenses and deficit warnings.

- **Primary (Hammered Gold / Amber):** Used for primary seals/CTAs, active navigation, and gilded crests.
- **Secondary (Elven Emerald):** Strictly reserved for income (`수입`), positive balances, and incoming treasure indicators.
- **Tertiary (Dragonfire Crimson):** Strictly reserved for expenses (`지출`), outgoing gauges, and deficit/negative balance warnings.
- **Error:** Used for failed save/load/delete alerts and destructive confirmation actions.

```yaml
colors:
  primary: "#F2BE62"
  on-primary: "#422C00"
  primary-container: "#D4A34A"
  on-primary-container: "#271900"
  secondary: "#71DBA2"
  on-secondary: "#003821"
  secondary-container: "#006C44"
  on-secondary-container: "#C0FFD7"
  tertiary: "#FF8A7B"
  on-tertiary: "#690003"
  tertiary-container: "#AE2F26"
  on-tertiary-container: "#FFEDEA"
  error: "#FFB4AB"
  on-error: "#690005"
  error-container: "#93000A"
  on-error-container: "#FFDAD6"
  background: "#0B0F0C"
  on-background: "#E0E3DE"
  surface: "#101411"
  surface-dim: "#0B0F0C"
  surface-bright: "#363A37"
  surface-container-lowest: "#0B0F0C"
  surface-container-low: "#161A17"
  surface-container: "#1D211D"
  surface-container-high: "#272B28"
  surface-container-highest: "#323632"
  on-surface: "#E0E3DE"
  surface-variant: "#382F22"
  on-surface-variant: "#D3C4B2"
  outline: "#9B8F7E"
  outline-variant: "#4F4537"
  inverse-surface: "#E0E3DE"
  inverse-on-surface: "#191D1A"
  inverse-primary: "#7D5700"
  shadow: "#000000"
  scrim: "#000000"
```

## Typography

A dual-script, three-role Google Fonts hierarchy balances ancient chronicle character with effortless numeric scanning:

- **Headline (`Noto Serif KR`):** Classical Korean serif for the app title, card headings, and month headers.
- **Body (`Noto Sans KR`):** High-legibility Korean gothic sans-serif for categories, memos, labels, and all monetary figures. Numeric values always carry `tabular-nums` so columns of Won (`₩`) amounts align cleanly up to `₩100,000,000,000`.
- **Mono (`Source Code Pro`):** Used for compact numeric badges, dates, and technical/character-count readouts.

```yaml
typography:
  display-lg:
    fontFamily: "Noto Serif KR"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Noto Serif KR"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Noto Serif KR"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Noto Serif KR"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a **Single-Column Centered Chronicle** layout (`max-width: 672px`) that adapts seamlessly from `360px` mobile viewports to desktop browsers. A strict `4px` / `8px` spacing scale governs all padding and gaps.

- **Mobile (`360px` – `639px`):** `16px` page horizontal padding (`page-margin`), `16px` card padding, and a **3-column grid** for category selection buttons.
- **Desktop (`640px+`):** `24px` page horizontal padding, `24px` card padding, and a **5-column grid** for category selection buttons.
- **Long Values:** Amounts up to `₩100,000,000,000`, category names up to 30 characters, and memos up to 200 characters wrap cleanly inside flexible grid tracks without clipping or horizontal overflow.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy is conveyed through **Tonal Leather Layers** paired with **Antique Bronze Hairline Borders** (`outline-variant`) and deep ambient cavern shadows.

- **Background Scrim:** Full-bleed fantasy background artwork sits behind a dark gradient scrim (`surface/85` to `background/95`) so foreground cards and text always maintain >4.5:1 WCAG AA contrast.
- **Cards:** Resting on `surface-container` with a `1px` `outline-variant` bronze border and subtle inner top highlight to evoke bound leather and hammered metal frames.
- **Engraved Inputs:** Input fields and unselected wells use `surface-container-lowest` (`#0B0F0C`) with subtle inset borders (`outline-variant`), creating a recessed, carved-in-stone feel.

## Shapes

Shapes balance rugged medieval craftsmanship with modern touch-target ergonomics. Cards use medium-soft corners (`12px`–`16px`) that frame metallic corner accents without looking overly bubbly or pastel.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is atmospheric yet restrained. Interactive state changes (hover, focus, wax-seal press) respond within `120ms`. Subtle ambient ember/rune glows are strictly wrapped in `@media (prefers-reduced-motion: no-preference)` so users with reduced-motion preferences experience a completely still interface.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Dignified, atmospheric, yet practical and concise—like a seasoned elven quartermaster keeping an expedition ledger. Avoids cute exclamation marks, pastel slang, or emoji-heavy copy.
- **Terminology:**
  - App Title: **용의 장부** (Dragon's Ledger)
  - Income: **들어온 돈 (수입)** · Expense: **나간 돈 (지출)** · Balance: **남은 금화 (잔액)**
  - Record Action: **장부에 새기기** (Save) · Saving State: **인장 찍는 중...**
  - Deficit Warning: **금고가 비어갑니다 — 지출이 수입을 넘어섰습니다**
  - Empty State: **아직 이번 달에 기록된 여정이 없습니다.**
  - Loading State: **고대 두루마리를 펼치는 중...**
  - Error State: **인장이 어긋났습니다. 장부를 불러오지 못했습니다.**
- **Numbers & Dates:** Currency uses `₩` prefix with comma separators (`₩1,250,000`) and `tabular-nums`. Dates follow `YYYY년 M월` for month headers and `M월 D일 (요일)` for grouped ledger rows.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
