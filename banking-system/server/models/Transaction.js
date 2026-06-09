import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true, trim: true },
  fromAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  toAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  transactionType: { 
    type: String, 
    enum: ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'INTEREST', 'FEE', 'REVERSAL'],
    required: true
  },
  amount: { type: Number, required: true, min: [0.01, 'Amount must be positive'] },
  currency: { type: String, default: 'INR' },
  balanceAfter: { type: Number },
  description: { type: String },
  status: { 
    type: String, 
    enum: ['PENDING', 'SUCCESS', 'FAILED', 'REVERSED'], 
    default: 'SUCCESS' 
  },
  reversalOfTransactionId: { type: String },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
});

transactionSchema.index({ transactionId: 1 }, { unique: true });
transactionSchema.index({ fromAccountId: 1 });
transactionSchema.index({ toAccountId: 1 });
transactionSchema.index({ createdAt: 1 });

const Transaction = mongoose.model('Transaction', transactionSchema);
export default Transaction;
