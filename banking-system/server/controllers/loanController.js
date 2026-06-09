import Loan from '../models/Loan.js';
import Account from '../models/Account.js';
import LoanRepayment from '../models/LoanRepayment.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { logAudit } from '../middleware/auditLogger.js';
import mongoose from 'mongoose';

const generateLoanId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `LN${Date.now()}${rand}`;
};

const generateRepaymentId = () => {
  return `RPY${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`;
};

const generateTxnId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `TXN${Date.now()}${rand}`;
};

export const applyLoan = async (req, res, next) => {
  try {
    const { accountId, loanType, principalAmount, interestRate, tenureMonths, remarks } = req.body;

    if (!accountId || !loanType || !principalAmount || !interestRate || !tenureMonths) {
      return res.status(400).json({ message: 'All loan fields are required' });
    }

    const account = await Account.findOne({ _id: accountId, customerId: req.user.userId, isDeleted: false });
    if (!account) {
      return res.status(404).json({ message: 'Linked account not found or does not belong to you' });
    }

    const P = parseFloat(principalAmount);
    const r = parseFloat(interestRate) / 12 / 100; // Monthly interest rate
    const n = parseInt(tenureMonths, 10);

    // Monthly EMI calculation formula: EMI = [P x r x (1+r)^n] / [(1+r)^n - 1]
    let emiAmount = 0;
    if (r === 0) {
      emiAmount = P / n;
    } else {
      emiAmount = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    }

    const loanId = generateLoanId();
    const loan = await Loan.create({
      loanId,
      customerId: req.user.userId,
      accountId,
      loanType,
      principalAmount: P,
      interestRate: parseFloat(interestRate),
      tenureMonths: n,
      emiAmount: Math.round(emiAmount * 100) / 100,
      status: 'APPLIED',
      remarks
    });

    await logAudit({
      userId: req.user.userId,
      action: 'LOAN_APPLIED',
      module: 'LOAN',
      targetId: loan._id,
      targetModel: 'Loan',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { loanId, amount: P }
    });

    res.status(201).json({
      message: 'Loan application submitted successfully',
      loan
    });
  } catch (error) {
    next(error);
  }
};

export const getLoans = async (req, res, next) => {
  try {
    const { status, type } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.loanType = type;

    const loans = await Loan.find(filter)
      .populate('customerId', 'fullName email phone')
      .populate('accountId', 'accountNumber')
      .sort({ appliedAt: -1 });

    res.status(200).json({ loans });
  } catch (error) {
    next(error);
  }
};

export const getMyLoans = async (req, res, next) => {
  try {
    const loans = await Loan.find({ customerId: req.user.userId })
      .populate('accountId', 'accountNumber')
      .sort({ appliedAt: -1 });
    
    res.status(200).json({ loans });
  } catch (error) {
    next(error);
  }
};

export const getLoanById = async (req, res, next) => {
  try {
    const loan = await Loan.findById(req.params.id)
      .populate('customerId', 'fullName email phone')
      .populate('accountId', 'accountNumber');

    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    if (req.user.role === 'CUSTOMER' && loan.customerId._id.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Forbidden: You cannot access this loan' });
    }

    res.status(200).json({ loan });
  } catch (error) {
    next(error);
  }
};

