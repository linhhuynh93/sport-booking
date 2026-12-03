import { Router } from 'express';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { idSchema, parse } from '../../lib/validation.js';
import { cancelSchema, createBookingSchema, quoteSchema } from './bookings.schemas.js';
import { bookingsRepository } from './bookings.repository.js';
import { bookingsService } from './bookings.service.js';

export const bookingsRouter = Router();

/** Báo giá trước khi đặt (công khai) */
bookingsRouter.post('/quote', (req, res) => {
  res.json(bookingsService.quote(parse(quoteSchema, req.body), req.user));
});

bookingsRouter.post('/bookings', requireAuth(), (req, res) => {
  res.json(bookingsService.create(currentUser(req), parse(createBookingSchema, req.body)));
});

bookingsRouter.get('/my/bookings', requireAuth(), (req, res) => {
  res.json(bookingsRepository.listByUser(currentUser(req).id));
});

bookingsRouter.post('/bookings/:id/cancel', requireAuth(), (req, res) => {
  const { reason } = parse(cancelSchema, req.body);
  res.json(bookingsService.cancel(currentUser(req), parse(idSchema, req.params.id), reason));
});
