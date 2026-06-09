import mongoose from 'mongoose';

const feeConfigSchema = new mongoose.Schema({
  feeType: { 
    type: String, 
    enum: ['TRANSFER_FEE', 'ATM_FEE', 'MAINTENANCE_FEE'], 
    required: true,
    unique: true 
  },
  amount: { type: Number, required: true, default: 0 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedAt: { type: Date, default: Date.now }
});

feeConfigSchema.index({ feeType: 1 }, { unique: true });

const FeeConfig = mongoose.model('FeeConfig', feeConfigSchema);
export default FeeConfig;
