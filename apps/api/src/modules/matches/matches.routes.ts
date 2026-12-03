import { Router } from 'express';
import { idSchema, parse } from '../../lib/validation.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { createMatchSchema, joinSchema, listQuerySchema, matchesService } from './matches.service.js';

export const matchesRouter = Router();

matchesRouter.get('/matches', async (req, res) => {
  res.json(await matchesService.listOpen(parse(listQuerySchema, req.query), req.user));
});

matchesRouter.get('/my/matches', requireAuth(), async (req, res) => {
  res.json(await matchesService.mine(currentUser(req)));
});

matchesRouter.post('/matches', requireAuth(), async (req, res) => {
  await matchesService.create(currentUser(req), parse(createMatchSchema, req.body));
  res.json({ ok: true });
});

matchesRouter.post('/matches/:id/join', requireAuth(), async (req, res) => {
  const { message } = parse(joinSchema, req.body);
  await matchesService.join(currentUser(req), parse(idSchema, req.params.id), message);
  res.json({ ok: true });
});

matchesRouter.post('/matches/:id/close', requireAuth(), async (req, res) => {
  await matchesService.close(currentUser(req), parse(idSchema, req.params.id));
  res.json({ ok: true });
});

matchesRouter.post('/match-requests/:id/:action', requireAuth(), async (req, res) => {
  const accept = req.params.action === 'accept';
  await matchesService.respond(currentUser(req), parse(idSchema, req.params.id), accept);
  res.json({ ok: true });
});
