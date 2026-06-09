import express from 'express';
import {
  createAccount,
  getAccounts,
  getMyAccounts,
  getAccountById,
  updateAccount,
  closeAccount,
  downloadStatement
} from '../controllers/accountController.js';
import { verifyToken } from '../middleware/auth.js';
import { allowRoles } from '../middleware/rbac.js';

const router = express.Router();

router.use(verifyToken); // Protect all account routes

// POST / -> Open Account
router.post('/', allowRoles('BANK_ADMIN', 'TELLER'), createAccount);

// GET / -> List Accounts (for staff)
router.get('/', allowRoles('BANK_ADMIN', 'TELLER', 'AUDITOR'), getAccounts);

// GET /my -> Get own accounts (for customer)
router.get('/my', allowRoles('CUSTOMER'), getMyAccounts);

// GET /:id -> Detail
router.get('/:id', getAccountById); // Ownership checked in controller

// PATCH /:id -> Update nominee
router.patch('/:id', allowRoles('BANK_ADMIN', 'TELLER', 'CUSTOMER'), updateAccount);

// DELETE /:id -> Close account (soft delete)
router.delete('/:id', allowRoles('BANK_ADMIN'), closeAccount);

// GET /:id/statement -> Download statement
router.get('/:id/statement', downloadStatement); // Ownership checked in controller

export default router;
