import Lead, { LEAD_STATUSES } from '../models/Lead.js';
import Customer from '../models/Customer.js';
import Project from '../models/Project.js';
import Interaction from '../models/Interaction.js';
import { generateCode } from '../utils/generateId.js';
import { createNotification } from '../utils/notify.js';

export const getLeads = async (req, res, next) => {
  try {
    const { search, status, source, assignedTo, archived, page = 1, limit = 50 } = req.query;
    const filter = { isArchived: archived === 'true' };

    // Role-based visibility: Developers only see leads assigned to them
    if (req.user.role === 'developer') {
      filter.assignedTo = req.user._id;
    } else if (assignedTo) {
      filter.assignedTo = assignedTo;
    }

    if (status) filter.status = status;
    if (source) filter.source = source;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { contactName: regex },
        { companyName: regex },
        { email: regex },
        { phone: regex },
        { leadId: regex },
        { serviceRequested: regex }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate('assignedTo', 'name email role')
        .populate('convertedCustomer', 'customerId contactName companyName')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Lead.countDocuments(filter)
    ]);

    res.json({ leads, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    next(err);
  }
};

export const getLeadById = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id)
      .populate('assignedTo', 'name email role')
      .populate('convertedCustomer', 'customerId contactName companyName')
      .populate('statusHistory.changedBy', 'name role')
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name');

    if (!lead) return res.status(404).json({ message: 'Lead not found.' });

    if (req.user.role === 'developer' && String(lead.assignedTo?._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Access denied to this lead.' });
    }

    const interactions = await Interaction.find({ lead: lead._id })
      .populate('personResponsible', 'name role')
      .populate('followUpCompletedBy', 'name')
      .sort({ interactionDate: -1 });

    res.json({ lead, interactions });
  } catch (err) {
    next(err);
  }
};

export const checkDuplicateLead = async (req, res, next) => {
  try {
    const { email, phone, excludeId } = req.query;
    const orConditions = [];
    if (email && email.trim()) orConditions.push({ email: email.toLowerCase().trim() });
    if (phone && phone.trim()) orConditions.push({ phone: phone.trim() });

    if (orConditions.length === 0) return res.json({ duplicates: [] });

    const query = { $or: orConditions, isArchived: false };
    if (excludeId) query._id = { $ne: excludeId };

    const duplicates = await Lead.find(query).select('leadId contactName companyName email phone status');
    res.json({ duplicates });
  } catch (err) {
    next(err);
  }
};

