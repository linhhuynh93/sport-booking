/** Trang công khai của tổ chức: /api/orgs/:slug */
import type { OrgSite } from '@sango/shared';
import { Router } from 'express';
import { notFound } from '../../lib/errors.js';
import { parse, z } from '../../lib/validation.js';
import { favoritesRepository } from '../favorites/favorites.repository.js';
import { searchVenues } from '../venues/venues.search.js';
import { organizationsRepository } from './organizations.repository.js';

export const organizationsRouter = Router();

organizationsRouter.get('/:slug', async (req, res) => {
  const slug = parse(z.string().trim().toLowerCase().max(40), req.params.slug);
  const org = await organizationsRepository.findPublicBySlug(slug);
  if (!org) return notFound('Không tìm thấy tổ chức');
  const favorites = new Set(req.user ? await favoritesRepository.venueIds(req.user.id) : []);
  const venues = await searchVenues({ org: slug }, favorites);
  const site: OrgSite = {
    org,
    venues,
    sports: [...new Set(venues.flatMap((v) => v.sports))],
    court_count: venues.reduce((n, v) => n + v.court_count, 0),
  };
  res.json(site);
});
