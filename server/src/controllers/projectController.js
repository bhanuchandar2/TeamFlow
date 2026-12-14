import Project from '../models/Project.js';
import Task from '../models/Task.js';
import WorkLog from '../models/WorkLog.js';
import Payment from '../models/Payment.js';
import { generateCode } from '../utils/generateId.js';
import { createNotification } from '../utils/notify.js';

export const getProjects = async (req, res, next) => {
  try {
    const { search, status, archived } = req.query;
    const filter = { isArchived: archived === 'true' };

    if (req.user.role === 'developer') {
      filter.$or = [{ projectLead: req.user._id }, { assignedMembers: req.user._id }];
    }

    if (status) filter.status = status;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ name: regex }, { projectId: regex }, { serviceType: regex }] }
      ];
    }

    const projects = await Project.find(filter)
      .populate('customer', 'customerId contactName companyName')
      .populate('projectLead', 'name role')
      .populate('assignedMembers', 'name role')
      .sort({ updatedAt: -1 });

    res.json(projects);
  } catch (err) {
    next(err);
  }
};

export const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('customer', 'customerId contactName companyName email phone')
      .populate('originalLead', 'leadId')
      .populate('projectLead', 'name email role')
      .populate('assignedMembers', 'name email role')
      .populate('activityHistory.performedBy', 'name role');

    if (!project) return res.status(404).json({ message: 'Project not found.' });

    if (req.user.role === 'developer') {
      const isMember =
        String(project.projectLead?._id) === String(req.user._id) ||
        project.assignedMembers.some((m) => String(m._id) === String(req.user._id));
      if (!isMember) {
        return res.status(403).json({ message: 'Access denied to this project.' });
      }
    }

    const [tasks, workLogs, payments] = await Promise.all([
      Task.find({ project: project._id })
        .populate('assignee', 'name role')
        .sort({ dueDate: 1, createdAt: -1 }),
      WorkLog.find({ project: project._id })
        .populate('user', 'name role')
        .populate('task', 'taskId title')
        .sort({ date: -1 }),
      req.user.role === 'developer'
        ? Promise.resolve([])
        : Payment.find({ project: project._id }).populate('createdBy', 'name').sort({ paymentDate: -1 })
    ]);

    const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const outstandingBalance = Math.max(0, (project.budget || 0) - totalPaid);

    res.json({
      project,
      tasks,
      workLogs,
      payments,
      paymentSummary: req.user.role === 'developer' ? null : { totalPaid, outstandingBalance }
    });
  } catch (err) {
    next(err);
  }
};

export const createProject = async (req, res, next) => {
  try {
    const projectId = await generateCode(Project, 'projectId', 'PRJ');
    const assignedMembers = Array.isArray(req.body.assignedMembers) ? req.body.assignedMembers : [];

    const project = await Project.create({
      ...req.body,
      projectId,
      assignedMembers,
      progress: 0,
      activityHistory: [
        {
          action: 'Project Created',
          performedBy: req.user._id,
          details: `Created project ${req.body.name}`
        }
      ],
      createdBy: req.user._id,
      updatedBy: req.user._id
    });

    const notifyIds = new Set(
      [req.body.projectLead, ...assignedMembers].filter((id) => id && String(id) !== String(req.user._id)).map(String)
    );
    await Promise.all(
      [...notifyIds].map((recipient) =>
        createNotification({
          recipient,
          eventType: 'project_updated',
          title: 'Added to Project',
          message: `You were assigned to project ${project.projectId}: ${project.name}.`,
          relatedModel: 'Project',
          relatedId: project._id,
          link: `/projects/${project._id}`
        })
      )
    );

    const populated = await Project.findById(project._id)
      .populate('customer', 'customerId contactName companyName')
      .populate('projectLead', 'name role')
      .populate('assignedMembers', 'name role');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found.' });

    const prevStatus = project.status;
    const allowed = [
      'name',
      'customer',
      'description',
      'serviceType',
      'budget',
      'startDate',
      'deadline',
      'projectLead',
      'assignedMembers',
      'status',
      'isArchived'
    ];

    allowed.forEach((f) => {
      if (req.body[f] !== undefined) project[f] = req.body[f];
    });

    if (req.body.status && req.body.status !== prevStatus) {
      project.activityHistory.push({
        action: 'Status Updated',
        performedBy: req.user._id,
        details: `Changed status from ${prevStatus} to ${req.body.status}`
      });
    } else {
      project.activityHistory.push({
        action: 'Project Updated',
        performedBy: req.user._id,
        details: 'Updated project details'
      });
    }

    project.updatedBy = req.user._id;
    await project.save();

    const populated = await Project.findById(project._id)
      .populate('customer', 'customerId contactName companyName')
      .populate('projectLead', 'name role')
      .populate('assignedMembers', 'name role');

    res.json(populated);
  } catch (err) {
    next(err);
  }
};
