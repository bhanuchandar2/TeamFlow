import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    customerId: { type: String, unique: true, required: true },
    contactName: { type: String, required: [true, 'Contact name is required'], trim: true },
    companyName: { type: String, trim: true, default: '' },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    businessType: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    originalLead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
    accountOwner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isArchived: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

customerSchema.index({ email: 1 });
customerSchema.index({ contactName: 1, companyName: 1 });

export default mongoose.model('Customer', customerSchema);