export const approveLoan = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { remarks } = req.body;
    const loan = await Loan.findById(req.params.id).session(session);

    if (!loan) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Loan not found' });
    }

    if (loan.status !== 'APPLIED' && loan.status !== 'UNDER_REVIEW') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: `Loan is already in status: ${loan.status}` });
    }

    // Disburse funds: credit loan principal amount directly to customer account
    const account = await Account.findById(loan.accountId).session(session);
    if (!account) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Target customer account not found' });
    }

    // Atomic update balance
    const updatedAccount = await Account.findByIdAndUpdate(
      account._id,
      { $inc: { balance: loan.principalAmount }, updatedAt: new Date() },
      { new: true, session }
    );

    // Create append-only disbursement transaction
    const txnId = generateTxnId();
    const transaction = await Transaction.create([{
      transactionId: txnId,
      toAccountId: account._id,
      transactionType: 'DEPOSIT',
      amount: loan.principalAmount,
      balanceAfter: updatedAccount.balance,
      description: `Disbursement of Loan ID: ${loan.loanId}`,
      status: 'SUCCESS',
      processedBy: req.user.userId
    }], { session });

    // Update loan status to DISBURSED
    loan.status = 'DISBURSED';
    loan.approvedAt = new Date();
    loan.approvedBy = req.user.userId;
    loan.disbursedAt = new Date();
    loan.remarks = remarks || 'Loan Approved & Disbursed';
    await loan.save({ session });

    await session.commitTransaction();
    session.endSession();

    await logAudit({
      userId: req.user.userId,
      action: 'LOAN_APPROVED_AND_DISBURSED',
      module: 'LOAN',
      targetId: loan._id,
      targetModel: 'Loan',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { loanId: loan.loanId, amount: loan.principalAmount }
    });

    res.status(200).json({
      message: 'Loan approved and funds disbursed successfully',
      loan
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

export const rejectLoan = async (req, res, next) => {
  try {
    const { remarks } = req.body;
    const loan = await Loan.findById(req.params.id);

    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    if (loan.status !== 'APPLIED' && loan.status !== 'UNDER_REVIEW') {
      return res.status(400).json({ message: `Loan is already in status: ${loan.status}` });
    }

    loan.status = 'REJECTED';
    loan.remarks = remarks || 'Loan application rejected';
    await loan.save();

    await logAudit({
      userId: req.user.userId,
      action: 'LOAN_REJECTED',
      module: 'LOAN',
      targetId: loan._id,
      targetModel: 'Loan',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { loanId: loan.loanId, reason: remarks }
    });

    res.status(200).json({
      message: 'Loan application rejected successfully',
      loan
    });
  } catch (error) {
    next(error);
  }
};

export const repayLoan = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { amount } = req.body;
    if (!amount || parseFloat(amount) <= 0) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'A positive repayment amount is required' });
    }

    const loan = await Loan.findById(req.params.id).session(session);
    if (!loan) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Loan not found' });
    }

    if (loan.status !== 'DISBURSED') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Loan is not active or has not been disbursed yet' });
    }

    // Check customer's account balance
    const account = await Account.findById(loan.accountId).session(session);
    if (!account) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Customer account linked to this loan was not found' });
    }

    const repayAmount = parseFloat(amount);
    if (account.balance < repayAmount) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Insufficient funds in the linked account to complete this repayment' });
    }

    // Debit payment from customer account
    const updatedAccount = await Account.findByIdAndUpdate(
      account._id,
      { $inc: { balance: -repayAmount }, updatedAt: new Date() },
      { new: true, session }
    );

    // Create append-only Transaction
    const txnId = generateTxnId();
    const transaction = await Transaction.create([{
      transactionId: txnId,
      fromAccountId: account._id,
      transactionType: 'WITHDRAWAL',
      amount: repayAmount,
      balanceAfter: updatedAccount.balance,
      description: `Loan Repayment for Loan ID: ${loan.loanId}`,
      status: 'SUCCESS',
      processedBy: req.user.userId
    }], { session });

    // Calculate remaining loan balance
    // Get sum of past repayments
    const pastRepayments = await LoanRepayment.find({ loanId: loan._id }).session(session);
    const totalPaidSoFar = pastRepayments.reduce((acc, r) => acc + r.paidAmount, 0);
    
    // Simplistic loan tracking (principal - repayments)
    const currentRemaining = Math.max(0, loan.principalAmount - totalPaidSoFar);
    const newRemaining = Math.max(0, currentRemaining - repayAmount);

    // Create LoanRepayment document
    const repaymentId = generateRepaymentId();
    const repayment = await LoanRepayment.create([{
      repaymentId,
      loanId: loan._id,
      paidAmount: repayAmount,
      remainingBalance: newRemaining,
      transactionId: transaction[0]._id,
      paidBy: req.user.userId
    }], { session });

    // If fully paid, close loan
    if (newRemaining <= 0) {
      loan.status = 'CLOSED';
      await loan.save({ session });
    }

    await session.commitTransaction();
    session.endSession();

    await logAudit({
      userId: req.user.userId,
      action: 'LOAN_REPAYMENT_PROCESSED',
      module: 'LOAN',
      targetId: repayment[0]._id,
      targetModel: 'LoanRepayment',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { loanId: loan.loanId, paidAmount: repayAmount, remaining: newRemaining }
    });

    res.status(201).json({
      message: 'Loan repayment successfully processed',
      repayment: repayment[0]
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

export const getRepayments = async (req, res, next) => {
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    if (req.user.role === 'CUSTOMER' && loan.customerId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Forbidden: You cannot access these repayments' });
    }

    const repayments = await LoanRepayment.find({ loanId: loan._id })
      .populate('paidBy', 'fullName role')
      .sort({ paidAt: -1 });

    res.status(200).json({ repayments });
  } catch (error) {
    next(error);
  }
};
