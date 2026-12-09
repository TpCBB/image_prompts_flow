# Design System: AI Image Prompts — Abyssal Editorial
**Project ID:** 13031004894732338144

## 1. Visual Theme & Atmosphere
An editorial darkroom gallery aesthetic inspired by deep sea twilight, warm limestone, and vermilion lacquer. Designed specifically for an AI Image Prompts library and creative studio, the interface recedes into deep abyssal slate and sea-pine teal surfaces so user-generated artwork commands full visual attention. High-contrast warm stone typography and deliberate vermilion crimson focal accents lend an authoritative, museum-grade curatorial mood — calm, tactile, and modern without generic neon gradients or visual noise.

## 2. Color Palette & Roles
* **Deep Abyssal Slate (`#182B30`)** — Primary application canvas and darkroom page background. Provides a serene, low-glare backdrop for dense visual galleries.
* **Abyssal Shadow (`#112024`)** — Deepest recessed surface for artwork lightboxes, code/prompt blocks, and sunken input wells.
* **Deep Sea Teal (`#164346`)** — Elevated surface for sidebar navigation rails, sticky command bars, inspector panels, modals, and active filter containers.
* **Sea Pine Lift (`#1E5054`)** — Subtle hover surface for interactive rows, secondary buttons, and elevated cards within teal panels.
* **Warm Stone (`#D8D7D2`)** — Primary high-contrast ink for display headlines, body text, and icons on dark surfaces. Also used at subtle opacity (`rgba(216, 215, 210, 0.14)`) for crisp 1px architectural hairline dividers.
* **Muted Stone (`#9EA6A3`)** — Secondary ink for metadata, category counts, timestamps, placeholders, and inactive navigation labels.
* **Vermilion Crimson (`#9E291E`)** — Primary brand accent reserved for high-intent CTAs ("提示词生图", "立即生成", "Remix in Studio"), active tab highlights, and key status badges.
* **Deep Oxblood (`#7B241E`)** — Pressed and hover state for Vermilion buttons, secondary warm status indicators, and NAS private edition accents.
* **Pure Ivory (`#F4F3EF`)** — High-emphasis text inside Vermilion Crimson buttons and critical darkroom overlays.

## 3. Typography Rules
* **Display & Editorial Titles:** Refined serif (`Instrument Serif`, `Noto Serif SC`, Georgia) with slightly tight tracking for hero headings, collection titles, and gallery mastheads.
* **UI & Body Copy:** Clean geometric sans-serif (`Inter`, `Noto Sans SC`, system-ui) with balanced line-height (`1.5`) for navigation, filter pills, prompt descriptions, and controls.
* **Technical & Prompt Tokens:** Crisp monospace (`JetBrains Mono`, monospace) for prompt template variables (`{{subject}}`), model identifiers, aspect ratios, and NAS local telemetry readouts.
* **Hierarchy:** Strong contrast between warm stone titles (`#D8D7D2`) and muted stone metadata (`#9EA6A3`), avoiding visual clutter over artwork.

## 4. Component Stylings
* **Primary Buttons:** Subtly rounded rectangles (`10px` radius) filled with Vermilion Crimson (`#9E291E`), Pure Ivory (`#F4F3EF`) medium-weight text, transitioning to Deep Oxblood (`#7B241E`) on hover.
* **Secondary & Ghost Buttons:** Deep Sea Teal (`#164346`) surfaces with 1px Warm Stone hairline border (`rgba(216, 215, 210, 0.18)`) and Warm Stone (`#D8D7D2`) text.
* **Gallery Cards:** Full-bleed edge-to-edge artwork frames with gently rounded corners (`12px` radius) resting directly on Deep Abyssal Slate (`#182B30`). Minimalist bottom metadata strip or hover-revealed glassmorphic darkroom overlay with quick copy, favorite, and remix actions.
* **Navigation Rail & Command Bars:** Flat tonal elevation using Deep Sea Teal (`#164346`) separated by hairline borders rather than heavy drop shadows.
* **Inputs & Search Bars:** Recessed Abyssal Shadow (`#112024`) fields with hairline borders, Muted Stone placeholders, and subtle Warm Stone focus rings.
* **Edition Badges (Online vs NAS):** Compact pill badges (`6px` radius) distinguishing Public Online Edition (translucent Deep Sea Teal with Warm Stone border) from Synology NAS Private Edition (Deep Oxblood `#7B241E` tint with Vermilion indicator dot and live local telemetry).

## 5. Layout Principles
* **Darkroom Gallery First:** Maximize viewport real estate for full-bleed masonry imagery (4-column desktop grid with tight, rhythmic `16px` gutters).
* **Collapsible Rail + Top Command Bar:** Use a slim left navigation rail paired with a clean sticky command bar for spotlight search, category pills, and primary studio CTA.
* **Split-Pane Inspection & 3-Pane Studio:** Detail views split 60/40 (darkroom artwork stage on left, structured prompt inspector on right). Image Studio uses a balanced 3-pane desktop layout (Prompt Composer | Darkroom Canvas | Filmstrip History & Parameters).
* **Tonal Elevation over Drop Shadows:** Rely on intentional shifts between `#112024`, `#182B30`, and `#164346` with 1px hairline borders for depth.
