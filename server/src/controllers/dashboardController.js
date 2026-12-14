import Lead from '../models/Lead.js';
import Customer from '../models/Customer.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import WorkLog from '../models/WorkLog.js';
import Payment from '../models/Payment.js';
import Interaction from '../models/Interaction.js';
import { enrichFollowUp, syncFollowUpReminders } from '../utils/followUpUtils.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const next7Days = new Date(startOfToday);
    next7Days.setDate(next7Days.getDate() + 7);

    const isDev = req.user.role === 'developer';
    const isAdmin = req.user.role === 'admin';

    // Role-scoped filters
    const leadFilter = { isArchived: false };
    if (isDev) leadFilter.assignedTo = req.user._id;

    const projectFilter = { isArchived: false };
    if (isDev) {
      projectFilter.$or = [{ projectLead: req.user._id }, { assignedMembers: req.user._id }];
    }

    const [leads, customersCount, projects, tasks, recentWorkLogs, upcomingFollowUps] = await Promise.all([
      Lead.find(leadFilter)
        .select('status nextFollowUpDate contactName companyName assignedTo convertedCustomer')
        .populate('assignedTo', 'name')
        .lean(),
      Customer.countDocuments({ isArchived: false }),
      Project.find(projectFilter).select('name projectId status deadline budget progress paymentStatus').lean(),
      Task.find(isDev ? { assignee: req.user._id } : {})
        .select('title taskId status priority dueDate project assignee')
        .populate('project', 'name projectId')
        .populate('assignee', 'name')
        .lean(),
      WorkLog.find(isDev ? { user: req.user._id } : {})
        .sort({ date: -1, createdAt: -1 })
        .limit(8)
        .populate('user', 'name role')
        .populate('project', 'name projectId')
        .lean(),
      Interaction.find({
        followUpCompleted: false,
        nextFollowUpDate: { $ne: null },
        ...(isDev ? { personResponsible: req.user._id } : {})
      })
        .sort({ nextFollowUpDate: 1 })
        .limit(50)
        .populate('lead', 'leadId contactName companyName')
        .populate('customer', 'customerId contactName companyName')
        .populate('personResponsible', 'name')
        .lean()
    ]);

    await syncFollowUpReminders(req.user._id);

    // Lead counts by status
    const leadByStatus = leads.reduce((acc, l) => {
      acc[l.status] = (acc[l.status] || 0) + 1;
      return acc;
    }, {});

    // Classify all pending follow-ups using exact scheduled timestamp
    const enrichedFollowUps = upcomingFollowUps.map((f) => enrichFollowUp(f, now));
    const overdueFollowUps = enrichedFollowUps.filter((f) => f.followUpStatus === 'Overdue');
    const futureFollowUps = enrichedFollowUps.filter(
      (f) => f.followUpStatus === 'Due Soon' || f.followUpStatus === 'Upcoming'
    );
    const dueSoonCount = futureFollowUps.filter((f) => f.isDueSoon).length;

    // Project stats
    const projectByStatus = projects.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {});

    const activeProjects = projects.filter((p) => !['Completed', 'Cancelled'].includes(p.status));
    const approachingDeadlines = activeProjects
      .filter((p) => p.deadline && new Date(p.deadline) <= next7Days)
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
      .slice(0, 6);

    // Task stats
    const taskByStatus = tasks.reduce((acc, t) => {
      acc[t.status] = (acc[t.status] || 0) + 1;
      return acc;
    }, {});
    const taskByPriority = tasks.reduce((acc, t) => {
      acc[t.priority] = (acc[t.priority] || 0) + 1;
      return acc;
    }, {});
    const overdueTasks = tasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) < startOfToday && t.status !== 'Completed'
    );

    // Financial stats (Admin & Team Leader only)
    let financials = null;
    if (isAdmin || req.user.role === 'team_leader') {
      const allActiveProjects = await Project.find({ isArchived: false, status: { $ne: 'Cancelled' } })
        .select('budget')
        .lean();
      const totalRecordedRevenue = allActiveProjects.reduce((sum, p) => sum + (p.budget || 0), 0);
      const payments = await Payment.find().select('amount').lean();
      const receivedPayments = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
      financials = {
        totalRecordedRevenue,
        receivedPayments,
        outstandingBalance: Math.max(0, totalRecordedRevenue - receivedPayments)
      };
    }

    const convertedCount = leads.filter((l) => Boolean(l.convertedCustomer)).length;

    res.json({
      role: req.user.role,
      leads: {
        total: leads.length,
        convertedCount,
        byStatus: leadByStatus
      },
      followUps: {
        overdueCount: overdueFollowUps.length,
        upcomingCount: futureFollowUps.length,
        dueSoonCount,
        overdue: overdueFollowUps,
        upcoming: futureFollowUps
      },
      customersCount,
      projects: {
        total: projects.length,
        activeCount: activeProjects.length,
        byStatus: projectByStatus,
        approachingDeadlines
      },
      tasks: {
        total: tasks.length,
        overdueCount: overdueTasks.length,
        byStatus: taskByStatus,
        byPriority: taskByPriority,
        overdueList: overdueTasks.slice(0, 6)
      },
      recentWorkLogs,
      financials
    });
  } catch (err) {
    next(err);
  }
};
