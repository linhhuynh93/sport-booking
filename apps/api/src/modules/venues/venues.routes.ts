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

venuesRouter.get('/', (req, res) => {
  const filters = parse(searchQuerySchema, req.query);
  const favorites = new Set(req.user ? favoritesRepository.venueIds(req.user.id) : []);
  res.json(searchVenues(filters, favorites));
});

venuesRouter.get('/:id', (req, res) => {
  const id = parse(idSchema, req.params.id);
  const row = venuesRepository.findById(id);
  const user = req.user;
  const isMember =
    !!user && row?.organization_id != null && !!organizationsRepository.roleOf(row.organization_id, user.id);
  const canSeeHidden = isMember || user?.role === 'admin';
  if (!row || (!venuesRepository.isOpen(row) && !canSeeHidden)) notFound('Không tìm thấy cụm sân');

  const date = parse(optional(dateSchema), req.query.date) ?? todayVN();
  const { bank_info: _private, ...venue } = toVenue(row);
  const rating = venuesRepository.rating(id);

  const detail: VenueDetail = {
    venue: {
      ...venue,
      owner_name: venuesRepository.ownerName(venue.owner_id),
      organization: organizationsRepository.findPublicById(venue.organization_id),
      rating: rating.avg,
      review_count: rating.n,
      is_favorite: user ? favoritesRepository.has(user.id, id) : false,
    },
    date,
    now: nowVN(),
    courts: courtsRepository.listByVenue(id, true),
    booked: bookingsRepository.bookedSlots(id, date),
    reviews: reviewsRepository.listByVenue(id),
    matches: matchesRepository.openAtVenue(id, todayVN()),
    vouchers: vouchersRepository.availableFor(id, todayVN()),
    addons: isEnabled('upsell') ? addonsRepository.listByVenue(id, true) : [],
  };
  res.json(detail);
});
