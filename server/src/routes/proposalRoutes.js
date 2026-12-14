import express from 'express';
import { getProposals, createProposal, updateProposal } from '../controllers/proposalController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', getProposals);
router.post('/', authorize('admin', 'team_leader'), createProposal);
router.put('/:id', authorize('admin', 'team_leader'), updateProposal);

export default router;
