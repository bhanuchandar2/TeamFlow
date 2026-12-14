import mongoose from 'mongoose';

export const LEAD_SOURCES = [
  'LinkedIn',
  'Instagram',
  'Facebook',
  'Referrals',
  'Freelancing Platforms',
  'Website Inquiry',
  'Direct Contact',
  'Other'
];

export const LEAD_STATUSES = [
  'New Lead',
  'Contacted',
  'Interested',
  'Follow Up',
  'Negotiation'
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: LEAD_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const leadSchema = new mongoose.Schema(
  {
    leadId: { type: String, unique: true, required: true },
    contactName: { type: String, required: [true, 'Contact name is required'], trim: true },
    companyName: { type: String, trim: true, default: '' },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    businessType: { type: String, trim: true, default: '' },
    source: { type: String, enum: LEAD_SOURCES, default: 'Website Inquiry' },
    serviceRequested: { type: String, trim: true, default: '' },
    estimatedBudget: { type: Number, min: 0, default: 0 },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: LEAD_STATUSES, default: 'New Lead' },
    nextFollowUpDate: { type: Date, default: null },
    noFollowUpReason: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    isArchived: { type: Boolean, default: false },
    statusHistory: [statusHistorySchema],
    convertedCustomer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

leadSchema.index({ email: 1 });
leadSchema.index({ phone: 1 });
leadSchema.index({ status: 1, isArchived: 1 });
leadSchema.index({ assignedTo: 1 });
leadSchema.index({ nextFollowUpDate: 1 });

export default mongoose.model('Lead', leadSchema);
