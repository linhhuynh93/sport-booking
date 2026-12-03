/** Kiểm tra cụm sân / sân / đơn thuộc tổ chức đang làm việc */
import type { Booking, Court } from '@sango/shared';
import { forbidden, notFound } from '../../lib/errors.js';
import { bookingsRepository } from '../bookings/bookings.repository.js';
import { courtsRepository, venuesRepository, type VenueRow } from '../venues/venues.repository.js';
import type { OrgContext } from './org-context.js';

export function ownVenue(ctx: OrgContext, venueId: number): VenueRow {
  const venue = venuesRepository.findById(venueId);
  if (!venue) return notFound('Không tìm thấy cụm sân');
  if (venue.organization_id !== ctx.org.id) forbidden('Cụm sân không thuộc tổ chức của bạn');
  if (ctx.venueScope && !ctx.venueScope.includes(venue.id))
    forbidden('Bạn không được giao quản lý cụm sân này');
  return venue;
}

export function ownCourt(ctx: OrgContext, courtId: number): { court: Court; venue: VenueRow } {
  const court = courtsRepository.findById(courtId);
  if (!court) return notFound('Không tìm thấy sân');
  return { court, venue: ownVenue(ctx, court.venue_id) };
}

export function ownBooking(ctx: OrgContext, bookingId: number): Booking {
  const booking = bookingsRepository.findById(bookingId);
  if (!booking) return notFound('Không tìm thấy đơn');
  ownVenue(ctx, booking.venue_id);
  return booking;
}

/** Id các cụm sân của tổ chức, hoặc chỉ 1 cụm nếu có venueId */
export function orgVenueIds(ctx: OrgContext, venueId?: number): number[] {
  if (venueId) return [ownVenue(ctx, venueId).id];
  const ids = venuesRepository.idsByOrg(ctx.org.id);
  return ctx.venueScope ? ids.filter((id) => ctx.venueScope?.includes(id)) : ids;
}
