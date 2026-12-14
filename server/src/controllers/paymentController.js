import Payment from '../models/Payment.js';
import Project from '../models/Project.js';
import { generateCode } from '../utils/generateId.js';

const syncProjectPaymentStatus = async (projectId) => {
  const project = await Project.findById(projectId);
  if (!project) return null;

  const payments = await Payment.find({ project: projectId }).select('amount').lean();
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

  let paymentStatus = 'Pending';
  if (totalPaid > 0 && project.budget > 0 && totalPaid >= project.budget) {
    paymentStatus = 'Paid';
  } else if (totalPaid > 0) {
    paymentStatus = 'Partially Paid';
  }

  project.paymentStatus = paymentStatus;
  await project.save();
  return { totalPaid, paymentStatus, budget: project.budget };
};

export const getPayments = async (req, res, next) => {
  try {
    const { project, customer } = req.query;
    const filter = {};
    if (project) filter.project = project;
    if (customer) filter.customer = customer;

    const [payments, projects] = await Promise.all([
      Payment.find(filter)
        .populate('project', 'projectId name budget paymentStatus')
        .populate('customer', 'customerId contactName companyName')
        .populate('createdBy', 'name')
        .sort({ paymentDate: -1 }),
      Project.find({ isArchived: false, status: { $ne: 'Cancelled' } })
        .populate('customer', 'customerId contactName companyName')
        .select('projectId name customer budget paymentStatus status')
        .sort({ createdAt: -1 })
        .lean()
    ]);

    // Compute per-project balance summary
    const allPayments = await Payment.find().select('project amount').lean();
    const paidByProject = allPayments.reduce((acc, p) => {
      const id = String(p.project);
      acc[id] = (acc[id] || 0) + (p.amount || 0);
      return acc;
    }, {});

    const projectSummaries = projects.map((p) => {
      const received = paidByProject[String(p._id)] || 0;
      const budget = p.budget || 0;
      return {
        ...p,
        received,
        outstanding: Math.max(0, budget - received)
      };
    });

    res.json({ payments, projectSummaries });
  } catch (err) {
    next(err);
  }
};

export const createPayment = async (req, res, next) => {
  try {
    const { project: projectId, amount, paymentDate, paymentMethod, reference, notes } = req.body;
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found.' });

    const paymentId = await generateCode(Payment, 'paymentId', 'PAY');
    const payment = await Payment.create({
      paymentId,
      project: project._id,
      customer: project.customer,
      amount: Number(amount),
      paymentDate: paymentDate || new Date(),
      paymentMethod: paymentMethod || 'Bank Transfer',
      reference: reference || '',
      notes: notes || '',
      createdBy: req.user._id
    });

    await syncProjectPaymentStatus(project._id);

    const populated = await Payment.findById(payment._id)
      .populate('project', 'projectId name budget paymentStatus')
      .populate('customer', 'customerId contactName companyName');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};
