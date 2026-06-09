import express from 'express';
import {
  deposit,
  withdrawal,
  transfer,
  getTransactions,
  getMyTransactions,
  getTransactionById,
  getReceipt,
  reverseTransaction
} from '../controllers/transactionController.js';
import { verifyToken } from '../middleware/auth.js';
import { allowRoles } from '../middleware/rbac.js';

const router = express.Router();

router.use(verifyToken); // All transaction routes are protected

// POST /deposit
router.post('/deposit', allowRoles('SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'CUSTOMER'), deposit);

// POST /withdrawal
router.post('/withdrawal', allowRoles('SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'CUSTOMER'), withdrawal);

// POST /transfer
router.post('/transfer', allowRoles('SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'CUSTOMER'), transfer);

// POST /:id/reversal
router.post('/:id/reversal', allowRoles('BANK_ADMIN', 'TELLER'), reverseTransaction);

// GET / -> all transactions for staff
router.get('/', allowRoles('SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'AUDITOR'), getTransactions);

// GET /my -> customer transactions
router.get('/my', allowRoles('CUSTOMER'), getMyTransactions);

// GET /:id/receipt -> PDF download
router.get('/:id/receipt', getReceipt);

// GET /:id -> transaction detail
router.get('/:id', getTransactionById);

export default router;
