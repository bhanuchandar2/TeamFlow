import Lead from '../models/Lead.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import WorkLog from '../models/WorkLog.js';
import Payment from '../models/Payment.js';

export const getReports = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const dateFilter = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }
    const hasDateFilter = Boolean(from || to);

    const leadQuery = { isArchived: false, ...(hasDateFilter ? { createdAt: dateFilter } : {}) };
    const workLogQuery = hasDateFilter ? { date: dateFilter } : {};
    const paymentQuery = hasDateFilter ? { paymentDate: dateFilter } : {};

    const [leads, projects, tasks, workLogs, payments] = await Promise.all([
      Lead.find(leadQuery).select('status source createdAt convertedCustomer').lean(),
      Project.find({ isArchived: false }).select('projectId name status deadline budget paymentStatus').lean(),
      Task.find().populate('assignee', 'name').populate('project', 'name projectId').lean(),
      WorkLog.find(workLogQuery).populate('user', 'name').populate('project', 'name projectId').lean(),
      req.user.role === 'developer'
        ? Promise.resolve([])
        : Payment.find(paymentQuery).populate('project', 'name projectId').lean()
    ]);

    // 1. Lead conversion summary & source breakdown
    const leadStatusMap = {};
    const leadSourceMap = {};
    leads.forEach((l) => {
      leadStatusMap[l.status] = (leadStatusMap[l.status] || 0) + 1;
      leadSourceMap[l.source] = (leadSourceMap[l.source] || 0) + 1;
    });
    const convertedCount = leads.filter((l) => Boolean(l.convertedCustomer)).length;
    const conversionRate = leads.length > 0 ? Math.round((convertedCount / leads.length) * 100) : 0;

    // 2. Projects by status & on-time vs overdue
    const now = new Date();
    const projectStatusMap = {};
    let onTimeProjects = 0;
    let overdueProjects = 0;
    projects.forEach((p) => {
      projectStatusMap[p.status] = (projectStatusMap[p.status] || 0) + 1;
      if (!['Completed', 'Cancelled'].includes(p.status) && p.deadline) {
        if (new Date(p.deadline) < now) overdueProjects += 1;
        else onTimeProjects += 1;
      }
    });

    // 3. Tasks completed by member
    const tasksByMemberMap = {};
    tasks.forEach((t) => {
      const name = t.assignee?.name || 'Unassigned';
      if (!tasksByMemberMap[name]) {
        tasksByMemberMap[name] = { name, completed: 0, total: 0 };
      }
      tasksByMemberMap[name].total += 1;
      if (t.status === 'Completed') tasksByMemberMap[name].completed += 1;
    });

    // 4. Work hours by member and project
    const hoursByMemberMap = {};
    const hoursByProjectMap = {};
    workLogs.forEach((w) => {
      const mName = w.user?.name || 'Unknown';
      const pName = w.project?.name || 'Unknown';
      hoursByMemberMap[mName] = (hoursByMemberMap[mName] || 0) + w.hoursSpent;
      hoursByProjectMap[pName] = (hoursByProjectMap[pName] || 0) + w.hoursSpent;
    });

    // 5. Revenue, payments received, outstanding (Admin & Team Leader)
    let financialSummary = null;
    if (req.user.role !== 'developer') {
      const activeProjects = projects.filter((p) => p.status !== 'Cancelled');
      const totalBudget = activeProjects.reduce((s, p) => s + (p.budget || 0), 0);
      const totalReceived = payments.reduce((s, p) => s + (p.amount || 0), 0);
      financialSummary = {
        totalRecordedRevenue: totalBudget,
        paymentsReceived: totalReceived,
        outstandingBalance: Math.max(0, totalBudget - totalReceived)
      };
    }

    res.json({
      leadSummary: {
        total: leads.length,
        convertedCount,
        conversionRate,
        byStatus: Object.entries(leadStatusMap).map(([name, value]) => ({ name, value })),
        bySource: Object.entries(leadSourceMap).map(([name, value]) => ({ name, value }))
      },
      projectSummary: {
        total: projects.length,
        onTime: onTimeProjects,
        overdue: overdueProjects,
        byStatus: Object.entries(projectStatusMap).map(([name, value]) => ({ name, value }))
      },
      tasksByMember: Object.values(tasksByMemberMap),
      workHours: {
        byMember: Object.entries(hoursByMemberMap).map(([name, hours]) => ({ name, hours: Number(hours.toFixed(2)) })),
        byProject: Object.entries(hoursByProjectMap).map(([name, hours]) => ({ name, hours: Number(hours.toFixed(2)) }))
      },
      financialSummary
    });
  } catch (err) {
    next(err);
  }
};
