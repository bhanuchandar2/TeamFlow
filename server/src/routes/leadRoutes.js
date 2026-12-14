import express from 'express';
import {
  getLeads,
  getLeadById,
  checkDuplicateLead,
  createLead,
  updateLead,
  convertLead
} from '../controllers/leadController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', getLeads);
router.get('/check-duplicate', checkDuplicateLead);
router.get('/:id', getLeadById);
router.post('/', authorize('admin', 'team_leader'), createLead);
router.put('/:id', updateLead);
router.post('/:id/convert', authorize('admin', 'team_leader'), convertLead);

export default router;
