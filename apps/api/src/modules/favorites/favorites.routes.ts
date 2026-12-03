import type { FavoriteVenue } from '@sango/shared';
import { Router } from 'express';
import { notFound } from '../../lib/errors.js';
import { idSchema, parse } from '../../lib/validation.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { courtsRepository, venuesRepository } from '../venues/venues.repository.js';
import { favoritesRepository } from './favorites.repository.js';

export const favoritesRouter = Router();
favoritesRouter.use(requireAuth());

favoritesRouter.get('/', (req, res) => {
  const list: FavoriteVenue[] = favoritesRepository.listVenues(currentUser(req).id).map((v) => ({
    ...v,
    rating: venuesRepository.rating(v.id).avg,
    sports: [...new Set(courtsRepository.listByVenue(v.id, true).map((c) => c.sport))],
  }));
  res.json(list);
});

/** Bật/tắt yêu thích */
favoritesRouter.post('/:venueId', (req, res) => {
  const userId = currentUser(req).id;
  const venueId = parse(idSchema, req.params.venueId);
  if (favoritesRepository.has(userId, venueId)) {
    favoritesRepository.remove(userId, venueId);
    res.json({ favorite: false });
    return;
  }
  if (!venuesRepository.findById(venueId)) notFound();
  favoritesRepository.add(userId, venueId);
  res.json({ favorite: true });
});
