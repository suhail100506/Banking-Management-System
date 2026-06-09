import mongoose from 'mongoose';

const loanRepaymentSchema = new mongoose.Schema({
  repaymentId: { type: String, required: true, unique: true, trim: true },
  loanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Loan', required: true },
  paidAmount: { type: Number, required: true },
  paidAt: { type: Date, default: Date.now },
  remainingBalance: { type: Number, required: true },
  transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
  paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

loanRepaymentSchema.index({ repaymentId: 1 }, { unique: true });

const LoanRepayment = mongoose.model('LoanRepayment', loanRepaymentSchema);
export default LoanRepayment;
