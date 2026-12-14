import WorkLog from '../models/WorkLog.js';

export const getWorkLogs = async (req, res, next) => {
  try {
    const { project, user, from, to } = req.query;
    const filter = {};

    // Developers can only view their own work logs
    if (req.user.role === 'developer') {
      filter.user = req.user._id;
    } else if (user) {
      filter.user = user;
    }

    if (project) filter.project = project;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    const logs = await WorkLog.find(filter)
      .populate('user', 'name email role')
      .populate('project', 'projectId name')
      .populate('task', 'taskId title')
      .sort({ date: -1, createdAt: -1 });

    res.json(logs);
  } catch (err) {
    next(err);
  }
};

export const createWorkLog = async (req, res, next) => {
  try {
    const { project, task, date, workDescription, hoursSpent, progressUpdate } = req.body;
    const hours = Number(hoursSpent);
    if (Number.isNaN(hours) || hours <= 0 || hours > 24) {
      return res.status(400).json({ message: 'Hours spent must be between 0.1 and 24.' });
    }

    const log = await WorkLog.create({
      user: req.user._id,
      project,
      task: task || null,
      date: date || new Date(),
      workDescription,
      hoursSpent: hours,
      progressUpdate: progressUpdate || '',
      createdBy: req.user._id
    });

    const populated = await WorkLog.findById(log._id)
      .populate('user', 'name email role')
      .populate('project', 'projectId name')
      .populate('task', 'taskId title');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};
