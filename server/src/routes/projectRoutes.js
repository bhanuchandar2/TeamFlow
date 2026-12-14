import express from 'express';
import {
  getProjects,
  getProjectById,
  createProject,
  updateProject
} from '../controllers/projectController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', getProjects);
router.get('/:id', getProjectById);
router.post('/', authorize('admin', 'team_leader'), createProject);
router.put('/:id', authorize('admin', 'team_leader'), updateProject);

export default router;
