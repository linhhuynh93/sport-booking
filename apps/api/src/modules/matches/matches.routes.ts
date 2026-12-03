import { Router } from 'express';
import { idSchema, parse } from '../../lib/validation.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { createMatchSchema, joinSchema, listQuerySchema, matchesService } from './matches.service.js';

export const matchesRouter = Router();

matchesRouter.get('/matches', (req, res) => {
  res.json(matchesService.listOpen(parse(listQuerySchema, req.query), req.user));
});

matchesRouter.get('/my/matches', requireAuth(), (req, res) => {
  res.json(matchesService.mine(currentUser(req)));
});

matchesRouter.post('/matches', requireAuth(), (req, res) => {
  matchesService.create(currentUser(req), parse(createMatchSchema, req.body));
  res.json({ ok: true });
});

matchesRouter.post('/matches/:id/join', requireAuth(), (req, res) => {
  const { message } = parse(joinSchema, req.body);
  matchesService.join(currentUser(req), parse(idSchema, req.params.id), message);
  res.json({ ok: true });
});

matchesRouter.post('/matches/:id/close', requireAuth(), (req, res) => {
  matchesService.close(currentUser(req), parse(idSchema, req.params.id));
  res.json({ ok: true });
});

matchesRouter.post('/match-requests/:id/:action', requireAuth(), (req, res) => {
  const accept = req.params.action === 'accept';
  matchesService.respond(currentUser(req), parse(idSchema, req.params.id), accept);
  res.json({ ok: true });
});
