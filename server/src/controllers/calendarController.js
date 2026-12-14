import Interaction from '../models/Interaction.js';
import Task from '../models/Task.js';
import Project from '../models/Project.js';

export const getCalendarEvents = async (req, res, next) => {
  try {
    const isDev = req.user.role === 'developer';
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [followUps, tasks, projects] = await Promise.all([
      Interaction.find({
        nextFollowUpDate: { $ne: null },
        followUpCompleted: false,
        ...(isDev ? { personResponsible: req.user._id } : {})
      })
        .populate('lead', 'leadId contactName companyName')
        .populate('customer', 'customerId contactName companyName')
        .lean(),
      Task.find({
        dueDate: { $ne: null },
        status: { $ne: 'Completed' },
        ...(isDev ? { assignee: req.user._id } : {})
      })
        .populate('project', 'name projectId')
        .lean(),
      Project.find({
        deadline: { $ne: null },
        isArchived: false,
        status: { $nin: ['Completed', 'Cancelled'] },
        ...(isDev ? { $or: [{ projectLead: req.user._id }, { assignedMembers: req.user._id }] } : {})
      }).lean()
    ]);

    const events = [];

    followUps.forEach((f) => {
      const date = new Date(f.nextFollowUpDate);
      const targetName = f.lead?.contactName || f.customer?.contactName || 'Client';
      events.push({
        id: `followup-${f._id}`,
        type: f.type === 'Online Meeting' || f.type === 'In-Person Meeting' ? 'meeting' : 'followup',
        title: `Follow-up: ${targetName}`,
        subtitle: f.summary,
        date: f.nextFollowUpDate,
        isOverdue: date < startOfToday,
        link: f.lead ? `/leads/${f.lead._id}` : '/follow-ups'
      });
    });

    tasks.forEach((t) => {
      const date = new Date(t.dueDate);
      events.push({
        id: `task-${t._id}`,
        type: 'task',
        title: `Task Due: ${t.title}`,
        subtitle: t.project?.name || '',
        date: t.dueDate,
        isOverdue: date < startOfToday,
        link: t.project ? `/projects/${t.project._id}` : '/tasks'
      });
    });

    projects.forEach((p) => {
      const date = new Date(p.deadline);
      events.push({
        id: `project-${p._id}`,
        type: 'project',
        title: `Project Deadline: ${p.name}`,
        subtitle: p.projectId,
        date: p.deadline,
        isOverdue: date < startOfToday,
        link: `/projects/${p._id}`
      });
    });

    events.sort((a, b) => new Date(a.date) - new Date(b.date));
    res.json(events);
  } catch (err) {
    next(err);
  }
};
