import Transaction from '../models/Transaction.js';
import Account from '../models/Account.js';
import FeeConfig from '../models/FeeConfig.js';
import User from '../models/User.js';
import { generateReceiptPDF } from '../utils/pdfExport.js';
import { logAudit } from '../middleware/auditLogger.js';
import mongoose from 'mongoose';

const generateTxnId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `TXN${Date.now()}${rand}`;
};

export const deposit = async (req, res, next) => {
  try {
    const { accountNumber, amount, description } = req.body;

    if (!accountNumber || !amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ message: 'Valid account number and positive amount are required' });
    }

    const account = await Account.findOne({ accountNumber, isDeleted: false });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    if (account.status !== 'ACTIVE') {
      return res.status(400).json({ message: `Account is currently ${account.status}. Deposits are not allowed.` });
    }

    // Atomic increment using $inc
    const depositAmount = parseFloat(amount);
    const updatedAccount = await Account.findByIdAndUpdate(
      account._id,
      { $inc: { balance: depositAmount }, updatedAt: new Date() },
      { new: true }
    );

    const txnId = generateTxnId();
    const transaction = await Transaction.create({
      transactionId: txnId,
      toAccountId: account._id,
      transactionType: 'DEPOSIT',
      amount: depositAmount,
      balanceAfter: updatedAccount.balance,
      description: description || 'Cash Deposit',
      status: 'SUCCESS',
      processedBy: req.user.userId
    });

    await logAudit({
      userId: req.user.userId,
      action: 'DEPOSIT_PROCESSED',
      module: 'TRANSACTION',
      targetId: transaction._id,
      targetModel: 'Transaction',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { accountNumber, amount: depositAmount }
    });

    res.status(201).json({
      message: 'Deposit successful',
      transaction
    });
  } catch (error) {
    next(error);
  }
};

export const withdrawal = async (req, res, next) => {
  try {
    const { accountNumber, amount, description } = req.body;

    if (!accountNumber || !amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ message: 'Valid account number and positive amount are required' });
    }

    const account = await Account.findOne({ accountNumber, isDeleted: false });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    if (account.status !== 'ACTIVE') {
      return res.status(400).json({ message: `Account is currently ${account.status}. Withdrawals are not allowed.` });
    }

    // Customer can only withdraw from their own account
    if (req.user.role === 'CUSTOMER' && account.customerId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Forbidden: You cannot withdraw from this account' });
    }

    const withdrawAmount = parseFloat(amount);
    
    // Balance check
    if (account.balance < withdrawAmount) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }

    // Minimum balance enforcement (₹500 for SAVINGS)
    if (account.accountType === 'SAVINGS' && (account.balance - withdrawAmount) < 500) {
      return res.status(400).json({ message: 'Withdrawal denied: Must maintain a minimum balance of INR 500 for SAVINGS accounts.' });
    }

    // Atomic decrement using $inc with negative amount
    const updatedAccount = await Account.findByIdAndUpdate(
      account._id,
      { $inc: { balance: -withdrawAmount }, updatedAt: new Date() },
      { new: true }
    );

    const txnId = generateTxnId();
    const transaction = await Transaction.create({
      transactionId: txnId,
      fromAccountId: account._id,
      transactionType: 'WITHDRAWAL',
      amount: withdrawAmount,
      balanceAfter: updatedAccount.balance,
      description: description || 'Cash Withdrawal',
      status: 'SUCCESS',
      processedBy: req.user.userId
    });

    await logAudit({
      userId: req.user.userId,
      action: 'WITHDRAWAL_PROCESSED',
      module: 'TRANSACTION',
      targetId: transaction._id,
      targetModel: 'Transaction',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { accountNumber, amount: withdrawAmount }
    });

    res.status(201).json({
      message: 'Withdrawal successful',
      transaction
    });
  } catch (error) {
    next(error);
  }
};

