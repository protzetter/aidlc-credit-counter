---
name: aidlc-stage-credits dashboard
description: A calm, figures-first lab notebook for reading what each AI-DLC intent cost and how far it got.
colors:
  paper: "#f4f3ee"
  card: "#fffefa"
  sunk: "#edece5"
  ink: "#1d1c1a"
  muted: "#5b5a55"
  rule: "#d8d5ca"
  indigo: "#3b49a8"
  indigo-wash: "#e4e7f8"
  ochre: "#9a4a00"
  ochre-wash: "#fbe8d0"
  brick: "#a0281c"
  focus: "#1d1c1a"
  night: "#131312"
  night-card: "#1c1c1a"
  night-sunk: "#262624"
  night-ink: "#ebeae6"
  night-muted: "#a8a7a1"
  night-rule: "#353532"
  night-indigo: "#7f8cf7"
  night-indigo-wash: "#2a3068"
  night-ochre: "#f2b25f"
  night-ochre-wash: "#3a2a14"
  night-brick: "#ff9d8f"
  night-focus: "#ebeae6"
typography:
  display:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(1.75rem, 1.2rem + 2.2vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  title:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  figure:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(1.75rem, 1.3rem + 1.6vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
  eyebrow:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    letterSpacing: "0.14em"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"
    fontSize: "0.875rem"
    fontWeight: 500
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
  pill: "999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.875rem"
  lg: "1.125rem"
  xl: "2rem"
components:
  stat-tile:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "1rem 1.125rem"
  intent-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "1.125rem"
  intent-card-hover:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
  intent-card-current:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "1.0625rem"
  attention-strip-button:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0.375rem 0.875rem"
    height: "2.75rem"
  attention-strip-button-active:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.card}"
    rounded: "{rounded.md}"
  button-field:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0.5rem 0.75rem"
    height: "2.75rem"
  chip:
    backgroundColor: "{colors.indigo-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0.125rem 0.625rem"
  chip-quiet:
    backgroundColor: "{colors.sunk}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0.125rem 0.625rem"
  state-chip-current:
    backgroundColor: "{colors.ochre-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0.0625rem 0.5rem"
  progress-bar:
    backgroundColor: "{colors.sunk}"
    textColor: "{colors.indigo}"
    rounded: "{rounded.pill}"
    height: "0.625rem"
  data-table:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
---

# Design System: aidlc-stage-credits dashboard

## Overview

**Creative North Star: "The Lab Notebook"**

The page reads like a careful lab notebook kept by someone who does not overclaim: warm paper tones, near-black ink for text, one indigo accent for what is done and what can be pressed, and figures set first and large in tabular numerals. A reader opens it to find out where each intent stands and what it cost, then to see how the hours were worked out. Nothing on the page is there to impress; everything is there to be checked.

The paper tone (#f4f3ee) stays on purpose. A warm, slightly yellow-grey sheet is what makes the page read as a notebook and not as a generic dashboard, and it is the product's identity, not a reflex. It is tested, not assumed: Ink on Paper is about 15:1, Muted on Paper about 6.2:1, Muted on Card about 6.9:1 and Indigo on Paper about 7.0:1, all above WCAG 2.1 AA. A design scanner may flag a cream background as a default choice; here it is a decision (see The Paper Rule).

Estimates are shown as estimates. Every hours figure sits next to the words that say what it is, the disclaimer stays visible at the foot of the page, and the "How the hours are worked out" block is one click away. State is told three ways at once (a shape, a word and a colour), so the page stays readable without colour. The same tokens drive a light "paper" theme and a dark "night" theme that follows the system setting.

Visual anti-reference, confirmed: generic SaaS dashboard looks (gradient heroes, glassmorphism, neon charts).

**Key Characteristics:**
- Warm paper and card surfaces, hairline rules, one soft shadow.
- One accent: indigo marks what is done and what can be pressed; ochre only for "in progress"; brick only for negative hours; the focus ring is ink, never an accent.
- Figures first: large tabular numerals, small muted labels above them.
- System font stack and a mono face for stage names and slugs. No web fonts, no images.
- State is shape plus word plus colour, never colour alone.

## Colors

A restrained palette: warm neutrals carry the page, indigo marks what is done and what can be pressed, and ochre appears only where work is still moving.

### Primary
- **Indigo** (#3b49a8; dark theme Night Indigo #7f8cf7): the one accent. Done stage markers, progress fill, the timeline bars, links and link buttons (underlined), hover borders, the active filter button (indigo fill), the eyebrow label, the skip link, text selection, the positive "hours saved" value and disclosure summary hover. Text on an indigo fill is Card (#fffefa; dark #14151f). Indigo on Card is 7.7:1 (dark 5.7:1).
- **Indigo Wash** (#e4e7f8; dark #2a3068): the soft fill behind the done state chip and the default chip, always with a Rule border. Ink text on it is 13.9:1 (dark 10.1:1).

### Secondary
- **Ochre** (#9a4a00; dark #f2b25f): the current stage only. The pulsing ring of the current step and the border of the current state chip.
- **Ochre Wash** (#fbe8d0; dark #3a2a14): the fill behind the current state chip and the halo of the pulse.

### Neutral
- **Paper** (#f4f3ee; dark Night #131312): the page background. Warm paper is deliberate for the lab-notebook identity and passes contrast (see The Paper Rule).
- **Card** (#fffefa; dark #1c1c1a): stat tiles, intent cards, tables, the explanation panel.
- **Sunk** (#edece5; dark #262624): the progress track, quiet chips, table header fill, timeline tracks.
- **Ink** (#1d1c1a; dark #ebeae6): body text, figures, and the focus ring.
- **Muted** (#5b5a55; dark #a8a7a1): labels, notes, muted text. Never used for essential content below 14 px.
- **Rule** (#d8d5ca; dark #353532): hairline borders and table row lines.
- **Brick** (#a0281c; dark #ff9d8f): negative hours only, always with a down-triangle mark.
- **Focus** (#1d1c1a; dark #ebeae6): the focus ring only. It is the ink colour, so it never reads as the accent.

### Named Rules
**The One Accent Rule.** Indigo is the only accent. Ochre has one meaning (in progress) and brick has one (negative hours). The focus ring is ink and never an accent. A new colour needs a new meaning.

**The Paper Rule.** The light page background is the warm paper tone #f4f3ee. It is kept on purpose for the lab-notebook identity and it passes contrast; do not swap it for a cooler grey or white without a new brief. Print always uses a white page.

**The Ochre Border Rule.** Ochre means "in progress" and nothing else. It appears on state chips, the current step ring and the full 2px border of an intent card whose work is in progress. Never on one side only.

**The Never Colour Alone Rule.** Every state carries a shape and a word as well as a colour: filled square for done, ring for current, dashed square for planned, down-triangle for negative.

## Typography

**Display, Body and Label Font:** the system UI stack (`system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, Helvetica Neue, Arial). It loads instantly, works offline and looks native on every machine.
**Mono Font:** the system monospace stack, used for stage names, intent slugs and table row headers, so identifiers read as identifiers.

### Type ramp
One ramp, set as CSS custom properties; every font size in the stylesheet is one of these.

| Token | Size | Used for |
|---|---|---|
| `--fs-sm` | 0.875rem (14px) | labels, notes, chips, state words, tables, mono, the smallest size on the page |
| `--fs-base` | 1rem | running text, buttons, fields |
| `--fs-md` | 1.25rem | card titles, card and tile figures, the date tile |
| `--fs-lg` | 1.5rem | section titles |
| `--fs-xl` | 2rem | the intent name in the detail view |
| `--fs-display` | `clamp(1.75rem, 1.2rem + 2.2vw, 2.75rem)` | the page title |
| `--fs-figure` | `clamp(1.75rem, 1.3rem + 1.6vw, 2.5rem)` | the large stat values |

### Hierarchy
- **Display** (700, `--fs-display`, 1.1, -0.02em): the page title.
- **Headline** (700, 1.5rem, 1.25, -0.01em): section titles; 2rem in the intent detail.
- **Title** (700, 1.25rem, 1.25): intent names on cards.
- **Figure** (700, `--fs-figure`, tabular numerals): the large stat values.
- **Body** (400, 1rem, 1.5): running text. Notes and tables use 0.875rem.
- **Label** (600, 0.875rem, muted): stat captions, field labels, chips, state words.
- **Eyebrow** (600, 0.875rem, +0.14em, uppercase, indigo): the small line above the title. Table column headers use the same uppercase treatment.
- **Mono** (500, 0.875rem): stage names and slugs.

### Named Rules
**The Tabular Figures Rule.** Every number that can be compared with another is set in tabular numerals and right-aligned in tables.

## Layout

A single column inside a shell up to 88rem wide, padded `clamp(1rem, 3vw, 2.5rem)`, with sections separated by `clamp(1.25rem, 2.5vw, 2rem)`. The overview is a stat row (auto-fit tiles from 13rem), a one-line estimate disclaimer, a one-line legend, the attention strip and a compact toolbar (search up to 22rem, one order select) above an auto-fill card grid (cards from 19.5rem). The default order is "Needs attention first". The detail view has a hash route (`#intent=<slug>`), Back at the top and at the foot, and Esc returns to the overview. Detail view stacks a header, progress, figure tiles (from 9.5rem), the stage table and the timeline, with long explanatory text held to about 62rem for readable line length. Below 56rem the four stat tiles form a 2 by 2 block. Below 40rem the shell tightens to 0.875rem padding, the stat tiles form a 2 by 2 grid, the search and order controls share one row and timeline rows stack (label and hours over the track). Spacing rhythm is 0.25, 0.5, 0.875, 1.125 and 2rem.

## Elevation & Depth

Almost flat. Surfaces separate by tone (paper, card, sunk) and a 1px rule; one soft shadow lifts stat tiles and cards.

**Shadow Vocabulary**
- **Resting** (`0 1px 2px rgb(29 28 26 / 8%), 0 6px 18px -8px rgb(29 28 26 / 18%)`; dark `0 1px 2px rgb(0 0 0 / 40%), 0 8px 22px -10px rgb(0 0 0 / 60%)`): stat tiles and intent cards.
- Hover on a card lifts it 2px and turns its border indigo; there is no larger shadow.

### Named Rules
**The Flat Until Touched Rule.** Depth is a tone and a hairline at rest. Only a hovered or focused card moves.

## Shapes

Soft but not bubbly, on a four-step scale set as CSS custom properties. `--r-lg` 12px: cards, tiles, tables and the explanation panel. `--r-md` 8px: fields, buttons and filter buttons, notes. `--r-sm` 4px: state chips, stage markers, marks, timeline tracks and the focus ring. `--r-pill` 999px: chips and progress bars. The ring of the current stage is a circle (50%). Borders are 1px rules; an in-progress card has a full 2px ochre border. Dashed borders mean "not yet" (planned steps, planned and not-in-plan state chips, empty and no-progress states).

## Components

### Stat Tiles
Compact summary tiles on a card surface with a rule border and the resting shadow. A small muted label sits above a large tabular figure; an optional unit and note sit beside and below. The snapshot tile sets its value smaller. A positive hours figure in the header is indigo at the same weight, a negative one brick with a down-triangle (drawn as a CSS shape, on the tile value as well as in card and table figures). Tile notes carry the small facts (credits not attributed to a stage, sessions and credit records read) so no raw summary line is needed.

### Attention Strip
A row of filter buttons above the card grid: "15 intents", "14 complete", "1 in progress", "1 negative hours". Each count is a real button with `aria-pressed`; the active one is filled indigo with light text and a leading marker, and pressing it again returns to all. While their count is above zero, "in progress" carries a small ochre ring and "negative hours" a small brick down-triangle (drawn in the text colour when active), so the strip shows status without colour alone. The strip and the order select decide what the grid shows; the default order puts work in progress first, then negative hours, then the rest by name.

### Intent Card
A complete intent collapses to a title, slug, chips that show only the value ("express", "medium"; "Scope:" and "Complexity:" are visually hidden text and the tooltip, shown in full in the detail view), one done state line ("Complete · 7 of 7 stages") and the figure pair; the bar, dots and percentage appear only while work is incomplete. An intent in progress carries a full 2px ochre border. Figures read "Kiro credits" and "Estimated hours saved" with a plain "vs about 123 h by hand" line; a missing estimate reads a dash and "no estimate".

The whole card is one clickable target; the intent name is the real button and its pseudo-element covers the card, so keyboard and screen-reader users meet one control. Anatomy: title and mono slug, scope and level chips, a progress block, a "current stage" line, then a two-column figure grid (0.7fr / 1.3fr, so "Estimated hours saved" stays on one line) under a rule, pinned to the card foot so figures line up across a row. Hover or focus-within turns the border indigo; keyboard focus draws a 3px ink outline with a 2px offset around the card.

### Progress
A 10px pill track with an indigo fill, a bold percentage and the words ("3 of 7 stages"), and a row of step markers: filled indigo square (done), ochre ring that pulses (current), dashed muted square (planned). The bar has `role="progressbar"` with a text name. With no plan data the block becomes a dashed note reading "progress not available".

### Chips and State Chips
Chips are small pills for scope and complexity level (indigo wash with a rule border; the quiet variant is the sunk tone, so the two differ). State chips are 6px-radius labels with a leading shape and the state word: done on indigo wash with a filled indigo square, current on ochre wash with an ochre border, planned and not-in-plan dashed and muted.

### Fields and Buttons
Search field, select and buttons share one anatomy: card surface, 1px muted border, 8px radius, 2.75rem minimum height, 600 weight for buttons. Hover turns the border indigo. Link buttons are indigo, underlined with a 3px offset. The order is one select whose options carry the direction ("Hours saved, high to low"). Placeholder text uses Muted, never the browser default. A theme button named for its action ("Switch to light theme" on a dark page, "Switch to dark theme" on a light one; no `aria-pressed`, since the name changes) overrides the system theme for the current visit only; nothing is stored. Disclosure summaries carry a drawn chevron (right closed, down open). Buttons have hover, active, focus-visible and disabled states. Print is always light.

### Data Table
A card-surface table inside a rounded, horizontally scrollable wrapper. Header cells are small uppercase muted labels on the sunk tone; row headers are mono; numbers are right-aligned tabular; rows are divided by rule lines. Marks such as "no rate" and "limited" are small bordered tags beside the figure, defined in a legend line under the table. In the stage table the first column stays in view while the figures scroll sideways.

### Timeline (signature component)
A UTC timeline of stage windows: a mono label column and a sunk track per stage with indigo bars positioned by time, at least 3px wide, with the axis times above and each stage's hours as visible text at the end of its row; the table of windows is one visible summary below. On narrow screens each row stacks label over track.

### Explanation Panel
A collapsible card holding "How the hours are worked out", opened by the link in the detail view (focus moves to its summary and a status line announces it). It starts with a labelled note that COCOMO is an independent benchmark, not part of the saved hours: lists in body size, small headings in muted, tables inside a scrollable frame. It sits after the data and above the footer disclaimer.

## Do's and Don'ts

### Do:
- **Do** keep indigo (#3b49a8; dark #7f8cf7) as the only accent; use ochre (#9a4a00) solely for "current" and brick (#a0281c) solely for negative hours.
- **Do** pair every state with a shape and a word: filled square done, ring current, dashed square planned, down-triangle negative.
- **Do** set comparable numbers in tabular numerals and right-align them in tables.
- **Do** keep touch targets at 2.75rem (44px) minimum and the focus ring at 3px ink (dark: off-white) with a 2px offset, so a gap of page shows between the ring and an indigo-filled control.
- **Do** keep the "estimate" wording and the disclaimer visible wherever hours appear.
- **Do** respect `prefers-reduced-motion`: the current-step pulse and the card lift stop.
- **Do** keep the page one offline file: system fonts, inline CSS, no images, no external requests.

### Don't:
- **Don't** use gradient heroes, glassmorphism or neon chart colours; the confirmed anti-reference is the generic SaaS dashboard look.
- **Don't** add a second accent, make the focus ring an accent colour, use ochre or brick for anything else, or tint cards with status colours; status lives in the chips and markers (the one exception is the full ochre border of a card in progress).
- **Don't** use a border on one side of a card as a status stripe.
- **Don't** show state by colour alone.
- **Don't** raise depth beyond the resting shadow; no stacked or coloured shadows.
- **Don't** use web fonts, icon fonts or decorative imagery.
- **Don't** hide the raw intent slug: show a readable name and keep the mono slug beside it.
