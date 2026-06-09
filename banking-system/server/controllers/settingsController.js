import FeeConfig from '../models/FeeConfig.js';
import Branch from '../models/Branch.js';
import { logAudit } from '../middleware/auditLogger.js';

// In-memory system config for simplicity
export let systemConfig = {
  bankName: 'Apex Global Bank',
  timezone: 'IST',
  maintenanceMode: false
};

export const getSystemConfig = async (req, res, next) => {
  try {
    res.status(200).json({ config: systemConfig });
  } catch (error) {
    next(error);
  }
};

export const updateSystemConfig = async (req, res, next) => {
  try {
    const { bankName, timezone, maintenanceMode } = req.body;
    
    if (bankName) systemConfig.bankName = bankName;
    if (timezone) systemConfig.timezone = timezone;
    if (maintenanceMode !== undefined) systemConfig.maintenanceMode = maintenanceMode;

    await logAudit({
      userId: req.user.userId,
      action: 'SYSTEM_CONFIG_UPDATED',
      module: 'SETTINGS',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: systemConfig
    });

    res.status(200).json({ message: 'System config updated successfully', config: systemConfig });
  } catch (error) {
    next(error);
  }
};

export const getFees = async (req, res, next) => {
  try {
    const fees = await FeeConfig.find();
    res.status(200).json({ fees });
  } catch (error) {
    next(error);
  }
};

export const updateFee = async (req, res, next) => {
  try {
    const { feeType } = req.params;
    const { amount } = req.body;

    if (amount === undefined || parseFloat(amount) < 0) {
      return res.status(400).json({ message: 'Valid positive amount is required' });
    }

    // Always PATCH, never replace the document
    let fee = await FeeConfig.findOne({ feeType });
    if (!fee) {
      fee = new FeeConfig({
        feeType,
        amount: parseFloat(amount),
        updatedBy: req.user.userId
      });
    } else {
      fee.amount = parseFloat(amount);
      fee.updatedBy = req.user.userId;
      fee.updatedAt = new Date();
    }
    
    await fee.save();

    await logAudit({
      userId: req.user.userId,
      action: `FEE_CONFIG_UPDATED_${feeType}`,
      module: 'SETTINGS',
      targetId: fee._id,
      targetModel: 'FeeConfig',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { feeType, amount }
    });

    res.status(200).json({ message: `Fee config for ${feeType} updated successfully`, fee });
  } catch (error) {
    next(error);
  }
};

export const getBranches = async (req, res, next) => {
  try {
    const branches = await Branch.find({ isActive: true });
    res.status(200).json({ branches });
  } catch (error) {
    next(error);
  }
};

export const updateBranch = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { branchName, address } = req.body;

    const branch = await Branch.findById(id);
    if (!branch) {
      return res.status(404).json({ message: 'Branch not found' });
    }

    // Always PATCH partial updates
    if (branchName) branch.branchName = branchName;
    if (address) {
      branch.address = {
        ...branch.address,
        ...address
      };
    }

    await branch.save();

    await logAudit({
      userId: req.user.userId,
      action: 'BRANCH_UPDATED',
      module: 'SETTINGS',
      targetId: branch._id,
      targetModel: 'Branch',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({ message: 'Branch updated successfully', branch });
  } catch (error) {
    next(error);
  }
};
