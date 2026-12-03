import { NOTIFY, organizationsService } from '../organizations/organizations.service.js';
import { Router } from 'express';
import { badRequest, notFound } from '../../lib/errors.js';
import { idSchema, parse, textSchema, z } from '../../lib/validation.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { bookingsRepository } from '../bookings/bookings.repository.js';
import { reviewsRepository } from './reviews.repository.js';

const createReviewSchema = z.object({
  booking_id: idSchema,
  rating: z.coerce.number().int().min(1, 'Số sao từ 1 đến 5').max(5, 'Số sao từ 1 đến 5'),
  comment: textSchema(1000),
});

export const reviewsRouter = Router();

/** Người chơi đánh giá sau khi đơn hoàn thành */
reviewsRouter.post('/', requireAuth(), async (req, res) => {
  const user = currentUser(req);
  const input = parse(createReviewSchema, req.body);
  const booking = await bookingsRepository.findById(input.booking_id);
  if (booking?.user_id !== user.id) return notFound('Không tìm thấy đơn');
  if (booking.status !== 'completed') badRequest('Chỉ đánh giá được sau khi đã chơi xong');
  if (await reviewsRepository.existsForBooking(booking.id)) badRequest('Bạn đã đánh giá đơn này');

  await reviewsRepository.create({
    venueId: booking.venue_id,
    userId: user.id,
    bookingId: booking.id,
    rating: input.rating,
    comment: input.comment,
  });
  await organizationsService.notifyVenueTeam(booking.venue_id, NOTIFY.reviews, {
    title: `⭐ Đánh giá mới ${input.rating} sao`,
    body: input.comment.slice(0, 120),
    link: '/owner/reviews',
  });
  res.json({ ok: true });
});
