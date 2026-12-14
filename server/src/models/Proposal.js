import mongoose from 'mongoose';

export const PROPOSAL_STATUSES = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'];

const revisionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    quotedAmount: { type: Number, required: true },
    proposedScope: { type: String, default: '' },
    status: { type: String, enum: PROPOSAL_STATUSES },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedAt: { type: Date, default: Date.now },
    note: { type: String, default: '' }
  },
  { _id: false }
);

const proposalSchema = new mongoose.Schema(
  {
    proposalId: { type: String, unique: true, required: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    title: { type: String, required: [true, 'Proposal title is required'], trim: true },
    description: { type: String, trim: true, default: '' },
    proposedScope: { type: String, trim: true, default: '' },
    quotedAmount: { type: Number, required: [true, 'Quoted amount is required'], min: 0 },
    dateSent: { type: Date, default: null },
    validityDate: { type: Date, default: null },
    status: { type: String, enum: PROPOSAL_STATUSES, default: 'Draft' },
    documentUrl: { type: String, trim: true, default: '' },
    documentName: { type: String, trim: true, default: '' },
    version: { type: Number, default: 1 },
    revisions: [revisionSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

proposalSchema.index({ lead: 1 });
proposalSchema.index({ customer: 1 });
proposalSchema.index({ status: 1 });

export default mongoose.model('Proposal', proposalSchema);
