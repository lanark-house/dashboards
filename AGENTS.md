<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Commit Conventions

Always use semantic / conventional commits when making commits in this repository. Follow the [Conventional Commits specification](https://www.conventionalcommits.org/):

- `feat:` for new features (triggers minor version bump, e.g. v0.1.0 -> v0.2.0)
- `fix:` for bug fixes (triggers patch version bump, e.g. v0.1.0 -> v0.1.1)
- `perf:`, `refactor:`, `test:`, `tests:` (triggers patch version bump)
- `docs:`, `chore:`, `style:`, `ci:`, `build:` for other changes
- Include `BREAKING CHANGE:` in footer or commit body to indicate breaking changes (triggers major version bump)

# Dashboard Grid & Widget Architecture Rules

This dashboard runs on a portrait 9:16 display (1080×1920) deployed to `lanark.house` via `/kustomize`.
`bootc/` is a frozen display appliance—do not modify `bootc/` for UI or widget changes.

## 1. Strict 6×12 Static Grid Contract
- The viewport is a **6-column × 12-row** CSS Grid (`GRID_COLS = 6`, `GRID_ROWS = 12`).
- **Never** use arbitrary pixel heights (`h-[135px]`), overflow scrollbars, or absolute positioning to bypass the grid.
- Every widget MUST declare an integer `(colSpan, rowSpan)` footprint from the allowed sizes: `1×1`, `2×1`, `2×2`, `3×2`, `6×1`, `6×2`.

## 2. Zones & Placement Rules
1. **Urgent Alert Zone (Top, `6×2`, conditional)**:
   - Reserved exclusively for active urgent alerts from `/api/alerts`.
   - When active, it occupies Rows 1–2 full width and shifts lower zones down by 2 rows (trimming bottom backfill/dynamic overflow—never overflowing Row 12).
2. **Static Top Zone (Eye Level)**:
   - Anchored coordinates `(col, row)` for high-utility persistent telemetry (Weather Froggy Hero, Clock, Home Telemetry, Finances, Life/Work Status).
   - Static placements must never overlap or exceed grid bounds.
3. **Dynamic Bottom Zone**:
   - Auto-placed masonry-like stack for lower-priority persistent widgets (comics, art) and ephemeral one-off agent widgets.
4. **Photo Frame Backfill (Always-Full Guarantee)**:
   - Any unoccupied grid cells are automatically filled by `PhotoFrameWidget` via `src/lib/grid/backfill.ts`. Never leave intentional blank space.

## 3. Building Widgets (Persistent vs. One-Off)
- **One-Off / Ephemeral Widgets (Preferred for temporary agent tasks)**:
  - Push directly to `POST /api/widgets/ephemeral` with a `size`, `kind` (`metric` | `list` | `markdown` | `image`), `payload`, and `expiresAt`. No code deploy required.
- **Persistent Widgets (Codebase)**:
  1. Build the component inside `src/components/organisms/` wrapped in `<StandardWidget>`.
  2. Register it in `src/lib/widgets/registry.ts` with its `allowedSizes`, `zone`, and `refreshIntervalMs`.
  3. Add its placement to `src/lib/widgets/config.ts` and verify `pnpm test` (grid collision/bounds tests) passes.
  4. Add a Storybook story (`.stories.tsx`).

## 4. Theme & Visual Guardrails
- **No hardcoded hex colors**: Use semantic CSS tokens (`--surface-canvas`, `--surface-card`, `--ink-primary`, `--ink-muted`, `--pastel-frog`, `--pastel-sun`, `--pastel-sky`, `--pastel-lavender`, `--pastel-peach`, `--pastel-rose`).
- **Numeric stability**: Apply `tabular-nums` to all live numbers, temperatures, currency, and timestamps.
- **Degraded states**: Missing/offline data MUST render `<DegradedPlaceholder />`—never `NaN`, `undefined`, or red error flashes.
- **Accessibility**: Maintain `>= 4.5:1` text contrast across all season/weather themes and respect `prefers-reduced-motion`.
