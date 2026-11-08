/**
 * packages — lines on a shipment request (UC-03).
 *
 * No package RPC. Insert, update, and delete are allowed only while the
 * parent request is still 'open' (owns_request with p_only_open).
 * Columns: request_id, description, length_cm, width_cm, height_cm,
 * weight_kg, quantity, dimension_source.
 * Dimensions and weight must be > 0. quantity >= 1.
 * For this phase set dimension_source to 'manual'. 'estimated' is Phase 2.
 *
 * Do not call Supabase in preview mode.
 */

export {}
