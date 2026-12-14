import Customer from '../models/Customer.js';
import Project from '../models/Project.js';
import Interaction from '../models/Interaction.js';
import { generateCode } from '../utils/generateId.js';

export const getCustomers = async (req, res, next) => {
  try {
    const { search, archived } = req.query;
    const filter = { isArchived: archived === 'true' };

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { contactName: regex },
        { companyName: regex },
        { email: regex },
        { phone: regex },
        { customerId: regex }
      ];
    }

    const customers = await Customer.find(filter)
      .populate('accountOwner', 'name email role')
      .populate('originalLead', 'leadId source')
      .sort({ updatedAt: -1 });

    res.json(customers);
  } catch (err) {
    next(err);
  }
};

export const getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id)
      .populate('accountOwner', 'name email role')
      .populate('originalLead', 'leadId source status');

    if (!customer) return res.status(404).json({ message: 'Customer not found.' });

    const [projects, interactions] = await Promise.all([
      Project.find({ customer: customer._id, isArchived: false })
        .select('projectId name status deadline budget progress paymentStatus')
        .sort({ createdAt: -1 }),
      Interaction.find({
        $or: [
          { customer: customer._id },
          ...(customer.originalLead ? [{ lead: customer.originalLead._id }] : [])
        ]
      })
        .populate('personResponsible', 'name role')
        .sort({ interactionDate: -1 })
    ]);

    res.json({ customer, projects, interactions });
  } catch (err) {
    next(err);
  }
};

export const createCustomer = async (req, res, next) => {
  try {
    const customerId = await generateCode(Customer, 'customerId', 'CUS');
    const customer = await Customer.create({
      ...req.body,
      customerId,
      accountOwner: req.body.accountOwner || req.user._id,
      createdBy: req.user._id,
      updatedBy: req.user._id
    });

    const populated = await Customer.findById(customer._id).populate('accountOwner', 'name email role');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

export const updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });

    const allowed = ['contactName', 'companyName', 'email', 'phone', 'businessType', 'notes', 'accountOwner', 'isArchived'];
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) customer[f] = req.body[f];
    });
    customer.updatedBy = req.user._id;
    await customer.save();

    const populated = await Customer.findById(customer._id).populate('accountOwner', 'name email role');
    res.json(populated);
  } catch (err) {
    next(err);
  }
};
