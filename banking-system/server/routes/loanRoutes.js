import express from 'express';
import {
  applyLoan,
  getLoans,
  getMyLoans,
  getLoanById,
  approveLoan,
  rejectLoan,
  repayLoan,
  getRepayments
} from '../controllers/loanController.js';
import { verifyToken } from '../middleware/auth.js';
import { allowRoles } from '../middleware/rbac.js';

const router = express.Router();

router.use(verifyToken); // All routes are protected

// POST /apply -> Apply for loan
router.post('/apply', allowRoles('CUSTOMER'), applyLoan);

// GET / -> List all loans (staff)
router.get('/', allowRoles('SUPER_ADMIN', 'BANK_ADMIN', 'AUDITOR'), getLoans);

// GET /my -> List own loans (customer)
router.get('/my', allowRoles('CUSTOMER'), getMyLoans);

// PATCH /:id/approve -> Approve and disburse funds
router.patch('/:id/approve', allowRoles('BANK_ADMIN'), approveLoan);

// PATCH /:id/reject -> Reject loan application
router.patch('/:id/reject', allowRoles('BANK_ADMIN'), rejectLoan);

// POST /:id/repay -> Repay loan EMI
router.post('/:id/repay', allowRoles('CUSTOMER'), repayLoan);

// GET /:id/repayments -> Get repayments history
router.get('/:id/repayments', getRepayments); // Filtered inside controller

// GET /:id -> Detail
router.get('/:id', getLoanById); // Filtered inside controller

export default router;
