import mongoose from 'mongoose';

export const PROJECT_STATUSES = [
  'Not Started',
  'Planning',
  'In Progress',
  'On Hold',
  'Under Review',
  'Completed',
  'Cancelled'
];

export const PAYMENT_STATUSES = ['Pending', 'Partially Paid', 'Paid'];

const activitySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    performedAt: { type: Date, default: Date.now },
    details: { type: String, default: '' }
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    projectId: { type: String, unique: true, required: true },
    name: { type: String, required: [true, 'Project name is required'], trim: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: [true, 'Customer is required'] },
    originalLead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
    description: { type: String, trim: true, default: '' },
    serviceType: { type: String, trim: true, default: '' },
    budget: { type: Number, min: 0, default: 0 },
    startDate: { type: Date, default: null },
    deadline: { type: Date, default: null },
    projectLead: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: PROJECT_STATUSES, default: 'Not Started' },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'Pending' },
    isArchived: { type: Boolean, default: false },
    activityHistory: [activitySchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

projectSchema.index({ status: 1, isArchived: 1 });
projectSchema.index({ projectLead: 1 });
projectSchema.index({ assignedMembers: 1 });
projectSchema.index({ deadline: 1 });

export default mongoose.model('Project', projectSchema);
