import type { FavoriteVenue } from '@sango/shared';
import { Router } from 'express';
import { notFound } from '../../lib/errors.js';
import { idSchema, parse } from '../../lib/validation.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { courtsRepository, venuesRepository } from '../venues/venues.repository.js';
import { favoritesRepository } from './favorites.repository.js';

export const favoritesRouter = Router();
favoritesRouter.use(requireAuth());

favoritesRouter.get('/', async (req, res) => {
  const list: FavoriteVenue[] = await Promise.all(
    (await favoritesRepository.listVenues(currentUser(req).id)).map(async (v) => ({
      ...v,
      rating: (await venuesRepository.rating(v.id)).avg,
      sports: [...new Set((await courtsRepository.listByVenue(v.id, true)).map((c) => c.sport))],
    })),
  );
  res.json(list);
});

/** Bật/tắt yêu thích */
favoritesRouter.post('/:venueId', async (req, res) => {
  const userId = currentUser(req).id;
  const venueId = parse(idSchema, req.params.venueId);
  if (await favoritesRepository.has(userId, venueId)) {
    await favoritesRepository.remove(userId, venueId);
    res.json({ favorite: false });
    return;
  }
  if (!(await venuesRepository.findById(venueId))) notFound();
  await favoritesRepository.add(userId, venueId);
  res.json({ favorite: true });
});
