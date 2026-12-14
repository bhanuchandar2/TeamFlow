import express from 'express';
import {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer
} from '../controllers/customerController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', getCustomers);
router.get('/:id', getCustomerById);
router.post('/', authorize('admin', 'team_leader'), createCustomer);
router.put('/:id', authorize('admin', 'team_leader'), updateCustomer);

export default router;
