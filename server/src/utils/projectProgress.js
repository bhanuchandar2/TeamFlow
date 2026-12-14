import Task from '../models/Task.js';
import Project from '../models/Project.js';

export const recalculateProjectProgress = async (projectId) => {
  if (!projectId) return 0;

  const tasks = await Task.find({ project: projectId }).select('status').lean();
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  await Project.findByIdAndUpdate(projectId, { progress });
  return progress;
};
