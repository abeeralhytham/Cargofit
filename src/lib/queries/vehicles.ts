/**
 * vehicles — the carrier's own vehicles (UC-08).
 *
 * Direct insert, update, and delete. RLS: carrier_id = auth.uid(), and
 * writes also require has_role('carrier'). There is no vehicle RPC.
 * Columns: vehicle_type (text, not an enum), plate_number (unique),
 * cargo_length_cm, cargo_width_cm, cargo_height_cm, max_payload_kg.
 * Cargo dimensions and payload must be greater than 0.
 *
 * Frontend phase: preview/mock CRUD lives in src/lib/preview-vehicles.ts.
 * Do not call Supabase in preview mode.
 */

export {}
