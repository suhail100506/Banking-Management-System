import AuditLog from '../models/AuditLog.js';
import Transaction from '../models/Transaction.js';
import Account from '../models/Account.js';
import Loan from '../models/Loan.js';
import Branch from '../models/Branch.js';

export const getAuditLogs = async (req, res, next) => {
  try {
    const { startDate, endDate, userId, action, module, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (userId) filter.userId = userId;
    if (action) filter.action = action;
    if (module) filter.module = module;

    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
      };
    }

    const count = await AuditLog.countDocuments(filter);
    const logs = await AuditLog.find(filter)
      .populate('userId', 'fullName email role')
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 });

    res.status(200).json({
      logs,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalResults: count
    });
  } catch (error) {
    next(error);
  }
};

export const getTransactionReports = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = {};

    if (startDate && endDate) {
      dateFilter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
      };
    }

    // Aggregate stats by transactionType
    const typeAgg = await Transaction.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$transactionType', totalVolume: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    // Aggregate stats by status
    const statusAgg = await Transaction.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$status', totalVolume: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    // Compile daily stats
    const dailyAgg = await Transaction.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalVolume: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      byType: typeAgg,
      byStatus: statusAgg,
      dailyStats: dailyAgg
    });
  } catch (error) {
    next(error);
  }
};

export const getBalanceSheet = async (req, res, next) => {
  try {
    const accounts = await Account.find({ isDeleted: false });
    
    // Sum deposits/assets, current liabilities, and details
    let totalDeposits = 0;
    const typeDistribution = {
      SAVINGS: 0,
      CURRENT: 0,
      FIXED_DEPOSIT: 0,
      RECURRING_DEPOSIT: 0
    };

    accounts.forEach(acc => {
      totalDeposits += acc.balance;
      if (typeDistribution[acc.accountType] !== undefined) {
        typeDistribution[acc.accountType] += acc.balance;
      }
    });

    // Branch breakdown
    const branchBreakdown = await Account.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: '$branchId',
          totalBalance: { $sum: '$balance' },
          accountCount: { $sum: 1 }
        }
      }
    ]);

    // Populate branch details
    const branches = await Branch.find();
    const branchBreakdownWithDetails = branchBreakdown.map(bb => {
      const branch = branches.find(b => b._id.toString() === bb._id?.toString());
      return {
        ...bb,
        branchName: branch ? branch.branchName : 'Main Branch',
        branchCode: branch ? branch.branchCode : 'N/A'
      };
    });

    res.status(200).json({
      totalDeposits,
      typeDistribution,
      branchBreakdown: branchBreakdownWithDetails
    });
  } catch (error) {
    next(error);
  }
};

export const getLoanReports = async (req, res, next) => {
  try {
    const loans = await Loan.find();
    
    let totalDisbursed = 0;
    let activeLoansCount = 0;
    const typeDistribution = {
      PERSONAL: 0,
      HOME: 0,
      VEHICLE: 0,
      EDUCATION: 0,
      GOLD: 0
    };

    loans.forEach(loan => {
      if (['APPROVED', 'DISBURSED'].includes(loan.status)) {
        totalDisbursed += loan.principalAmount;
        activeLoansCount++;
      }
      if (typeDistribution[loan.loanType] !== undefined) {
        typeDistribution[loan.loanType] += loan.principalAmount;
      }
    });

    res.status(200).json({
      totalDisbursed,
      activeLoansCount,
      typeDistribution
    });
  } catch (error) {
    next(error);
  }
};

export const exportCSV = async (req, res, next) => {
  try {
    const { reportType } = req.query; // 'transactions' or 'audit' or 'loans'
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${reportType || 'report'}-${Date.now()}.csv`);

    let csvContent = '';

    if (reportType === 'transactions') {
      const txns = await Transaction.find().populate({
        path: 'fromAccountId toAccountId',
        select: 'accountNumber'
      });
      csvContent = 'Transaction ID,Type,Amount,Currency,From Account,To Account,Status,Date\n';
      txns.forEach(t => {
        csvContent += `"${t.transactionId}","${t.transactionType}",${t.amount},"${t.currency}","${t.fromAccountId?.accountNumber || ''}","${t.toAccountId?.accountNumber || ''}","${t.status}","${t.createdAt.toISOString()}"\n`;
      });
    } else if (reportType === 'loans') {
      const loans = await Loan.find().populate('customerId', 'fullName');
      csvContent = 'Loan ID,Customer,Type,Principal Amount,EMI,Status,Applied Date\n';
      loans.forEach(l => {
        csvContent += `"${l.loanId}","${l.customerId?.fullName || ''}","${l.loanType}",${l.principalAmount},${l.emiAmount},"${l.status}","${l.appliedAt.toISOString()}"\n`;
      });
    } else {
      const logs = await AuditLog.find().populate('userId', 'fullName');
      csvContent = 'User,Action,Module,IP Address,Date\n';
      logs.forEach(l => {
        csvContent += `"${l.userId?.fullName || 'System'}","${l.action}","${l.module}","${l.ipAddress}","${l.createdAt.toISOString()}"\n`;
      });
    }

    res.write(csvContent);
    res.end();
  } catch (error) {
    next(error);
  }
};
