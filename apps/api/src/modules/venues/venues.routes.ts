import type { VenueDetail } from '@sango/shared';
import { Router } from 'express';
import { notFound } from '../../lib/errors.js';
import { nowVN, todayVN } from '../../lib/time.js';
import { dateSchema, idSchema, optional, parse } from '../../lib/validation.js';
import { bookingsRepository } from '../bookings/bookings.repository.js';
import { favoritesRepository } from '../favorites/favorites.repository.js';
import { matchesRepository } from '../matches/matches.repository.js';
import { reviewsRepository } from '../reviews/reviews.repository.js';
import { vouchersRepository } from '../vouchers/vouchers.repository.js';
import { organizationsRepository } from '../organizations/organizations.repository.js';
import { addonsRepository } from '../addons/addons.js';
import { isEnabled } from '../features/features.js';
import { courtsRepository, toVenue, venuesRepository } from './venues.repository.js';
import { searchQuerySchema, searchVenues } from './venues.search.js';

export const venuesRouter = Router();

venuesRouter.get('/', async (req, res) => {
  const filters = parse(searchQuerySchema, req.query);
  const favorites = new Set(req.user ? await favoritesRepository.venueIds(req.user.id) : []);
  res.json(await searchVenues(filters, favorites));
});

venuesRouter.get('/:id', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const row = await venuesRepository.findById(id);
  const user = req.user;
  const isMember =
    !!user &&
    row?.organization_id != null &&
    !!(await organizationsRepository.roleOf(row.organization_id, user.id));
  const canSeeHidden = isMember || user?.role === 'admin';
  if (!row || (!(await venuesRepository.isOpen(row)) && !canSeeHidden)) notFound('Không tìm thấy cụm sân');

  const date = parse(optional(dateSchema), req.query.date) ?? todayVN();
  const { bank_info: _private, ...venue } = toVenue(row);
  const rating = await venuesRepository.rating(id);

  const detail: VenueDetail = {
    venue: {
      ...venue,
      owner_name: await venuesRepository.ownerName(venue.owner_id),
      organization: await organizationsRepository.findPublicById(venue.organization_id),
      rating: rating.avg,
      review_count: rating.n,
      is_favorite: user ? await favoritesRepository.has(user.id, id) : false,
    },
    date,
    now: nowVN(),
    courts: await courtsRepository.listByVenue(id, true),
    booked: await bookingsRepository.bookedSlots(id, date),
    reviews: await reviewsRepository.listByVenue(id),
    matches: await matchesRepository.openAtVenue(id, todayVN()),
    vouchers: await vouchersRepository.availableFor(id, todayVN()),
    addons: isEnabled('upsell') ? await addonsRepository.listByVenue(id, true) : [],
  };
  res.json(detail);
});
