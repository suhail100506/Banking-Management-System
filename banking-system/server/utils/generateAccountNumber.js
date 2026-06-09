import Account from '../models/Account.js';

export const generateAccountNumber = async (branchCode, accountType) => {
  let typeCode = '01'; // Default SAVINGS
  if (accountType === 'CURRENT') typeCode = '02';
  else if (accountType === 'FIXED_DEPOSIT') typeCode = '03';
  else if (accountType === 'RECURRING_DEPOSIT') typeCode = '04';

  const prefix = `${branchCode}${typeCode}`; // Length = 6 digits (4 branch code + 2 type)

  let attempts = 0;
  const maxAttempts = 5;

  while (attempts < maxAttempts) {
    attempts++;

    // Find the latest account that starts with this prefix
    const latestAccount = await Account.findOne({
      accountNumber: new RegExp(`^${prefix}`)
    })
    .sort({ accountNumber: -1 })
    .exec();

    let sequence = 1;
    if (latestAccount) {
      const lastSix = latestAccount.accountNumber.substring(6);
      sequence = parseInt(lastSix, 10) + 1;
    }

    // Zero-padded sequential counter (6 digits)
    const suffix = String(sequence).padStart(6, '0');
    const accountNumber = `${prefix}${suffix}`;

    // Verify uniqueness in DB
    const exists = await Account.findOne({ accountNumber });
    if (!exists) {
      return accountNumber;
    }
  }

  throw new Error('Collision error: Failed to generate a unique account number after 5 attempts.');
};
