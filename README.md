# Cargofit

Cargofit is a mobile marketplace for partial-load road freight. Customers post shipment requests, compare and accept offers, and track status. Carriers register vehicles, publish trips, browse compatible requests, send offers, and update shipment status. Admins use the web dashboard.

## Tech stack

- Expo / React Native
- TypeScript
- Expo Router
- Supabase (Auth, PostgreSQL, Row Level Security)

## Getting started

From this directory:

```bash
npm install
```

Copy `.env.example` to `.env` and set both values. Use the anon key only. Do not put the service role key in this app.

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

Start the app and open it in Expo Go (Android or iOS):

```bash
npx expo start
```

## Preview mode

Without Supabase keys, the app runs in preview mode. The login and register screens offer **Preview as Customer** and **Preview as Carrier**, which open a local profile and send nothing over the network. A banner stays on signed-in screens until both environment variables are set. Preview mode is not included in production builds.

## Test data

Customers, carriers, vehicles, trips, and shipments are created by the seed script in the `cargofit_database` repository.

## Phase 2

Phase 2 adds dimension estimation, a packing service, and a 3D loading view.
