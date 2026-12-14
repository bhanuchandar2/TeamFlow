import express from 'express';
import {
  getTasks,
  createTask,
  updateTask,
  addTaskComment,
  deleteTask
} from '../controllers/taskController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', getTasks);
router.post('/', authorize('admin', 'team_leader'), createTask);
router.put('/:id', updateTask);
router.post('/:id/comments', addTaskComment);
router.delete('/:id', authorize('admin', 'team_leader'), deleteTask);

export default router;