export const transfer = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { fromAccountNumber, toAccountNumber, amount, description } = req.body;

    if (!fromAccountNumber || !toAccountNumber || !amount || parseFloat(amount) <= 0) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Valid accounts and a positive transfer amount are required' });
    }

    if (fromAccountNumber === toAccountNumber) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Source and destination accounts cannot be the same' });
    }

    const fromAccount = await Account.findOne({ accountNumber: fromAccountNumber, isDeleted: false }).session(session);
    const toAccount = await Account.findOne({ accountNumber: toAccountNumber, isDeleted: false }).session(session);

    if (!fromAccount || !toAccount) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'One or both accounts could not be found' });
    }

    if (fromAccount.status !== 'ACTIVE' || toAccount.status !== 'ACTIVE') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Both accounts must be ACTIVE to perform a transfer' });
    }

    // Verify ownership if initiator is CUSTOMER
    if (req.user.role === 'CUSTOMER' && fromAccount.customerId.toString() !== req.user.userId) {
      await session.abortTransaction();
      session.endSession();
      return res.status(403).json({ message: 'Forbidden: You can only transfer funds from your own accounts' });
    }

    const transferAmount = parseFloat(amount);

    // Fetch fee config if applicable
    const feeConfig = await FeeConfig.findOne({ feeType: 'TRANSFER_FEE' }).session(session);
    const feeAmount = feeConfig ? feeConfig.amount : 0;
    const totalDebit = transferAmount + feeAmount;

    // Check balance
    if (fromAccount.balance < totalDebit) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: `Insufficient balance. Required: INR ${totalDebit.toFixed(2)}` });
    }

    // Minimum balance enforcement for source account
    if (fromAccount.accountType === 'SAVINGS' && (fromAccount.balance - totalDebit) < 500) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Transfer denied: Source SAVINGS account must maintain a minimum balance of INR 500.' });
    }

    // Perform atomic balance updates
    const updatedFromAccount = await Account.findByIdAndUpdate(
      fromAccount._id,
      { $inc: { balance: -totalDebit }, updatedAt: new Date() },
      { new: true, session }
    );

    const updatedToAccount = await Account.findByIdAndUpdate(
      toAccount._id,
      { $inc: { balance: transferAmount }, updatedAt: new Date() },
      { new: true, session }
    );

    // Create append-only transactions
    const debitTxnId = generateTxnId();
    const debitTxn = await Transaction.create([{
      transactionId: debitTxnId,
      fromAccountId: fromAccount._id,
      toAccountId: toAccount._id,
      transactionType: 'TRANSFER',
      amount: transferAmount,
      balanceAfter: updatedFromAccount.balance + feeAmount, // balance after transfer, before fee
      description: description || `Transfer to ${toAccountNumber}`,
      status: 'SUCCESS',
      processedBy: req.user.userId
    }], { session });

    // If fee exists, create a fee transaction
    if (feeAmount > 0) {
      const feeTxnId = generateTxnId();
      await Transaction.create([{
        transactionId: feeTxnId,
        fromAccountId: fromAccount._id,
        transactionType: 'FEE',
        amount: feeAmount,
        balanceAfter: updatedFromAccount.balance, // final balance snapshot
        description: 'Outward Transfer Processing Fee',
        status: 'SUCCESS',
        processedBy: req.user.userId
      }], { session });
    }

    const creditTxnId = generateTxnId();
    await Transaction.create([{
      transactionId: creditTxnId,
      fromAccountId: fromAccount._id,
      toAccountId: toAccount._id,
      transactionType: 'TRANSFER',
      amount: transferAmount,
      balanceAfter: updatedToAccount.balance,
      description: description || `Transfer from ${fromAccountNumber}`,
      status: 'SUCCESS',
      processedBy: req.user.userId
    }], { session });

    await session.commitTransaction();
    session.endSession();

    await logAudit({
      userId: req.user.userId,
      action: 'TRANSFER_PROCESSED',
      module: 'TRANSACTION',
      targetId: debitTxn[0]._id,
      targetModel: 'Transaction',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { fromAccount: fromAccountNumber, toAccount: toAccountNumber, amount: transferAmount, fee: feeAmount }
    });

    res.status(201).json({
      message: 'Transfer completed successfully',
      debitTransaction: debitTxn[0]
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

export const getTransactions = async (req, res, next) => {
  try {
    const { branchId, type, status, minAmount, maxAmount, startDate, endDate, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (type) filter.transactionType = type;
    if (status) filter.status = status;
    
    if (minAmount || maxAmount) {
      filter.amount = {};
      if (minAmount) filter.amount.$gte = parseFloat(minAmount);
      if (maxAmount) filter.amount.$lte = parseFloat(maxAmount);
    }

    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
      };
    }

    // Branch filter for staff
    if (branchId) {
      // Find accounts belonging to this branch
      const branchAccounts = await Account.find({ branchId }).select('_id');
      const accountIds = branchAccounts.map(a => a._id);
      filter.$or = [
        { fromAccountId: { $in: accountIds } },
        { toAccountId: { $in: accountIds } }
      ];
    }

    const count = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .populate({
        path: 'fromAccountId',
        populate: { path: 'customerId', select: 'fullName' }
      })
      .populate({
        path: 'toAccountId',
        populate: { path: 'customerId', select: 'fullName' }
      })
      .populate('processedBy', 'fullName role')
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 });

    res.status(200).json({
      transactions,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalResults: count
    });
  } catch (error) {
    next(error);
  }
};

