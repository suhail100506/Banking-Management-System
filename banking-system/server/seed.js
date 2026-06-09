import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import OTP from './models/OTP.js';
import Branch from './models/Branch.js';
import Account from './models/Account.js';
import Transaction from './models/Transaction.js';
import Loan from './models/Loan.js';
import LoanRepayment from './models/LoanRepayment.js';
import AuditLog from './models/AuditLog.js';
import Notification from './models/Notification.js';
import FeeConfig from './models/FeeConfig.js';
import { config } from './config/env.js';

const generateTxnId = (index) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars.charAt((index + i) % chars.length);
  }
  return `TXN${Date.now() - index * 10000}${rand}`;
};

const generateLoanId = (index) => {
  return `LN${Date.now() - index * 20000}${index}`;
};

const runSeed = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(config.mongoUri);
    console.log('Connected.');

    // 1. Drop all collections
    console.log('Dropping collections...');
    await User.deleteMany({});
    await OTP.deleteMany({});
    await Branch.deleteMany({});
    await Account.deleteMany({});
    await Transaction.deleteMany({});
    await Loan.deleteMany({});
    await LoanRepayment.deleteMany({});
    await AuditLog.deleteMany({});
    await Notification.deleteMany({});
    await FeeConfig.deleteMany({});
    console.log('Collections cleared.');

    // Password hashes
    const superAdminPassword = await bcrypt.hash('SuperAdmin@123', 12);
    const commonPassword = await bcrypt.hash('Password@123', 12);

    // 2. Create Super Admin
    console.log('Creating Super Admin...');
    const superAdmin = await User.create({
      fullName: 'Super Administrator',
      email: 'superadmin@bank.com',
      phone: '1000000000',
      passwordHash: superAdminPassword,
      role: 'SUPER_ADMIN',
      kycStatus: 'VERIFIED'
    });

    // Create FeeConfigs
    await FeeConfig.create([
      { feeType: 'TRANSFER_FEE', amount: 15, updatedBy: superAdmin._id },
      { feeType: 'ATM_FEE', amount: 20, updatedBy: superAdmin._id },
      { feeType: 'MAINTENANCE_FEE', amount: 100, updatedBy: superAdmin._id }
    ]);

    // 3. Create Branches
    console.log('Creating Branches...');
    const branchMain = await Branch.create({
      branchName: 'Main Branch',
      branchCode: '0001',
      address: {
        street: '101 Financial District St',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        country: 'India'
      },
      isActive: true
    });

    const branchWest = await Branch.create({
      branchName: 'West Branch',
      branchCode: '0002',
      address: {
        street: '202 Corporate Link Rd',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411001',
        country: 'India'
      },
      isActive: true
    });

    // 4. Create Bank Admins
    console.log('Creating Bank Admins...');
    const bankAdmin1 = await User.create({
      fullName: 'John Admin Main',
      email: 'bankadmin1@bank.com',
      phone: '2000000001',
      passwordHash: commonPassword,
      role: 'BANK_ADMIN',
      branchId: branchMain._id,
      kycStatus: 'VERIFIED'
    });
    branchMain.adminId = bankAdmin1._id;
    await branchMain.save();

    const bankAdmin2 = await User.create({
      fullName: 'Sarah Admin West',
      email: 'bankadmin2@bank.com',
      phone: '2000000002',
      passwordHash: commonPassword,
      role: 'BANK_ADMIN',
      branchId: branchWest._id,
      kycStatus: 'VERIFIED'
    });
    branchWest.adminId = bankAdmin2._id;
    await branchWest.save();

    // 5. Create Tellers
    console.log('Creating Tellers...');
    const teller1 = await User.create({
      fullName: 'Robert Teller Main A',
      email: 'teller1@bank.com',
      phone: '3000000001',
      passwordHash: commonPassword,
      role: 'TELLER',
      branchId: branchMain._id,
      kycStatus: 'VERIFIED'
    });

    await User.create({
      fullName: 'David Teller Main B',
      email: 'teller2@bank.com',
      phone: '3000000002',
      passwordHash: commonPassword,
      role: 'TELLER',
      branchId: branchMain._id,
      kycStatus: 'VERIFIED'
    });

    await User.create({
      fullName: 'Emily Teller West A',
      email: 'teller3@bank.com',
      phone: '3000000003',
      passwordHash: commonPassword,
      role: 'TELLER',
      branchId: branchWest._id,
      kycStatus: 'VERIFIED'
    });

    await User.create({
      fullName: 'Michael Teller West B',
      email: 'teller4@bank.com',
      phone: '3000000004',
      passwordHash: commonPassword,
      role: 'TELLER',
      branchId: branchWest._id,
      kycStatus: 'VERIFIED'
    });

    // 6. Create Auditor
    console.log('Creating Auditor...');
    await User.create({
      fullName: 'Alice Auditor',
      email: 'auditor@bank.com',
      phone: '4000000001',
      passwordHash: commonPassword,
      role: 'AUDITOR',
      kycStatus: 'VERIFIED'
    });

    // 7. Create 10 Customers
    console.log('Creating Customers...');
    const customerNames = [
      'Amit Sharma', 'Priya Patel', 'Rahul Verma', 'Sneha Reddy', 'Vikram Singh',
      'Ananya Iyer', 'Sanjay Gupta', 'Deepa Nair', 'Rohan Das', 'Kirti Malhotra'
    ];

    const createdCustomers = [];
    for (let i = 0; i < 10; i++) {
      const branch = i < 5 ? branchMain : branchWest;
      const phoneSuffix = String(i + 1).padStart(2, '0');
      
      const customer = await User.create({
        fullName: customerNames[i],
        email: `customer${i + 1}@bank.com`,
        phone: `90000000${phoneSuffix}`,
        passwordHash: commonPassword,
        role: 'CUSTOMER',
        branchId: branch._id,
        kycStatus: 'VERIFIED',
        profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'
      });
      createdCustomers.push(customer);
    }

    console.log('Creating Accounts and Transactions in Bulk...');
    const transactions = [];
    const accounts = [];

    let txnIndex = 0;

    for (let i = 0; i < 10; i++) {
      const customer = createdCustomers[i];
      const branch = i < 5 ? branchMain : branchWest;
      const seqStr = String(i + 1).padStart(6, '0');

      const savingsNumber = `${branch.branchCode}01${seqStr}`;
      const currentNumber = `${branch.branchCode}02${seqStr}`;

      // Calculate final balance after generating 20 mock txns
      // Savings
      let savingsBal = 50000;
      const savingsTxns = [];
      savingsTxns.push({
        transactionId: generateTxnId(txnIndex++),
        toAccountId: null, // Set after accounts are created to obtain ObjectIds
        transactionType: 'DEPOSIT',
        amount: 50000,
        balanceAfter: 50000,
        description: 'Account Opening Deposit',
        status: 'SUCCESS',
        processedBy: teller1._id,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      });

      for (let t = 1; t <= 19; t++) {
        const isDeposit = t % 2 === 0;
        const amt = Math.floor(1000 + Math.random() * 5000);
        if (isDeposit) savingsBal += amt; else savingsBal -= amt;
        savingsTxns.push({
          transactionId: generateTxnId(txnIndex++),
          transactionType: isDeposit ? 'DEPOSIT' : 'WITHDRAWAL',
          amount: amt,
          balanceAfter: savingsBal,
          description: isDeposit ? `ATM Cash Deposit #${t}` : `ATM Cash Withdrawal #${t}`,
          status: 'SUCCESS',
          processedBy: teller1._id,
          createdAt: new Date(Date.now() - (30 - t) * 24 * 60 * 60 * 1000)
        });
      }

      // Current
      let currentBal = 100000;
      const currentTxns = [];
      currentTxns.push({
        transactionId: generateTxnId(txnIndex++),
        transactionType: 'DEPOSIT',
        amount: 100000,
        balanceAfter: 100000,
        description: 'Account Opening Deposit',
        status: 'SUCCESS',
        processedBy: teller1._id,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      });

      for (let t = 1; t <= 19; t++) {
        const isDeposit = t % 2 === 0;
        const amt = Math.floor(1000 + Math.random() * 5000);
        if (isDeposit) currentBal += amt; else currentBal -= amt;
        currentTxns.push({
          transactionId: generateTxnId(txnIndex++),
          transactionType: isDeposit ? 'DEPOSIT' : 'WITHDRAWAL',
          amount: amt,
          balanceAfter: currentBal,
          description: isDeposit ? `ATM Cash Deposit #${t}` : `ATM Cash Withdrawal #${t}`,
          status: 'SUCCESS',
          processedBy: teller1._id,
          createdAt: new Date(Date.now() - (30 - t) * 24 * 60 * 60 * 1000)
        });
      }

      // Save accounts with finalized balances
      const savingsAcc = new Account({
        accountNumber: savingsNumber,
        customerId: customer._id,
        branchId: branch._id,
        accountType: 'SAVINGS',
        balance: savingsBal,
        interestRate: 3.5,
        nominee: { name: 'Nominee Name', relation: 'Spouse', phone: '9999999999' }
      });

      const currentAcc = new Account({
        accountNumber: currentNumber,
        customerId: customer._id,
        branchId: branch._id,
        accountType: 'CURRENT',
        balance: currentBal,
        interestRate: 0,
        nominee: { name: 'Nominee Name', relation: 'Spouse', phone: '9999999999' }
      });

      await savingsAcc.save();
      await currentAcc.save();

      // Map generated transactions to accounts
      savingsTxns.forEach(tx => {
        if (tx.transactionType === 'DEPOSIT') {
          tx.toAccountId = savingsAcc._id;
        } else {
          tx.fromAccountId = savingsAcc._id;
        }
        transactions.push(tx);
      });

      currentTxns.forEach(tx => {
        if (tx.transactionType === 'DEPOSIT') {
          tx.toAccountId = currentAcc._id;
        } else {
          tx.fromAccountId = currentAcc._id;
        }
        transactions.push(tx);
      });
    }

    // Bulk insert transactions
    console.log(`Inserting ${transactions.length} transactions...`);
    await Transaction.insertMany(transactions);

    // 10. Create 3 active loans
    console.log('Creating Loans...');
    const firstCustSavings = await Account.findOne({ customerId: createdCustomers[0]._id, accountType: 'SAVINGS' });
    const secondCustSavings = await Account.findOne({ customerId: createdCustomers[1]._id, accountType: 'SAVINGS' });
    const thirdCustSavings = await Account.findOne({ customerId: createdCustomers[2]._id, accountType: 'SAVINGS' });

    await Loan.create([
      {
        loanId: generateLoanId(1),
        customerId: createdCustomers[0]._id,
        accountId: firstCustSavings._id,
        loanType: 'PERSONAL',
        principalAmount: 200000,
        interestRate: 11.5,
        tenureMonths: 24,
        emiAmount: 9368,
        status: 'DISBURSED',
        remarks: 'Personal Loan Approved',
        appliedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        approvedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
        disbursedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
        approvedBy: bankAdmin1._id
      },
      {
        loanId: generateLoanId(2),
        customerId: createdCustomers[1]._id,
        accountId: secondCustSavings._id,
        loanType: 'VEHICLE',
        principalAmount: 500000,
        interestRate: 8.5,
        tenureMonths: 60,
        emiAmount: 10258,
        status: 'DISBURSED',
        remarks: 'Car Loan Approved',
        appliedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        approvedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        disbursedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        approvedBy: bankAdmin1._id
      },
      {
        loanId: generateLoanId(3),
        customerId: createdCustomers[2]._id,
        accountId: thirdCustSavings._id,
        loanType: 'EDUCATION',
        principalAmount: 300000,
        interestRate: 9.0,
        tenureMonths: 36,
        emiAmount: 9542,
        status: 'APPLIED',
        remarks: 'College tuition loan application',
        appliedAt: new Date()
      }
    ]);

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

runSeed();
