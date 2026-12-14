import mongoose from 'mongoose';

const workLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: [true, 'Project is required'] },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    date: { type: Date, required: [true, 'Date is required'], default: Date.now },
    workDescription: { type: String, required: [true, 'Work description is required'], trim: true },
    hoursSpent: {
      type: Number,
      required: [true, 'Hours spent is required'],
      min: [0.1, 'Hours spent must be greater than 0'],
      max: [24, 'Hours spent cannot exceed 24 hours per log']
    },
    progressUpdate: { type: String, trim: true, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

workLogSchema.index({ user: 1, date: -1 });
workLogSchema.index({ project: 1, date: -1 });

export default mongoose.model('WorkLog', workLogSchema);
