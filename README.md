# CARGOFIT

Mobile app for the CARGOFIT marketplace. Customers post partial-load shipment requests, compare offers, and track shipments. Carriers register vehicles, publish trips with spare capacity, and send offers. Admins use the web dashboard, not this app.

This repository is the foundation: auth, role navigation, and empty screens. Teammates build the screen features. The database schema in `cargofit_dashboard/supabase/schema.sql` is the source of truth. Do not invent tables, columns, or enum values.

## Install

```bash
cd cargofit_app
npm install
```

## Run

```bash
npx expo start
```

Open the project in Expo Go (Android or iOS). This foundation does not need a development build.

## Preview mode

You can click through the app before adding Supabase keys.

Leave `.env` unset. On the login and register screens you will see “Supabase is not configured — preview mode”, the real submit buttons are disabled, and two buttons appear: **Preview as Customer** and **Preview as Carrier**. They set an in-memory profile (role customer or carrier, account status active, name “Preview User”). Nothing is sent over the network. A banner, “Preview mode — not connected”, stays at the top of every signed-in screen. Sign out returns to the login screen.

Preview is hidden once both `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are non-empty, and it is also hidden in production builds (`__DEV__` is false). The logic lives in `src/lib/preview.ts` and `src/providers/auth-provider.tsx` so it can be removed later.

## Environment

Copy `.env.example` to `.env` and fill in both values. `.env` is gitignored. Do not commit it, and never put the service role key in this app.

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

## Test accounts

Create these two users in Supabase → Authentication → Users. Do not put passwords in this repository.

- `customer@example.com` — role `customer`
- `carrier@example.com` — role `carrier`

The register screen can create them as well. It sends `full_name`, `phone`, and `role` in the sign-up metadata. The database trigger `handle_new_user` accepts only `customer` or `carrier`. Admins are promoted in the database and must use the web dashboard.

## Email confirmation

If registration does not open a session, Supabase is waiting for the user to confirm their email. The register screen tells them to check their email.

During development you can turn confirmation off: Supabase Dashboard → Authentication → Sign In / Providers → Email → disable **Confirm email**.

## Phase 2

Dimension estimation (ARKit / ARCore), the packing-service client (FastAPI), and the 3D loading view are reserved in `src/features/phase2`. There is no code there yet. Those features need native modules and will not run in Expo Go.

## Where to work

See `CONTRIBUTING.md` for the folder map, naming, and the screen list.
