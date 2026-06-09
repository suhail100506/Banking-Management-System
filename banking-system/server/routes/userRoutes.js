import express from 'express';
import {
  getUsers,
  createUser,
  getUserById,
  updateUser,
  deleteUser,
  updateKYC,
  getUserAccountsAndLoans
} from '../controllers/userController.js';
import { verifyToken } from '../middleware/auth.js';
import { allowRoles } from '../middleware/rbac.js';

const router = express.Router();

router.use(verifyToken); // All routes protected

// GET / -> SUPER_ADMIN only
router.get('/', allowRoles('SUPER_ADMIN'), getUsers);

// POST / -> Create user (SUPER_ADMIN only)
router.post('/', allowRoles('SUPER_ADMIN'), createUser);

// GET /:id/accounts -> Accounts and Loans for a customer (BANK_ADMIN, TELLER)
router.get('/:id/accounts', allowRoles('BANK_ADMIN', 'TELLER'), getUserAccountsAndLoans);

// PATCH /:id/kyc -> Verify kycStatus (BANK_ADMIN only)
router.patch('/:id/kyc', allowRoles('BANK_ADMIN'), updateKYC);

// GET /:id -> Detail (Self, SUPER_ADMIN, BANK_ADMIN, TELLER)
router.get('/:id', getUserById); 

// PATCH /:id -> Edit (Self, SUPER_ADMIN, BANK_ADMIN)
router.patch('/:id', updateUser); 

// DELETE /:id -> Soft delete (SUPER_ADMIN only)
router.delete('/:id', allowRoles('SUPER_ADMIN'), deleteUser);

export default router;
