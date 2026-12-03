/** Kiểm tra cụm sân / sân / đơn thuộc tổ chức đang làm việc */
import type { Booking, Court } from '@sango/shared';
import { forbidden, notFound } from '../../lib/errors.js';
import { bookingsRepository } from '../bookings/bookings.repository.js';
import { courtsRepository, venuesRepository, type VenueRow } from '../venues/venues.repository.js';
import type { OrgContext } from './org-context.js';

export async function ownVenue(ctx: OrgContext, venueId: number): Promise<VenueRow> {
  const venue = await venuesRepository.findById(venueId);
  if (!venue) return notFound('Không tìm thấy cụm sân');
  if (venue.organization_id !== ctx.org.id) forbidden('Cụm sân không thuộc tổ chức của bạn');
  if (ctx.venueScope && !ctx.venueScope.includes(venue.id))
    forbidden('Bạn không được giao quản lý cụm sân này');
  return venue;
}

export async function ownCourt(ctx: OrgContext, courtId: number): Promise<{ court: Court; venue: VenueRow }> {
  const court = await courtsRepository.findById(courtId);
  if (!court) return notFound('Không tìm thấy sân');
  return { court, venue: await ownVenue(ctx, court.venue_id) };
}

export async function ownBooking(ctx: OrgContext, bookingId: number): Promise<Booking> {
  const booking = await bookingsRepository.findById(bookingId);
  if (!booking) return notFound('Không tìm thấy đơn');
  await ownVenue(ctx, booking.venue_id);
  return booking;
}

/** Id các cụm sân của tổ chức, hoặc chỉ 1 cụm nếu có venueId */
export async function orgVenueIds(ctx: OrgContext, venueId?: number): Promise<number[]> {
  if (venueId) return [(await ownVenue(ctx, venueId)).id];
  const ids = await venuesRepository.idsByOrg(ctx.org.id);
  return ctx.venueScope ? ids.filter((id) => ctx.venueScope?.includes(id)) : ids;
}
