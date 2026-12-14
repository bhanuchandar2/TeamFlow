import express from 'express';
import { getPayments, createPayment } from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', authorize('admin', 'team_leader'), getPayments);
router.post('/', authorize('admin'), createPayment);

export default router;
