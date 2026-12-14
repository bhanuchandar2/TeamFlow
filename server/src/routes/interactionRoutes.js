import express from 'express';
import {
  getInteractions,
  createInteraction,
  scheduleFollowUp,
  updateFollowUp,
  getFollowUps,
  completeFollowUp
} from '../controllers/interactionController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', getInteractions);
router.post('/', createInteraction);
router.get('/follow-ups', getFollowUps);
router.post('/follow-ups', scheduleFollowUp);
router.put('/follow-ups/:id', updateFollowUp);
router.patch('/:id/complete-followup', completeFollowUp);

export default router;
