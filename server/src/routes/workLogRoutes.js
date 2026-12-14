import express from 'express';
import { getWorkLogs, createWorkLog } from '../controllers/workLogController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', getWorkLogs);
router.post('/', createWorkLog);

export default router;
