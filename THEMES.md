# Weather Dashboard Themes

The dashboard supports six visual themes. Themes change the atmosphere of the interface while preserving the same information hierarchy, controls, location workflow, and weather data.

## Theme list

### Apple (`apple`)

The default theme is a restrained, system-inspired weather dashboard with a cool blue-grey gradient and translucent glass surfaces.

Design considerations:

- Use soft radial highlights and a deep blue-grey gradient to create depth without competing with weather data.
- Keep typography neutral and familiar by using the system sans-serif stack.
- Favor rounded cards, pill-shaped controls, subtle borders, blur, and low-contrast shadows.
- Retain white text and warm amber weather accents for clear hierarchy on the dark background.
- Treat this theme as the baseline: components' Tailwind styles should remain complete and usable without theme-specific overrides.

### Tropical Glass (`tropical`)

A humid, coastal interpretation of the glass dashboard, built from teal water tones and a pale mint glow.

Design considerations:

- Use layered teal gradients to suggest water, sky, and tropical atmosphere.
- Keep panels translucent so the background remains visible, but maintain enough opacity behind text.
- Use mint for highlights and accents; avoid introducing unrelated saturated colors.
- Slightly desaturate and hue-shift the map so it belongs to the palette while roads and labels remain legible.
- Preserve the soft rounded geometry of the default theme.

### Sunrise Paper (`sunrise`)

A warm light theme inspired by early-morning skies and softly tinted paper, balancing peach warmth with pale blue.

Design considerations:

- Use cream, peach, and misty blue gradients rather than pure white to avoid a clinical appearance.
- Render primary text in dark blue-grey and use coral as the accent color.
- Favor a friendly rounded typeface where the platform provides one.
- Make translucent surfaces substantially more opaque than in dark themes to protect contrast.
- Tone down map saturation and add slight warmth without obscuring map details.
- Verify controls, placeholders, borders, weather icons, and focus states specifically in light mode.

### Weather Station (`station`)

A functional, instrument-panel theme referencing printed meteorological charts and utilitarian field equipment.

Design considerations:

- Use an off-white grey background with a subtle square grid.
- Use dark ink-like text, crisp borders, opaque panels, and a safety-orange accent.
- Prefer monospace typography and compact corner radii to create a technical character.
- Keep decoration minimal; clarity, alignment, and data density should lead the design.
- Apply a restrained grayscale treatment to the map while preserving geographic recognition.
- Do not let the technical styling reduce touch-target sizes or make controls feel disabled.

### Monsoon Noir (`noir`)

A cinematic night theme with near-black storm tones and cool cyan reflections.

Design considerations:

- Build the background from charcoal and black with a restrained cyan atmospheric glow.
- Use very subtle cyan-tinted surfaces and borders instead of flat grey panels.
- Replace warm amber highlights with cyan so all active states share one visual language.
- Keep corners moderately rounded: sharper than the glass themes, but not fully rectangular.
- Darken, desaturate, and cool the map to integrate it with the interface.
- Preserve separation between the background, sidebar, cards, hover states, and selected states even at low brightness.

### Storm Radar (`radar`)

A specialist radar-console theme using deep green-black surfaces, scanning rings, grids, and luminous green telemetry.

Design considerations:

- Combine a dark green gradient with a fine grid and faint concentric radar rings.
- Use monospace type, slight letter spacing, tight radii, and subtle inset highlights.
- Apply phosphor green consistently to icons, important readings, focus cues, pins, and selected states.
- Give map pins and selected labels a controlled glow, keeping labels readable over map tiles.
- Heavily recolor and darken map tiles to match the console aesthetic while retaining essential streets and labels.
- Avoid excessive glow or animation; both can distract from data and create accessibility issues.

## Shared design considerations

- **Stable layout:** A theme must not change the dashboard's information architecture or core interactions. Adding locations remains in the existing add-location flow; the map presents saved locations and does not become a second creation workflow.
- **Semantic tokens:** Theme-specific colors should flow through shared tokens for background, primary/muted/faint text, surfaces, hover and selected surfaces, borders, sidebar, accent, and map filtering.
- **Readable hierarchy:** Primary readings, secondary metadata, disabled or faint content, interactive states, and selected locations must remain distinguishable in every theme.
- **Accessibility:** Maintain sufficient text and control contrast, visible keyboard focus, readable placeholders, and usable hit areas in both light and dark themes. Color must not be the only indicator of state.
- **Responsive behavior:** Theme decoration must not interfere with mobile layouts, scrolling forecast strips, the fixed theme selector, or the map's expanded view.
- **Map consistency:** Tile filters, pins, tooltips, and selected states should reflect the chosen palette without sacrificing geographic detail or label readability.
- **Weather semantics:** Condition icons and accents should remain meaningful and recognizable after recoloring. Theme accents should not mask warnings or weather severity.
- **Motion and performance:** Keep transitions smooth and restrained. Background layers, blur, filters, shadows, and glows should not cause noticeable interaction or scrolling regressions.
- **Persistence:** Store the selected theme locally and fall back to `apple` when no valid saved theme exists.
- **Extensibility:** New themes should add an entry to the selector, define a complete token set, declare the correct `color-scheme`, and add only the geometry or typography overrides needed for their concept.

## Implementation reference

- Theme selection and persistence: `frontend/src/components/ThemeSelector.tsx`
- Theme tokens and visual overrides: `frontend/src/index.css`
- The active theme is applied to the root `html` element through its `data-theme` attribute.
