import Task from '../models/Task.js';
import Project from '../models/Project.js';
import { generateCode } from '../utils/generateId.js';
import { recalculateProjectProgress } from '../utils/projectProgress.js';
import { createNotification } from '../utils/notify.js';

export const getTasks = async (req, res, next) => {
  try {
    const { project, assignee, status, priority, dueDate, search } = req.query;
    const filter = {};

    if (req.user.role === 'developer') {
      const myProjects = await Project.find({
        $or: [{ projectLead: req.user._id }, { assignedMembers: req.user._id }]
      }).select('_id');
      const projectIds = myProjects.map((p) => p._id);
      filter.$or = [{ assignee: req.user._id }, { project: { $in: projectIds } }];
    }

    if (project) filter.project = project;
    if (assignee) filter.assignee = assignee;
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (dueDate) {
      const start = new Date(dueDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(dueDate);
      end.setHours(23, 59, 59, 999);
      filter.dueDate = { $gte: start, $lte: end };
    }
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$and = [...(filter.$and || []), { $or: [{ title: regex }, { taskId: regex }] }];
    }

    const tasks = await Task.find(filter)
      .populate('project', 'projectId name status')
      .populate('assignee', 'name email role')
      .populate('comments.author', 'name role')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json(tasks);
  } catch (err) {
    next(err);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const taskId = await generateCode(Task, 'taskId', 'TSK');
    const task = await Task.create({
      ...req.body,
      taskId,
      createdBy: req.user._id,
      updatedBy: req.user._id
    });

    await recalculateProjectProgress(task.project);

    if (task.assignee && String(task.assignee) !== String(req.user._id)) {
      await createNotification({
        recipient: task.assignee,
        eventType: 'task_assigned',
        title: 'New Task Assigned',
        message: `You were assigned task ${task.taskId}: ${task.title}.`,
        relatedModel: 'Task',
        relatedId: task._id,
        link: `/tasks`
      });
    }

    const populated = await Task.findById(task._id)
      .populate('project', 'projectId name')
      .populate('assignee', 'name email role');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const isDev = req.user.role === 'developer';
    if (isDev && String(task.assignee) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Developers can only update tasks assigned to them.' });
    }

    const prevAssignee = task.assignee ? String(task.assignee) : null;

    if (isDev) {
      // Developers can update status of their assigned task
      if (req.body.status !== undefined) task.status = req.body.status;
    } else {
      const allowed = ['title', 'description', 'assignee', 'priority', 'status', 'startDate', 'dueDate', 'project'];
      allowed.forEach((f) => {
        if (req.body[f] !== undefined) task[f] = req.body[f];
      });
    }

    task.updatedBy = req.user._id;
    await task.save();
    await recalculateProjectProgress(task.project);

    if (
      !isDev &&
      req.body.assignee &&
      String(req.body.assignee) !== prevAssignee &&
      String(req.body.assignee) !== String(req.user._id)
    ) {
      await createNotification({
        recipient: req.body.assignee,
        eventType: 'task_assigned',
        title: 'Task Assigned',
        message: `Task ${task.taskId} (${task.title}) was assigned to you.`,
        relatedModel: 'Task',
        relatedId: task._id,
        link: `/tasks`
      });
    }

    const populated = await Task.findById(task._id)
      .populate('project', 'projectId name')
      .populate('assignee', 'name email role')
      .populate('comments.author', 'name role');

    res.json(populated);
  } catch (err) {
    next(err);
  }
};

export const addTaskComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required.' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    task.comments.push({
      author: req.user._id,
      text: text.trim()
    });
    task.updatedBy = req.user._id;
    await task.save();

    const populated = await Task.findById(task._id)
      .populate('project', 'projectId name')
      .populate('assignee', 'name email role')
      .populate('comments.author', 'name role');

    res.json(populated);
  } catch (err) {
    next(err);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const projectId = task.project;
    await task.deleteOne();
    await recalculateProjectProgress(projectId);

    res.json({ message: 'Task deleted.' });
  } catch (err) {
    next(err);
  }
};
