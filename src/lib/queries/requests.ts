/**
 * shipment_requests — reads and the customer actions that have an RPC.
 *
 * Select the signed-in customer's rows (RLS: can_see_request).
 * There is no create RPC. Insert only these columns:
 *   customer_id, pickup_address, pickup_city, pickup_lat, pickup_lng,
 *   destination_address, destination_city, destination_lat, destination_lng,
 *   preferred_pickup_date.
 * Update, only while status = 'open', and only:
 *   pickup_address, pickup_city, pickup_lat, pickup_lng,
 *   destination_address, destination_city, destination_lat, destination_lng,
 *   preferred_pickup_date.
 * Do not write status, accepted_offer_id, cancel_reason, or cancelled_by.
 *
 * supabase.rpc('reopen_request', { p_request })
 *   Only when status is 'offered'. Rejects pending offers and returns the
 *   request to 'open' so it can be edited.
 * supabase.rpc('cancel_request', { p_request, p_reason })
 *   Customer may cancel when status is 'open', 'offered', or 'confirmed'.
 *   After pickup the database rejects the call.
 *
 * Do not call Supabase in preview mode.
 */

export {}
