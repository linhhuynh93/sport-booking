import { Router } from 'express';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { idSchema, parse } from '../../lib/validation.js';
import { cancelSchema, createBookingSchema, quoteSchema } from './bookings.schemas.js';
import { bookingsRepository } from './bookings.repository.js';
import { bookingsService } from './bookings.service.js';

export const bookingsRouter = Router();

/** Báo giá trước khi đặt (công khai) */
bookingsRouter.post('/quote', async (req, res) => {
  res.json(await bookingsService.quote(parse(quoteSchema, req.body), req.user));
});

bookingsRouter.post('/bookings', requireAuth(), async (req, res) => {
  res.json(await bookingsService.create(currentUser(req), parse(createBookingSchema, req.body)));
});

bookingsRouter.get('/my/bookings', requireAuth(), async (req, res) => {
  res.json(await bookingsRepository.listByUser(currentUser(req).id));
});

bookingsRouter.post('/bookings/:id/cancel', requireAuth(), async (req, res) => {
  const { reason } = parse(cancelSchema, req.body);
  res.json(await bookingsService.cancel(currentUser(req), parse(idSchema, req.params.id), reason));
});
