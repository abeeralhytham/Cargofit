# Contributing

## Folder map

| Path | What goes here |
| --- | --- |
| `src/app` | Screens and layouts only. One file per route. |
| `src/components/ui` | Small shared controls: button, field, card, screen, badge, empty state. |
| `src/components/shared` | Pieces used by both roles, such as the status badge. |
| `src/components/customer` | Components used only by customer screens. |
| `src/components/carrier` | Components used only by carrier screens. |
| `src/lib/queries` | All Supabase reads and writes, one file per entity. |
| `src/lib/i18n/en.ts` | Every user-visible English string. |
| `src/lib/i18n/ar.ts` | Every user-visible Arabic string. |
| `src/lib/constants.ts` | Label and color for each schema enum. |
| `src/lib/format.ts` | Dates (Asia/Riyadh), SAR, size, weight, volume. |
| `src/providers` | Auth session and profile. |
| `src/theme` | Colors, spacing, type. One accent color. |
| `src/features/phase2` | Reserved. No Phase 1 code. |

## Naming

- Component files are PascalCase: `StatusBadge.tsx`.
- Route files are kebab-case: `new-request.tsx`. A dynamic id is `[id].tsx`.
- Do not hard-code `left` or `right` in styles. Use `start` and `end`, or equal padding on both sides, so a later Arabic layout can flip.

## Data and security

The database schema lives in the separate `cargofit_database` repository. Do not invent tables, columns, or enum values.

- Use the anon key only. Never ship the service role key.
- All reads and writes go through `src/lib/queries`.
- Use the database RPC functions for actions.
- Status fields are not writable from the client.
- Show shipment numbers with `formatShipmentRef`.

## Branches and commits

Work on a feature branch and open a pull request to `main`. Write commit messages in [Conventional Commits](https://www.conventionalcommits.org/) form (`feat`, `fix`, `chore`).
