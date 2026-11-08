/**
 * offers — carrier insert, customer comparison, accept, and withdraw.
 *
 * There is no create RPC. Insert only:
 *   request_id, carrier_id, trip_id, price_sar, proposed_pickup_at.
 * The on_offer_created trigger checks the request, the trip, the fit,
 * and the pickup time, then moves an 'open' request to 'offered'.
 * Unique index one_pending_offer_per_carrier: one pending offer per
 * carrier per request. Other carriers may also have a pending offer.
 * While status is 'pending', the carrier may update only price_sar and
 * proposed_pickup_at. Do not write status from the client.
 *
 * supabase.rpc('get_offers', { p_request })
 *   Returns offer_id, carrier_name, carrier_phone, vehicle_type, price_sar,
 *   proposed_pickup_at, status. Only pending and accepted, ordered by price.
 * supabase.rpc('accept_offer', { p_offer })
 * supabase.rpc('withdraw_offer', { p_offer })
 *
 * Do not call Supabase in preview mode.
 */

export {}
