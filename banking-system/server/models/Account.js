import mongoose from 'mongoose';

const accountSchema = new mongoose.Schema({
  accountNumber: { type: String, required: true, unique: true, trim: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
  accountType: { 
    type: String, 
    enum: ['SAVINGS', 'CURRENT', 'FIXED_DEPOSIT', 'RECURRING_DEPOSIT'],
    required: true
  },
  balance: { type: Number, default: 0, min: [0, 'Balance cannot be negative'] },
  currency: { type: String, default: 'INR' },
  status: { 
    type: String, 
    enum: ['ACTIVE', 'DORMANT', 'FROZEN', 'CLOSED'], 
    default: 'ACTIVE' 
  },
  interestRate: { type: Number },
  maturityDate: { type: Date },
  nominee: {
    name: { type: String },
    relation: { type: String },
    phone: { type: String }
  },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  openedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

accountSchema.index({ accountNumber: 1 }, { unique: true });

const Account = mongoose.model('Account', accountSchema);
export default Account;