export const createLead = async (req, res, next) => {
  try {
    const { email, phone, assignedTo, status } = req.body;

    // Duplicate check warning/prevention unless forceCreate=true
    if (!req.body.forceCreate && (email || phone)) {
      const orConds = [];
      if (email && email.trim()) orConds.push({ email: email.toLowerCase().trim() });
      if (phone && phone.trim()) orConds.push({ phone: phone.trim() });
      if (orConds.length > 0) {
        const existing = await Lead.findOne({ $or: orConds, isArchived: false });
        if (existing) {
          return res.status(409).json({
            message: `Possible duplicate lead found (${existing.leadId}: ${existing.contactName}).`,
            duplicate: existing
          });
        }
      }
    }

    const leadId = await generateCode(Lead, 'leadId', 'LD');
    const initialStatus = status || 'New Lead';
    const ownerId = assignedTo || req.user._id;

    const lead = await Lead.create({
      ...req.body,
      leadId,
      assignedTo: ownerId,
      status: initialStatus,
      statusHistory: [
        {
          status: initialStatus,
          changedBy: req.user._id,
          note: 'Lead created'
        }
      ],
      createdBy: req.user._id,
      updatedBy: req.user._id
    });

    if (ownerId && String(ownerId) !== String(req.user._id)) {
      await createNotification({
        recipient: ownerId,
        eventType: 'lead_assigned',
        title: 'New Lead Assigned',
        message: `You were assigned lead ${lead.leadId} (${lead.contactName}).`,
        relatedModel: 'Lead',
        relatedId: lead._id,
        link: `/leads/${lead._id}`
      });
    }

    const populated = await Lead.findById(lead._id).populate('assignedTo', 'name email role');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

export const updateLead = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: 'Lead not found.' });

    if (req.user.role === 'developer' && String(lead.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only update leads assigned to you.' });
    }

    if (req.body.status !== undefined && !LEAD_STATUSES.includes(req.body.status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed statuses: ${LEAD_STATUSES.join(', ')}`
      });
    }

    const previousStatus = lead.status;
    const previousOwner = lead.assignedTo ? String(lead.assignedTo) : null;

    const allowedFields = [
      'contactName',
      'companyName',
      'email',
      'phone',
      'businessType',
      'source',
      'serviceRequested',
      'estimatedBudget',
      'assignedTo',
      'status',
      'nextFollowUpDate',
      'noFollowUpReason',
      'notes',
      'isArchived'
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        lead[field] = req.body[field];
      }
    });

    if (req.body.status && req.body.status !== previousStatus) {
      lead.statusHistory.push({
        status: req.body.status,
        changedBy: req.user._id,
        note: req.body.statusNote || `Status changed from ${previousStatus} to ${req.body.status}`
      });
    }

    lead.updatedBy = req.user._id;
    await lead.save();

    if (req.body.assignedTo && String(req.body.assignedTo) !== previousOwner && String(req.body.assignedTo) !== String(req.user._id)) {
      await createNotification({
        recipient: req.body.assignedTo,
        eventType: 'lead_assigned',
        title: 'Lead Reassigned',
        message: `Lead ${lead.leadId} (${lead.contactName}) was assigned to you.`,
        relatedModel: 'Lead',
        relatedId: lead._id,
        link: `/leads/${lead._id}`
      });
    }

    const populated = await Lead.findById(lead._id)
      .populate('assignedTo', 'name email role')
      .populate('statusHistory.changedBy', 'name role');
    res.json(populated);
  } catch (err) {
    next(err);
  }
};

export const convertLead = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: 'Lead not found.' });

    let customer = null;
    if (lead.convertedCustomer) {
      customer = await Customer.findById(lead.convertedCustomer);
    }

    if (!customer) {
      const customerId = await generateCode(Customer, 'customerId', 'CUS');
      customer = await Customer.create({
        customerId,
        contactName: lead.contactName,
        companyName: lead.companyName,
        email: lead.email,
        phone: lead.phone,
        businessType: lead.businessType,
        notes: lead.notes,
        originalLead: lead._id,
        accountOwner: lead.assignedTo || req.user._id,
        createdBy: req.user._id,
        updatedBy: req.user._id
      });
    }

    if (!LEAD_STATUSES.includes(lead.status)) {
      lead.status = 'Negotiation';
    }
    lead.statusHistory.push({
      status: lead.status,
      changedBy: req.user._id,
      note: 'Converted to Customer'
    });
    lead.convertedCustomer = customer._id;
    lead.updatedBy = req.user._id;
    await lead.save();

    // Optionally create a linked project immediately
    let project = null;
    if (req.body.createProject) {
      const projectId = await generateCode(Project, 'projectId', 'PRJ');
      project = await Project.create({
        projectId,
        name: req.body.projectName || `${lead.companyName || lead.contactName} - ${lead.serviceRequested || 'Project'}`,
        customer: customer._id,
        originalLead: lead._id,
        description: req.body.projectDescription || lead.notes || '',
        serviceType: lead.serviceRequested || '',
        budget: req.body.budget !== undefined ? Number(req.body.budget) : lead.estimatedBudget || 0,
        startDate: req.body.startDate || new Date(),
        deadline: req.body.deadline || null,
        projectLead: req.body.projectLead || lead.assignedTo || req.user._id,
        assignedMembers: req.body.assignedMembers || [req.user._id],
        status: 'Planning',
        activityHistory: [
          {
            action: 'Project Created from Lead Conversion',
            performedBy: req.user._id,
            details: `Converted from lead ${lead.leadId}`
          }
        ],
        createdBy: req.user._id,
        updatedBy: req.user._id
      });
    }

    res.json({
      message: 'Lead converted successfully.',
      lead,
      customer,
      project
    });
  } catch (err) {
    next(err);
  }
};
