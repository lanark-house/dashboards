<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Commit Conventions

Always use semantic / conventional commits when making commits in this repository. Follow the [Conventional Commits specification](https://www.conventionalcommits.org/):

- `feat:` for new features (triggers minor version bump, e.g. v0.1.0 -> v0.2.0)
- `fix:` for bug fixes (triggers patch version bump, e.g. v0.1.0 -> v0.2.0)
- `perf:`, `refactor:`, `test:`, `tests:` (triggers patch version bump)
- `docs:`, `chore:`, `style:`, `ci:`, `build:` for other changes
- Include `BREAKING CHANGE:` in footer or commit body to indicate breaking changes (triggers major version bump)

# Dashboard Layout & Widget Architecture Rules

This dashboard runs on a portrait 9:16 display (1080×1920) deployed to `lanark.house` via `/kustomize`.
`bootc/` is a frozen display appliance—do not modify `bootc/` for UI or widget changes.

## 1. The Information Grid — the rendered layout

- The page (`src/app/page.tsx`) renders `InformationGrid` (`src/components/grid/`): a fixed CSS Grid locked to the 1080×1920 frame, `overflow: hidden`, 12 columns, six rows — 90 / 310 / 360 / 370 / 580 / 140px — with `--frame-padding: 10px` and `--grid-gap: 10px`. Density tokens: `--card-radius: 16px`, `--inner-radius: 10px`, `--card-pad: 10px 14px`. The backdrop is `--grid-backdrop` (the slate gradient at night, a pale sky gradient by day); text on it uses `--grid-ink` / `--grid-ink-muted`, and glass inside the grid resolves `--ink-glass` / `--ink-glass-muted` to the pair that matches the backdrop.
- **Day mode follows the sun.** The grid payload carries `sun: { aboveHorizon }`, read from Home Assistant's `sun.sun` (`src/lib/grid/day-mode.ts`): `above_horizon` is day, and anything else — below the horizon, a missing or unavailable entity, no data yet — is night. No clock, elevation, or scene is consulted. The field rides both the poll and the stream, so the grid flips at sunrise and sunset without a reload; through a failed read the mode holds with the rest of the last good data. By day `InformationGrid` sets `data-day="true"` on the `.dashboard-grid` root, and the `.dashboard-grid[data-day="true"]` block in `globals.css` flips the tokens. Cards never branch on the mode: a value that differs between day and night is a token with a night default and a day override.
- Rows: (1) header — clock/date, the phone battery pill (level and charging state from the companion app's battery sensors; absent while they do not report) and motion pills; (2) the mirrored core pair — Weather (left, under the clock) and Home Telemetry (right), both `.froggy-glass-card`; (3) live vision — four camera tiles (tile configuration in `src/lib/grid/config.ts`: two Frigate tiles and two public traffic stills), refreshed by polling — a Frigate tile loops the first five seconds of the latest person event's clip (muted) while that event is under three minutes old, over the event's snapshot, which shows whenever the clip cannot play or motion is reduced, and otherwise a live still refreshed at 1 Hz (paused while the document is hidden); traffic stills refresh once a minute and must never be sped up, because their sources are public; (4) the phone notifications feed (~55%) and community events (~45%); (5) the comics card (`.froggy-glass-card`) with the xkcd embed scaled into `.comic-mat`; (6) the DevOps utility strip.
- Data comes from the server-side Home Assistant fetcher `getGridData` (`src/lib/home-assistant.ts`) behind `GET /api/grid`; the browser polls it every 30 s and also subscribes to `GET /api/grid/stream` (server-sent events), which pushes the same data within about a second of a Home Assistant change. The server holds one Home Assistant websocket (`src/lib/ha-live/`) that keeps every entity current and reconnects with backoff; while it is down, reads fall back to REST. The browser never talks to Home Assistant. Frigate stills stream through `GET /api/cameras/frigate/<entityId>`, which serves only the configured tile entities so the HA token never reaches the browser. Person-event media comes from Frigate itself through `GET /api/cameras/frigate/<entityId>/event` (latest event) and `.../event/snapshot` (that event's image) and `.../event/clip` (that event's recording, streamed through with byte ranges), both verified against the tile's camera and read server-side from `FRIGATE_URL`; without it the tiles stay on live stills. Traffic stills load directly from their public sources. Community events come from `GET /api/community-events`: the server-side aggregator (`src/lib/community-events.ts`) merges the sources configured in `COMMUNITY_EVENT_SOURCES` (`src/lib/grid/config.ts`) into one normalized upcoming-events feed — adding a source is a config entry, not a card change — and a failed refresh serves the last good read marked stale with its original fetched-at time. The one configured source is the City of Calgary's Trumba RSS; the card labels the geography as Calgary.
- **Phone notifications** come from the Home Assistant companion app's Last Notification sensor (`LAST_NOTIFICATION_ENTITY` in `src/lib/home-assistant.ts`), which only holds the latest one. The server captures each as it arrives over the live websocket (`src/lib/grid/notifications.ts`) into an in-memory log of the newest 12, kept verbatim and mapped to title, text, app, and time for `notifications` in the grid data. The log does not survive a server restart, and nothing is captured while the websocket is down. An empty log renders "No notifications yet".
- **The muse.ai channel message** comes from the Home Assistant text entity `input_text.muse_ai` (`MUSE_MESSAGE_ENTITY` in `src/lib/home-assistant.ts`), a single message slot carried as `museMessage` in the grid data. While the slot is non-empty its text renders verbatim, beside a lavender `MUSE` badge, as a pinned entry at the top of the notifications card; an empty, missing, or unavailable slot renders no entry. The dashboard never writes to it.
- **Cards recover on their own.** Polled data goes through `usePolledFeed` (`src/lib/grid/polled-feed.ts`), which holds the last good data through any failure, marks it stale (the header shows "Feed paused · as of …"), and replaces it on the next success; never clear good data on a failed read. Camera tiles hold their last good frame the same way (`src/lib/grid/still.ts`) and retry: at the next tick for a 1 Hz still, after 10 s for the slower ones and for event clips. A Frigate tile labels a held frame with its time once the frame is 10 s old. Every card sits in a `GridCardBoundary`, so a card that throws rests in its own slot and is remounted on the poll cadence. The weather card also carries an aurora notice from NOAA SWPC (`getAuroraNotice` in `src/lib/northern-lights.ts`, folded into the grid payload): a sky pill appears only when Kp 4+ is active or forecast for tonight / tomorrow night, and the card shows nothing about the aurora otherwise.

- **No fabricated data.** A slot whose source is not wired renders the lavender unconfigured state (`UnconfiguredState` in `src/components/grid/`): the DevOps strip while its feed has no source. Calendars have no slot: Home Assistant has no `calendar.*` entities, and the notifications feed occupies the Row 4 left slot. Values, images, events, and notifications are never invented to fill a slot.
- Pills and badges inside the grid use the pastel badge tokens (`--grid-pill-frog` / `--grid-pill-sky` / `--grid-pill-lavender` for routine and paused states; `--grid-pill-caution` / `--grid-pill-alert` fills only for genuine warnings); these fills are the same day and night. Lavender text uses `--grid-ink-lavender`, which flips; never use a pill fill as a text colour.
- The Diagonal Pastel Rim applies only to the Row 2 pair and the Row 5 comics card. Every other grid row is flat frosted glass (`.glass-panel`): the snow surface plus the 1px inset edge, no rim.

## 2. Parked: the masonry composition system

The masonry system in this section is parked: its code (`src/lib/masonry/`, `src/lib/widgets/`, `src/lib/composition/`, and the composition / ephemeral / alerts APIs) remains in the repo and its endpoints still answer, but the page does not render it. The rules in this section govern that system only.

### 1. The Frame and the Fill Invariant

- The layout surface is a **6-column masonry flow, 12 frame units tall** (`FRAME_COLS = 6`, `FRAME_HEIGHT_UNITS = 12` in `src/lib/masonry/types.ts`). One unit is one twelfth of the frame height; heights are fractional where a widget's natural size needs it.
- Widgets render at their **natural heights**, packed tight onto a skyline by `src/lib/masonry/pack.ts`. There is no row lattice and no hand-placed coordinates: the layout layer turns each placement into a percentage box inside `StandardFrame`. **Never** use arbitrary pixel heights (`h-[135px]`) or overflow scrollbars.
- **Invariant: complete fill.** Every composition must pack so that every column reaches the flow bottom within `FILL_TOLERANCE_UNITS` (0.1 units). Photo plates are the designated height absorber: the packer generates `photo-frame` fill tiles for any slack, and a composition may also place `photo-frame` explicitly, where it stretches from its resting position to the flow bottom. Never leave intentional blank space, and never render a widget overflowing the frame — the packer trims what cannot fit and reports it as overflow.

### 2. Arrangement and Protected Designs

1. **Urgent Alert Zone (conditional)**: when `/api/alerts` has active alerts, the top alert renders as a full-width band `ALERT_HEIGHT_UNITS` (2 units) tall above the flow, and the masonry flow packs into the remaining 10 units. The composition's tail is trimmed while an alert is active; nothing overflows the frame.
2. **The default arrangement is data.** `DEFAULT_COMPOSITION` in `src/lib/widgets/config.ts` follows the reference rhythm — utility strip (clock pill, full width), a trio of 2×2 data cards (Weather / Finances / Home Telemetry), hero art plate, and a bottom band (a status stack — office temperature over DevOps & Server Vitals — beside an iframe plate pointed at xkcd at two-thirds width) — as an ordered list of composition items, not as structure in code. Any composition that validates may replace it. Shared Notes / Now Playing stays registered for compositions that want it; it is not in the default arrangement.
3. **The clock pill is a protected design**: a small transparent tile with pastel styling and extra internal padding (`ClockDivider`). Do not flatten it into a plain card.
4. **Exactly one weather data widget.** The `weather` widget is the dashboard's single weather display, compact strip included. The hero is a pure art plate (`HeroArtPlate`: seasonal Froggy artwork only — full-bleed, no caption bar, no weather data); the artwork follows the theme, which the page-level `ThemeProvider` derives from the live weather condition and the clock.

### 3. Widgets, Footprints, and Composition

- **The registry is the catalog** (`src/lib/widgets/registry.ts`). Each widget declares `footprints` — the column spans it may occupy, each with a height and an optional min/max range — and a `heightBehaviour`: `natural` widgets render at their declared height; `absorber` widgets stretch to absorb slack (today only `photo-frame`). Rendering reads the registry's `component` field; there is no per-widget switch in the page.
- **A composition is data**: an ordered list of `{ widgetId, colSpan, height?, props? }` items. `src/lib/composition/validate.ts` is the swap gate — a composition is accepted only when every widget is registered, every item selects a declared footprint at a permitted height, no widget is placed twice, and the packing proof shows a complete fill with no overflow.
- **Item props are widget configuration.** An item may carry a `props` object: the widget's registry entry validates it at the swap gate (its `validateProps`), and the render layer passes it to the component. The `iframe` widget is the consumer today — its props are `{ src, title }`, an https URL and the frame's accessible name, so an agent can embed any https page without a code change. A frame that fails to load rests on the degraded placard.
- **Ephemeral widgets join the composition.** A widget pushed to `POST /api/widgets/ephemeral` packs as a natural item at its declared size; one that finds the frame full **displaces the composition's tail** (the last persistent items yield, via `packWithDisplacement`) rather than being dropped. On expiry it leaves every read and the photo fill reclaims its space.
- **Building a persistent widget**:
  1. Build the component inside `src/components/organisms/` wrapped in `<StandardWidget>`; give short footprints a compact form (rendered when the layout layer assigns size `small`/`medium`).
  2. Register it in `src/lib/widgets/registry.ts` with its `footprints`, `heightBehaviour`, and `refreshIntervalMs`.
  3. Place it in `DEFAULT_COMPOSITION` (`src/lib/widgets/config.ts`) or leave placement to agents via the composition API, and verify `pnpm test` (packing, validation, and default-composition tests) passes.
  4. Add a Storybook story (`.stories.tsx`).
- **One-off widgets stay code-free**: push to `POST /api/widgets/ephemeral` with a `size`, `kind` (`metric` | `list` | `markdown` | `image`), `payload`, and `expiresAt`. No code deploy required.

## 3. Theme & Visual Guardrails
- **No hardcoded hex colors**: Use semantic CSS tokens (`--surface-canvas`, `--surface-card`, `--ink-primary`, `--ink-muted`, `--pastel-frog`, `--pastel-sun`, `--pastel-sky`, `--pastel-lavender`, `--pastel-peach`, `--pastel-rose`).
- **The token system lives in `src/app/globals.css`** and is driven by the `data-season` / `data-weather` / `data-dark` attributes on the document root, which `ThemeProvider` sets for the parked masonry page, and by `data-day` on the `.dashboard-grid` root, which the sun sets for the rendered grid (§1). There is no other theming mechanism. Surfaces: `--surface-canvas`, `--surface-card`, `--surface-card-muted` (inner placards), `--surface-degraded` (resting/degraded placards), `--surface-mat` (frame matte ring and plate mats), with `--border-hairline` as the one border colour and `--ink-primary` / `--ink-secondary` / `--ink-muted` as the ink steps. Status meaning comes from `--accent-status-ok` / `--accent-status-warn` (and `--accent-primary`), not from raw pastels.
- **Radius scale**: `--radius-frame` (4px, the frame), `--radius-card` (1rem, cards), `--radius-plate` (6px, art plates and inner tiles), `--radius-pill` (clock and status pills only). Components take radii from the scale (`rounded-frame`, `rounded-card`, `rounded-plate`, `rounded-pill`); no ad-hoc radius values. The information grid uses its own density tokens (`--card-radius`, `--inner-radius`) in place of the card/plate scale.
- **One card primitive**: data widgets render in `StandardWidget` on the `.surface-card` recipe — a matte placard (solid `--surface-card` fill, hairline border, card radius and shadow). Components never write their own `backdrop-filter`, `rgba()`, or `color-mix()`; translucent and mixed surfaces are defined once as tokens in `globals.css`.
- **Glass**: `.froggy-glass-card` carries the diagonal pastel rim, masked to a 1.5px border. On the rendered grid there is one rim sheet: a single `--rim-sheet` gradient spanning the whole 1080×1920 frame, `--rim-critical-alert` at the frame's top-left running to `--rim-daylight-sun` at its bottom-right. Every rim border samples that sheet by position, so a border's colour follows from where the element sits on the screen. `GlassFrame` (`src/components/grid/GlassCard.tsx`) renders the `.dashboard-grid` root, measures every `GlassCard` and `GlassChip` against it, and sets `--sheet-w` / `--sheet-h` (the frame's size) and `--sheet-x` / `--sheet-y` (the frame's origin relative to the element, from `src/lib/grid/sheet.ts`), which the shared `::before` rim rule uses as its background size and position; an element with no measurement spans the gradient across its own box. The card's glow and ambient wash are cut from that sheet too: `.froggy-glass-card::after` draws the same slice under the card's content, blurred so it spills past the edge, and an alpha-only mask sets how much of it shows in the outer halo (`--glow-rim-outer`), along the inner edge (`--glow-rim-inner`) and across the glass (`--glow-rim-wash`). Those tokens are strengths, not colours: the light at any point on the page is the sheet's colour at that point. Only the neutral deep fill (`--glass-surface-deep`) belongs to each card; it resolves to `--glass-surface-light` by day. A rendered `GlassCard` must not clip its overflow, or it loses the halo. Interior tiles are `GlassChip`s, which let the card's wash through and carry a 1px border from the same rim sheet; never tint a card or tile rim, glow or wash independently, never run a rim-colour gradient across a card's own box, and never use `background-attachment: fixed`. On the rendered grid the rim applies only to the Row 2 pair and the Row 5 comics card; the other grid rows use `.glass-panel`, the flat snow fill (`--glass-surface-snow`, also `--glass-surface-light` by day) without the rim. The rim gradient is the same day and night. Text on glass uses the `--ink-glass` / `--ink-glass-muted` pair, which flips with the backdrop: inside `.dashboard-grid` it is the twilight pair at night and the dark pair by day. Camera scrims and grounds (`--camera-scrim`, `--camera-ground`), the comic mat (`--comic-mat-ground`), and the inset edge (`--grid-edge`) flip the same way. In the parked masonry system the glass card applies to the hero art plate and media cards; masonry data placards stay matte.
- **Art plates** carry the `.plate-mat` bevel (plate shadow, inset hairline, soft top bevel). The canvas (`.artistic-background`) carries a subtle vignette over its pastel washes and grain.
- **Numeric stability**: Apply `tabular-nums` to all live numbers, temperatures, currency, and timestamps.
- **Artwork is real, assigned, and never duplicated.** The only built-in artwork is the Froggy set (`src/lib/artwork/catalog.ts`, normalized WebP plates under `public/froggy/webp/`); photo frames additionally draw from the `/api/photos` catalog (a curated manifest when configured, the Froggy set otherwise). No hand-coded SVG scenes or generated data-URI stand-ins are presented as art. Per render, `ArtworkProvider` runs `assignArtwork` (`src/lib/artwork/assign.ts`) over the art-bearing slots — hero (reserved by theme), gallery plate, comic mat, then photo fill — and a slot only ever shows artworks no other slot holds; carousels rotate strictly inside their assigned set. A slot the pools cannot cover renders a typographic `ArtPlacard` that labels the pending plate as text. Manifest entries repeating an id or a source are dropped at parse time. Every media `<img>` sits in a layout-sized container with `object-cover` (`object-contain` on the comic mat) and falls back to the placard on load error.
- **Icons come from one component.** Widget headers render `DashboardIcon` (`src/components/atoms/DashboardIcon.tsx`) at the scale sizes (`xs` 12px, `sm` 14px, `md` 16px; nothing over 20px), `currentColor`, consistent stroke, `aria-hidden` when decorative. No inline SVG glyphs in widgets; every glyph is drawn once in `DashboardIcon` — each widget family passes its own `name` (weather, home, finance, server, sparkle, comic, art) and the clover remains the brand mark: the default glyph and the clock pill's mark (`CloverIcon` remains only as the clock pill's className-sized wrapper over the same paths).
- **Degraded states**: Missing/offline data MUST render `<DegradedPlaceholder />`—never `NaN`, `undefined`, or red error flashes. Grid cards render the grid's lavender unconfigured state (`UnconfiguredState`) for unwired sources instead of the placard. The placeholder has two forms on the matte degraded surface with a hairline border (never a dashed error frame): the standard vertical placard (capped sleepy-frog medallion, optional title, one-line status) and the compact horizontal placard (32px framed sleepy-frog thumbnail + title + one-line status, e.g. "Feed paused") that `StandardWidget` renders at compact footprints. A last-known timestamp line renders only when the caller passes one it actually holds in state.
- **Accessibility**: Maintain `>= 4.5:1` text contrast across all season/weather themes and both grid modes, and respect `prefers-reduced-motion`.

## 4. Agent API Contracts

The composition, catalog, ephemeral, and alerts endpoints in this section belong to the parked masonry system: they still answer and hold state, but the rendered page does not consume them. The rendered grid reads `GET /api/grid` (the Home Assistant data behind every grid row), `GET /api/grid/stream` (the same envelope as `grid` server-sent events, with `ping` events between), `GET /api/cameras/frigate/<entityId>` (Frigate stills for the configured tile entities only), and the Frigate event endpoints under `GET /api/cameras/frigate/<entityId>/event`, and `GET /api/community-events` (the aggregated community events feed); all answer the same success/error envelope.

Agents drive the dashboard over JSON APIs. They answer `{ "status": "success", "data": ... }` on success and `{ "status": "error", "error": ... }` with a 400 on an invalid body. Pushed state is held by the standalone server (in memory, with optional JSON file persistence via `ALERTS_STORE_PATH` / `EPHEMERAL_STORE_PATH` / `COMPOSITION_STORE_PATH`) and is lost on a restart unless persistence is configured.

### Composition — `/api/widgets/composition`

The composition is the ordered widget set the page renders. `GET` returns `{ composition, effective, source }`: the stored override (or `null`), the composition actually in effect, and whether it came from the store or the default. `POST` replaces the override after validation; `DELETE` clears it, restoring the default composition.

```bash
curl -X POST "$DASHBOARD_URL/api/widgets/composition" \
  -H 'Content-Type: application/json' \
  -d '{ "items": [
    { "widgetId": "clock", "colSpan": 2 },
    { "widgetId": "life-work-status", "colSpan": 4 },
    { "widgetId": "hero-art", "colSpan": 6 },
    { "widgetId": "weather", "colSpan": 6 }
  ] }'
```

| Field | Contract |
|---|---|
| `items` | Array of `{ widgetId, colSpan, height?, props? }`, in packing order. |
| `widgetId` | Must exist in the widget catalog; each widget at most once. The `ephemeral-agent` template cannot be placed. |
| `colSpan` | Must be a column span the widget declares a footprint for (see the catalog). |
| `height` | Optional; must lie inside the footprint's permitted range. Absorber widgets (`photo-frame`) accept any height at or above their minimum and stretch to fill. |
| `props` | Optional per-item configuration object, validated against the widget's props contract when it declares one. The `iframe` widget requires `{ src, title }`: `src` an https URL, `title` a non-empty string. Widgets without a contract ignore `props`. |

A rejected composition answers 400 with an `errors` array naming every problem, including a failed packing proof (a widget that does not fit, or a fill that cannot complete). Nothing is stored on rejection. A stored composition that later stops validating (a registry change) falls back to the default composition at render time.

### Widget catalog — `/api/widgets/catalog`

`GET` lists every registered widget with its `footprints`, `heightBehaviour`, `persistence`, `refreshIntervalMs`, and `fallback` — the menu a composition is built from.

### Ephemeral widgets — `/api/widgets/ephemeral`

`POST` stores a one-off widget until it expires; it joins the page composition, displacing the composition's tail when the frame is full. Re-posting the same `id` replaces it. `GET` lists the active (unexpired) widgets. `DELETE ?id=<id>` removes one widget; `DELETE` with no `id` removes all of them.

```bash
curl -X POST "$DASHBOARD_URL/api/widgets/ephemeral" \
  -H 'Content-Type: application/json' \
  -d '{
    "id": "qe2-cam",
    "title": "QEII at Highway 566",
    "size": "6x2",
    "kind": "image",
    "payload": { "url": "https://511.alberta.ca/map/Cctv/184", "caption": "QEII looking north" },
    "accent": "sky",
    "expiresAt": "2026-12-21T20:00:00.000Z"
  }'
```

| Field | Contract |
|---|---|
| `id` | Letters, digits, dashes, underscores; starts with a letter or digit; max 64 characters. |
| `title` | Non-empty string, max 120 characters. Shown in the widget header. |
| `size` | One of `2x1`, `2x2`, `3x2`, `6x2`. |
| `kind` | One of `metric`, `list`, `markdown`, `image`. |
| `accent` | Optional; one of `frog`, `sun`, `sky`, `lavender`, `peach`. Defaults to `frog`. |
| `expiresAt` | ISO 8601 date string, in the future. Expired widgets drop out of `GET` and off the page automatically. |

`payload` per `kind`:

- `metric`: `{ "label": string, "value": string | number, "subtext"?: string }`
- `list`: `{ "items": string[1..10] }`
- `markdown`: `{ "text": string }` — a safe subset only: `#` / `##` headings, `- ` bullet lists, paragraphs, and `**bold**`. Markup is rendered as literal text, never as HTML.
- `image`: `{ "url": string, "caption"?: string, "alt"?: string }` — `url` must be `http(s)`.

### Urgent alerts — `/api/alerts`

`POST` raises an alert into the Urgent Alert Zone. `GET` lists active alerts. `DELETE ?id=<id>` removes one; `DELETE` with no `id` clears all.

```bash
curl -X POST "$DASHBOARD_URL/api/alerts" \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "QEII is icy at Balzac",
    "detail": "Traffic cameras show snow-covered lanes.",
    "severity": "warning",
    "ttlSeconds": 1800
  }'
```

| Field | Contract |
|---|---|
| `title` | Required, non-empty string. |
| `severity` | Required; one of `critical`, `warning`, `info`. Priority derives from severity unless `priority` is given. |
| `ttlSeconds` | Optional; defaults to 900. The alert expires `ttlSeconds` after it is posted. |
| `detail`, `source`, `id` | Optional strings. A supplied `id` makes re-posting replace the existing alert. |
