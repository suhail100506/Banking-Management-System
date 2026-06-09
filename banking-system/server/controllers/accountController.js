import Account from '../models/Account.js';
import User from '../models/User.js';
import Branch from '../models/Branch.js';
import Transaction from '../models/Transaction.js';
import { generateAccountNumber } from '../utils/generateAccountNumber.js';
import { generateStatementPDF } from '../utils/pdfExport.js';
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

export const createAccount = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { customerId, accountType, initialDeposit, branchId, interestRate, nominee } = req.body;

    if (!customerId || !accountType || !branchId) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Customer, account type, and branch are required' });
    }

    const customer = await User.findOne({ _id: customerId, isDeleted: false });
    if (!customer) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Customer not found' });
    }

    // KYC Verification check: customer must have VERIFIED KYC to open CURRENT or FD account
    if (['CURRENT', 'FIXED_DEPOSIT'].includes(accountType) && customer.kycStatus !== 'VERIFIED') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ 
        message: `Customer KYC must be VERIFIED to open a ${accountType} account. Current KYC status is ${customer.kycStatus}.` 
      });
    }

    const branch = await Branch.findById(branchId);
    if (!branch) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Branch not found' });
    }

    // Generate 12-digit account number
    const accountNumber = await generateAccountNumber(branch.branchCode, accountType);

    // Initial deposit validation
    const depositAmount = parseFloat(initialDeposit) || 0;
    if (depositAmount < 0) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Initial deposit cannot be negative' });
    }

    // Create Account document
    const account = new Account({
      accountNumber,
      customerId,
      branchId,
      accountType,
      balance: depositAmount,
      interestRate: interestRate || 0,
      nominee: nominee || {},
      status: 'ACTIVE'
    });

    await account.save({ session });

    // If initial deposit > 0, write transaction log
    if (depositAmount > 0) {
      const txnId = generateTxnId();
      await Transaction.create([{
        transactionId: txnId,
        toAccountId: account._id,
        transactionType: 'DEPOSIT',
        amount: depositAmount,
        balanceAfter: depositAmount,
        description: 'Initial deposit upon account opening',
        status: 'SUCCESS',
        processedBy: req.user.userId
      }], { session });
    }

    await session.commitTransaction();
    session.endSession();

    await logAudit({
      userId: req.user.userId,
      action: 'ACCOUNT_CREATED',
      module: 'ACCOUNT',
      targetId: account._id,
      targetModel: 'Account',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { accountNumber, accountType, balance: depositAmount }
    });

    res.status(201).json({
      message: 'Account created successfully',
      account
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

export const getAccounts = async (req, res, next) => {
  try {
    const { branch, type, status, search, page = 1, limit = 20 } = req.query;
    const filter = { isDeleted: false };

    if (branch) filter.branchId = branch;
    if (type) filter.accountType = type;
    if (status) filter.status = status;

    let customerIds = [];
    if (search) {
      // Find customers matching search term (name/email/phone)
      const matches = await User.find({
        $or: [
          { fullName: new RegExp(search, 'i') },
          { email: new RegExp(search, 'i') },
          { phone: new RegExp(search, 'i') }
        ]
      }).select('_id');
      customerIds = matches.map(m => m._id);
      filter.customerId = { $in: customerIds };
    }

    const count = await Account.countDocuments(filter);
    const accounts = await Account.find(filter)
      .populate('customerId', 'fullName email phone kycStatus')
      .populate('branchId', 'branchName branchCode')
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 });

    res.status(200).json({
      accounts,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalResults: count
    });
  } catch (error) {
    next(error);
  }
};

export const getMyAccounts = async (req, res, next) => {
  try {
    const accounts = await Account.find({ 
      customerId: req.user.userId, 
      isDeleted: false 
    }).populate('branchId', 'branchName branchCode');
    
    res.status(200).json({ accounts });
  } catch (error) {
    next(error);
  }
};

export const getAccountById = async (req, res, next) => {
  try {
    const account = await Account.findOne({ _id: req.params.id, isDeleted: false })
      .populate('customerId', 'fullName email phone kycStatus')
      .populate('branchId', 'branchName branchCode');

    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Customer can only view their own account
    if (req.user.role === 'CUSTOMER' && account.customerId._id.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Forbidden: You cannot access this account' });
    }

    res.status(200).json({ account });
  } catch (error) {
    next(error);
  }
};

export const updateAccount = async (req, res, next) => {
  try {
    const { nominee } = req.body;
    const account = await Account.findOne({ _id: req.params.id, isDeleted: false });

    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Role verification inside controller for Customer access
    if (req.user.role === 'CUSTOMER' && account.customerId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Forbidden: You cannot modify this account' });
    }

    if (nominee) {
      account.nominee = nominee;
    }
    
    account.updatedAt = new Date();
    await account.save();

    await logAudit({
      userId: req.user.userId,
      action: 'ACCOUNT_NOMINEE_UPDATED',
      module: 'ACCOUNT',
      targetId: account._id,
      targetModel: 'Account',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({
      message: 'Account nominee updated successfully',
      account
    });
  } catch (error) {
    next(error);
  }
};

export const closeAccount = async (req, res, next) => {
  try {
    const account = await Account.findOne({ _id: req.params.id, isDeleted: false });

    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Final balance check: Final balance must be 0 to close
    if (account.balance > 0) {
      return res.status(400).json({ 
        message: `Cannot close account. Account has an active balance of INR ${account.balance.toFixed(2)}. Withdraw all funds before closing.` 
      });
    }

    // Soft delete: status CLOSED, isDeleted true, deletedAt now
    account.status = 'CLOSED';
    account.isDeleted = true;
    account.deletedAt = new Date();
    await account.save();

    await logAudit({
      userId: req.user.userId,
      action: 'ACCOUNT_CLOSED',
      module: 'ACCOUNT',
      targetId: account._id,
      targetModel: 'Account',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({ message: 'Account closed successfully (soft-deleted)' });
  } catch (error) {
    next(error);
  }
};

export const downloadStatement = async (req, res, next) => {
  try {
    const account = await Account.findOne({ _id: req.params.id, isDeleted: false });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    if (req.user.role === 'CUSTOMER' && account.customerId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Forbidden: You cannot access this statement' });
    }

    const customer = await User.findById(account.customerId);

    // Get date range parameters
    const { startDate, endDate } = req.query;
    const dateQuery = {
      $or: [
        { fromAccountId: account._id },
        { toAccountId: account._id }
      ]
    };

    if (startDate && endDate) {
      dateQuery.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
      };
    }

    const transactions = await Transaction.find(dateQuery).sort({ createdAt: 1 });

    generateStatementPDF(res, account, customer, transactions, { startDate, endDate });

    await logAudit({
      userId: req.user.userId,
      action: 'STATEMENT_DOWNLOADED',
      module: 'ACCOUNT',
      targetId: account._id,
      targetModel: 'Account',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { startDate, endDate }
    });
  } catch (error) {
    next(error);
  }
};
