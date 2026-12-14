import mongoose from 'mongoose';

export const INTERACTION_TYPES = [
  'Phone Call',
  'WhatsApp',
  'Email',
  'Online Meeting',
  'In-Person Meeting',
  'Other'
];

export const FOLLOW_UP_TYPES = ['Call', 'WhatsApp', 'Email', 'Meeting'];

const followUpHistorySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['Scheduled', 'Rescheduled', 'Edited', 'Completed'],
      required: true
    },
    scheduledAt: { type: Date, default: null },
    followUpType: { type: String, default: '' },
    notes: { type: String, trim: true, default: '' },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    performedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const interactionSchema = new mongoose.Schema(
  {
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    type: { type: String, enum: INTERACTION_TYPES, required: true, default: 'Phone Call' },
    interactionDate: { type: Date, required: true, default: Date.now },
    summary: { type: String, required: [true, 'Notes / summary is required'], trim: true },
    outcome: { type: String, trim: true, default: '' },
    personResponsible: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    nextFollowUpDate: { type: Date, default: null },
    followUpType: { type: String, enum: FOLLOW_UP_TYPES, default: 'Call' },
    followUpNotes: { type: String, trim: true, default: '' },
    followUpCompleted: { type: Boolean, default: false },
    followUpOutcome: { type: String, trim: true, default: '' },
    followUpCompletedAt: { type: Date, default: null },
    followUpCompletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    followUpHistory: [followUpHistorySchema],
    lastReminderStage: { type: String, enum: ['', 'due_soon', 'overdue'], default: '' },
    lastReminderScheduledFor: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

interactionSchema.index({ lead: 1, interactionDate: -1 });
interactionSchema.index({ customer: 1, interactionDate: -1 });
interactionSchema.index({ nextFollowUpDate: 1, followUpCompleted: 1 });
interactionSchema.index({ personResponsible: 1, followUpCompleted: 1, nextFollowUpDate: 1 });

export default mongoose.model('Interaction', interactionSchema);
