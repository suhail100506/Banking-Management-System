import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema({
  loanId: { type: String, required: true, unique: true, trim: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
  loanType: { 
    type: String, 
    enum: ['PERSONAL', 'HOME', 'VEHICLE', 'EDUCATION', 'GOLD'],
    required: true
  },
  principalAmount: { type: Number, required: true },
  interestRate: { type: Number, required: true },
  tenureMonths: { type: Number, required: true },
  emiAmount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['APPLIED', 'UNDER_REVIEW', 'APPROVED', 'DISBURSED', 'CLOSED', 'REJECTED'],
    default: 'APPLIED'
  },
  appliedAt: { type: Date, default: Date.now },
  approvedAt: { type: Date },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  disbursedAt: { type: Date },
  remarks: { type: String }
});

loanSchema.index({ loanId: 1 }, { unique: true });

const Loan = mongoose.model('Loan', loanSchema);
export default Loan;
