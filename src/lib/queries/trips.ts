/**
 * trips — carrier's own trips, plus compatible requests for one trip.
 *
 * There is no create or complete RPC. The carrier manages their own rows
 * (RLS). Insert carrier_id, vehicle_id, origin_city, destination_city,
 * departure_date, arrival_date, available_weight_kg, available_volume_m3.
 * status defaults to 'active'. validate_trip checks the vehicle owner,
 * payload, cargo volume, and (on insert) that departure is not in the past.
 * origin_city must differ from destination_city. arrival_date >= departure_date.
 * trip_status is active | completed | cancelled. Unlike request status, the
 * schema does not lock trips.status behind an RPC.
 *
 * supabase.rpc('compatible_requests', { p_trip })
 *   The trip must belong to the caller and be active.
 *   Returns request_id, pickup_city, destination_city, preferred_pickup_date,
 *   package_count, total_weight_kg, total_volume_m3, route_rank,
 *   days_from_departure, offer_sent.
 *   route_rank: 0 same cities, 1 one city matches, 2 neither.
 *
 * Do not call Supabase in preview mode.
 */

export {}