export const getMyTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    // Find all own accounts
    const accounts = await Account.find({ customerId: req.user.userId }).select('_id');
    const accountIds = accounts.map(a => a._id);

    const filter = {
      $or: [
        { fromAccountId: { $in: accountIds } },
        { toAccountId: { $in: accountIds } }
      ]
    };

    const count = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .populate({
        path: 'fromAccountId',
        select: 'accountNumber accountType'
      })
      .populate({
        path: 'toAccountId',
        select: 'accountNumber accountType'
      })
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 });

    res.status(200).json({
      transactions,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalResults: count
    });
  } catch (error) {
    next(error);
  }
};

export const getTransactionById = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('fromAccountId')
      .populate('toAccountId');

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Owner checks for customer
    if (req.user.role === 'CUSTOMER') {
      const ownAccounts = await Account.find({ customerId: req.user.userId }).select('_id');
      const ownIds = ownAccounts.map(a => a._id.toString());
      
      const fromId = transaction.fromAccountId ? transaction.fromAccountId._id.toString() : null;
      const toId = transaction.toAccountId ? transaction.toAccountId._id.toString() : null;

      if (!ownIds.includes(fromId) && !ownIds.includes(toId)) {
        return res.status(403).json({ message: 'Forbidden: You cannot access this transaction details' });
      }
    }

    res.status(200).json({ transaction });
  } catch (error) {
    next(error);
  }
};

export const getReceipt = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('fromAccountId')
      .populate('toAccountId');

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Customer security filter
    if (req.user.role === 'CUSTOMER') {
      const ownAccounts = await Account.find({ customerId: req.user.userId }).select('_id');
      const ownIds = ownAccounts.map(a => a._id.toString());
      
      const fromId = transaction.fromAccountId ? transaction.fromAccountId._id.toString() : null;
      const toId = transaction.toAccountId ? transaction.toAccountId._id.toString() : null;

      if (!ownIds.includes(fromId) && !ownIds.includes(toId)) {
        return res.status(403).json({ message: 'Forbidden: You cannot access this receipt' });
      }
    }

    generateReceiptPDF(res, transaction, transaction.fromAccountId, transaction.toAccountId);
  } catch (error) {
    next(error);
  }
};

