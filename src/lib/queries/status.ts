/**
 * status_history — read-only timeline (UC-07, UC-13).
 *
 * Select rows for a request the user can see. Order by changed_at.
 * Authenticated users cannot insert, update, or delete history.
 * Triggers and the RPCs write the rows.
 *
 * supabase.rpc('advance_shipment_status', { p_request })
 *   Only the carrier on the accepted offer.
 *   confirmed → picked_up → in_transit → delivered.
 *   Returns the new request_status.
 *
 * Do not call Supabase in preview mode.
 */

export {}
