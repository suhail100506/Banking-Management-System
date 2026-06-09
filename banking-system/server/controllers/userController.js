import User from '../models/User.js';
import Account from '../models/Account.js';
import Loan from '../models/Loan.js';
import bcrypt from 'bcryptjs';
import { logAudit } from '../middleware/auditLogger.js';

export const getUsers = async (req, res, next) => {
  try {
    const { role, branchId, search, page = 1, limit = 20 } = req.query;
    const filter = { isDeleted: false };

    if (role) filter.role = role;
    if (branchId) filter.branchId = branchId;

    if (search) {
      filter.$or = [
        { fullName: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
        { phone: new RegExp(search, 'i') }
      ];
    }

    const count = await User.countDocuments(filter);
    const users = await User.find(filter)
      .populate('branchId', 'branchName branchCode')
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 });

    res.status(200).json({
      users,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalResults: count
    });
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const { fullName, email, phone, password, role, branchId } = req.body;

    if (!fullName || !email || !phone || !password || !role) {
      return res.status(400).json({ message: 'Full name, email, phone, password, and role are required' });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      fullName,
      email,
      phone,
      passwordHash,
      role,
      branchId: branchId || null,
      kycStatus: role === 'CUSTOMER' ? 'PENDING' : 'VERIFIED' // Staff roles are pre-verified
    });

    await logAudit({
      userId: req.user.userId,
      action: 'USER_CREATED_BY_ADMIN',
      module: 'USER',
      targetId: user._id,
      targetModel: 'User',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { email: user.email, role: user.role }
    });

    res.status(201).json({
      message: 'User created successfully',
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        branchId: user.branchId
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    // Check if customer is fetching someone else
    if (req.user.role === 'CUSTOMER' && req.params.id !== req.user.userId) {
      return res.status(403).json({ message: 'Forbidden: You can only view your own profile' });
    }

    const user = await User.findOne({ _id: req.params.id, isDeleted: false })
      .populate('branchId', 'branchName branchCode');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { fullName, phone, branchId, role, isActive, password, profilePhoto } = req.body;
    
    // Check permissions
    if (req.user.role === 'CUSTOMER' && req.params.id !== req.user.userId) {
      return res.status(403).json({ message: 'Forbidden: You cannot modify this profile' });
    }

    const user = await User.findOne({ _id: req.params.id, isDeleted: false });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields (always PATCH/partial, never replace)
    if (fullName) user.fullName = fullName;
    if (phone) user.phone = phone;
    if (profilePhoto) user.profilePhoto = profilePhoto;

    // Password change
    if (password) {
      const salt = await bcrypt.genSalt(12);
      user.passwordHash = await bcrypt.hash(password, salt);
    }

    // Role-dependent staff parameters
    if (['SUPER_ADMIN', 'BANK_ADMIN'].includes(req.user.role)) {
      if (branchId !== undefined) user.branchId = branchId || null;
      if (isActive !== undefined) user.isActive = isActive;
    }
    if (req.user.role === 'SUPER_ADMIN') {
      if (role) user.role = role;
    }

    user.updatedAt = new Date();
    await user.save();

    await logAudit({
      userId: req.user.userId,
      action: 'USER_UPDATED',
      module: 'USER',
      targetId: user._id,
      targetModel: 'User',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({
      message: 'User updated successfully',
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        branchId: user.branchId,
        isActive: user.isActive,
        kycStatus: user.kycStatus
      }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, isDeleted: false });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Soft delete user
    user.isDeleted = true;
    user.isActive = false;
    user.deletedAt = new Date();
    await user.save();

    // Soft delete all customer accounts
    await Account.updateMany(
      { customerId: user._id, isDeleted: false },
      { isDeleted: true, status: 'CLOSED', deletedAt: new Date() }
    );

    await logAudit({
      userId: req.user.userId,
      action: 'USER_SOFT_DELETED',
      module: 'USER',
      targetId: user._id,
      targetModel: 'User',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({ message: 'User soft-deleted successfully along with their accounts' });
  } catch (error) {
    next(error);
  }
};

export const updateKYC = async (req, res, next) => {
  try {
    const { kycStatus } = req.body;
    if (!['PENDING', 'VERIFIED', 'REJECTED'].includes(kycStatus)) {
      return res.status(400).json({ message: 'Invalid KYC status value' });
    }

    const user = await User.findOne({ _id: req.params.id, isDeleted: false });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.kycStatus = kycStatus;
    user.updatedAt = new Date();
    await user.save();

    await logAudit({
      userId: req.user.userId,
      action: `KYC_STATUS_UPDATED_${kycStatus}`,
      module: 'USER',
      targetId: user._id,
      targetModel: 'User',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({
      message: `KYC status updated to ${kycStatus} successfully`,
      user
    });
  } catch (error) {
    next(error);
  }
};

export const getUserAccountsAndLoans = async (req, res, next) => {
  try {
    const customerId = req.params.id;

    // Confirm existence
    const customer = await User.findOne({ _id: customerId, isDeleted: false });
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const accounts = await Account.find({ customerId, isDeleted: false })
      .populate('branchId', 'branchName branchCode');
      
    const loans = await Loan.find({ customerId })
      .populate('accountId', 'accountNumber');

    res.status(200).json({
      customer: {
        _id: customer._id,
        fullName: customer.fullName,
        email: customer.email,
        phone: customer.phone,
        kycStatus: customer.kycStatus,
        isActive: customer.isActive
      },
      accounts,
      loans
    });
  } catch (error) {
    next(error);
  }
};