export const reverseTransaction = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { reason } = req.body;
    if (!reason) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'A reason for reversal is required' });
    }

    const transaction = await Transaction.findById(req.params.id).session(session);
    if (!transaction) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Original transaction not found' });
    }

    if (transaction.status === 'REVERSED') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Transaction is already reversed' });
    }

    if (transaction.transactionType !== 'TRANSFER' && transaction.transactionType !== 'WITHDRAWAL' && transaction.transactionType !== 'DEPOSIT') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Only deposits, withdrawals, or transfers can be reversed' });
    }

    const revTxnId = generateTxnId();

    if (transaction.transactionType === 'TRANSFER') {
      // Return money back to source and take from destination
      const fromAcc = await Account.findById(transaction.fromAccountId).session(session);
      const toAcc = await Account.findById(transaction.toAccountId).session(session);

      if (!fromAcc || !toAcc) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({ message: 'Accounts involved in the transfer no longer exist' });
      }

      // Check if toAccount has enough balance to refund the transfer
      if (toAcc.balance < transaction.amount) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({ message: 'Reversal failed: Destination account does not have sufficient funds for withdrawal.' });
      }

      // Reverse balances
      const updatedFrom = await Account.findByIdAndUpdate(
        fromAcc._id,
        { $inc: { balance: transaction.amount }, updatedAt: new Date() },
        { new: true, session }
      );

      const updatedTo = await Account.findByIdAndUpdate(
        toAcc._id,
        { $inc: { balance: -transaction.amount }, updatedAt: new Date() },
        { new: true, session }
      );

      // Create Reversal Transaction
      await Transaction.create([{
        transactionId: revTxnId,
        fromAccountId: transaction.toAccountId, // inverted
        toAccountId: transaction.fromAccountId, // inverted
        transactionType: 'REVERSAL',
        amount: transaction.amount,
        balanceAfter: updatedFrom.balance,
        description: `Reversal of transfer ${transaction.transactionId}. Reason: ${reason}`,
        status: 'SUCCESS',
        reversalOfTransactionId: transaction.transactionId,
        processedBy: req.user.userId
      }], { session });

    } else if (transaction.transactionType === 'DEPOSIT') {
      // Reversing a deposit means withdrawing funds
      const acc = await Account.findById(transaction.toAccountId).session(session);
      if (!acc) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({ message: 'Account not found' });
      }

      if (acc.balance < transaction.amount) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({ message: 'Reversal failed: Account does not have sufficient funds.' });
      }

      const updated = await Account.findByIdAndUpdate(
        acc._id,
        { $inc: { balance: -transaction.amount }, updatedAt: new Date() },
        { new: true, session }
      );

      await Transaction.create([{
        transactionId: revTxnId,
        fromAccountId: acc._id,
        transactionType: 'REVERSAL',
        amount: transaction.amount,
        balanceAfter: updated.balance,
        description: `Reversal of deposit ${transaction.transactionId}. Reason: ${reason}`,
        status: 'SUCCESS',
        reversalOfTransactionId: transaction.transactionId,
        processedBy: req.user.userId
      }], { session });

    } else if (transaction.transactionType === 'WITHDRAWAL') {
      // Reversing a withdrawal means depositing funds back
      const acc = await Account.findById(transaction.fromAccountId).session(session);
      if (!acc) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({ message: 'Account not found' });
      }

      const updated = await Account.findByIdAndUpdate(
        acc._id,
        { $inc: { balance: transaction.amount }, updatedAt: new Date() },
        { new: true, session }
      );

      await Transaction.create([{
        transactionId: revTxnId,
        toAccountId: acc._id,
        transactionType: 'REVERSAL',
        amount: transaction.amount,
        balanceAfter: updated.balance,
        description: `Reversal of withdrawal ${transaction.transactionId}. Reason: ${reason}`,
        status: 'SUCCESS',
        reversalOfTransactionId: transaction.transactionId,
        processedBy: req.user.userId
      }], { session });
    }

    // Update original transaction status (Data rules: do NOT update original? Wait! Section 10: "Creates a new REVERSAL transaction document - does NOT update the original". Wait, let's keep original untouched, and mark it reversed? No, the rule says "does NOT update the original", so the original document remains in its exact state, and only the new transaction document logs the reversal of it!)
    // Wait, let's double check Section 4 T6: "Creates a new REVERSAL transaction document — does NOT update the original". So yes, original remains success. Let's do exactly that!
    
    await session.commitTransaction();
    session.endSession();

    await logAudit({
      userId: req.user.userId,
      action: 'TRANSACTION_REVERSED',
      module: 'TRANSACTION',
      targetId: transaction._id,
      targetModel: 'Transaction',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { originalId: transaction.transactionId, reason }
    });

    res.status(200).json({ message: 'Transaction reversed successfully. Reversal entry created.' });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};
