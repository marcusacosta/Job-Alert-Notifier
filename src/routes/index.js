import { Router } from 'express';
import { router as subs } from './subscriptions.js';
import { router as jobs } from './jobs.js';
import { router as sms } from './sms.js';

export const router = Router();
router.use('/subscriptions', subs);
router.use('/sms', sms);
router.use('/', jobs);
