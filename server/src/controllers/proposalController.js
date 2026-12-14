import Proposal from '../models/Proposal.js';
import { generateCode } from '../utils/generateId.js';

export const getProposals = async (req, res, next) => {
  try {
    const { status, lead, customer } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (lead) filter.lead = lead;
    if (customer) filter.customer = customer;

    const proposals = await Proposal.find(filter)
      .populate('lead', 'leadId contactName companyName')
      .populate('customer', 'customerId contactName companyName')
      .populate('createdBy', 'name')
      .populate('revisions.updatedBy', 'name')
      .sort({ updatedAt: -1 });

    res.json(proposals);
  } catch (err) {
    next(err);
  }
};

export const createProposal = async (req, res, next) => {
  try {
    if (!req.body.lead && !req.body.customer) {
      return res.status(400).json({ message: 'Proposal must be linked to a lead or customer.' });
    }

    const proposalId = await generateCode(Proposal, 'proposalId', 'PRP');
    const proposal = await Proposal.create({
      ...req.body,
      proposalId,
      version: 1,
      revisions: [
        {
          version: 1,
          quotedAmount: Number(req.body.quotedAmount || 0),
          proposedScope: req.body.proposedScope || '',
          status: req.body.status || 'Draft',
          updatedBy: req.user._id,
          note: 'Initial proposal created'
        }
      ],
      createdBy: req.user._id,
      updatedBy: req.user._id
    });

    const populated = await Proposal.findById(proposal._id)
      .populate('lead', 'leadId contactName companyName')
      .populate('customer', 'customerId contactName companyName');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

export const updateProposal = async (req, res, next) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ message: 'Proposal not found.' });

    const amountChanged = req.body.quotedAmount !== undefined && Number(req.body.quotedAmount) !== proposal.quotedAmount;
    const scopeChanged = req.body.proposedScope !== undefined && req.body.proposedScope !== proposal.proposedScope;
    const statusChanged = req.body.status !== undefined && req.body.status !== proposal.status;

    const allowed = [
      'lead',
      'customer',
      'title',
      'description',
      'proposedScope',
      'quotedAmount',
      'dateSent',
      'validityDate',
      'status',
      'documentUrl',
      'documentName'
    ];
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) proposal[f] = req.body[f];
    });

    if (amountChanged || scopeChanged || statusChanged) {
      proposal.version += 1;
      proposal.revisions.push({
        version: proposal.version,
        quotedAmount: proposal.quotedAmount,
        proposedScope: proposal.proposedScope,
        status: proposal.status,
        updatedBy: req.user._id,
        note: req.body.revisionNote || `Revision v${proposal.version}`
      });
    }

    proposal.updatedBy = req.user._id;
    await proposal.save();

    const populated = await Proposal.findById(proposal._id)
      .populate('lead', 'leadId contactName companyName')
      .populate('customer', 'customerId contactName companyName')
      .populate('revisions.updatedBy', 'name');

    res.json(populated);
  } catch (err) {
    next(err);
  }
};
