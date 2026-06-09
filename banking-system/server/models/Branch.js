import mongoose from 'mongoose';

const branchSchema = new mongoose.Schema({
  branchName: { type: String, required: true, unique: true, trim: true },
  branchCode: { type: String, required: true, unique: true, trim: true },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    country: { type: String, required: true }
  },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

branchSchema.index({ branchName: 1 }, { unique: true });
branchSchema.index({ branchCode: 1 }, { unique: true });

const Branch = mongoose.model('Branch', branchSchema);
export default Branch;
