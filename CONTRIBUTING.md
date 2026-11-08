# Contributing

The schema in `cargofit_dashboard/supabase/schema.sql` wins over any note in this file if they ever disagree. Do not edit that schema from the mobile app.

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

- Use the anon key only. Never ship the service role key.
- Read and write through `src/lib/queries`. Screens should not call Supabase directly once those functions exist.
- If the schema has a function for an action, call `supabase.rpc`. Do not reimplement it with extra updates.
- Otherwise insert or update only the columns the schema grants, and only where the RLS policy allows it.
- Request status, offer status, profile role, and account status are not writable from the client. `status_history` is read-only.
- `vehicle_type` is plain text, not an enum.
- One pending offer is allowed per carrier per request (`one_pending_offer_per_carrier`), not one per request.
- A customer can edit a request directly only while it is `open`. An `offered` request must be reopened with `reopen_request` first. `cancel_request` is allowed for `open`, `offered`, and `confirmed`.
- A carrier may update `price_sar` and `proposed_pickup_at` on a pending offer. Withdrawal is `withdraw_offer`.
- Trip status (`active`, `completed`, `cancelled`) is a direct update. There is no trip RPC. `advance_shipment_status` is only `confirmed` → `picked_up` → `in_transit` → `delivered`.
- In preview mode, do not call Supabase. Handle loading, empty, and error states on every list, and add pull-to-refresh.

Admin functions `set_account_status` and `active_shipment_count` belong to the web dashboard.

## Navigation

There is no `src/app/index.tsx`. Both role homes are the index of their own tabs, and a root index would share the URL `/` with them. The root layout sends people to login, the customer tabs, or the carrier tabs.

To add a screen:

1. Add a kebab-case file under the right group in `src/app`.
2. If it needs a header, set that in the group `_layout.tsx`.
3. Add strings to `src/lib/i18n/en.ts`.
4. Add a row to the table below.

To add a tab:

1. Add the file under `(tabs)`.
2. Add a `Tabs.Screen` in that folder’s `_layout.tsx`.
3. Add the label to `en.tabs`.

## Screen ownership

Owner is blank until someone claims the screen. Foundation means sign-in, routing, or sign-out already works. Placeholder means the screen is only a title and an empty state.

| Screen | Use case | Owner | Status |
| --- | --- | --- | --- |
| Login | UC-02 |  | Foundation |
| Register | UC-01 |  | Foundation |
| My requests | UC-04 |  | Placeholder |
| New request | UC-03 |  | Placeholder |
| Request details | UC-04, UC-05, UC-06, UC-07 |  | Placeholder |
| Customer profile |  |  | Foundation |
| My trips | UC-09 |  | Placeholder |
| Browse requests | UC-10, UC-11 |  | Placeholder |
| My offers | UC-12 |  | Placeholder |
| Vehicles | UC-08 |  | Placeholder |
| Carrier profile |  |  | Foundation |
| Trip details | UC-09 |  | Placeholder |
| Shipment tracking | UC-07, UC-13 |  | Placeholder |
