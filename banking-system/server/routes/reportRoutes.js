import express from 'express';
import {
  getAuditLogs,
  getTransactionReports,
  getBalanceSheet,
  getLoanReports,
  exportCSV
} from '../controllers/reportController.js';
import { verifyToken } from '../middleware/auth.js';
import { allowRoles } from '../middleware/rbac.js';

const router = express.Router();

router.use(verifyToken); // Require authentication for all reports

// GET /audit
router.get('/audit', allowRoles('SUPER_ADMIN', 'BANK_ADMIN', 'AUDITOR'), getAuditLogs);

// GET /transactions
router.get('/transactions', allowRoles('BANK_ADMIN', 'AUDITOR'), getTransactionReports);

// GET /balance-sheet
router.get('/balance-sheet', allowRoles('BANK_ADMIN', 'AUDITOR'), getBalanceSheet);

// GET /loans
router.get('/loans', allowRoles('BANK_ADMIN', 'AUDITOR'), getLoanReports);

// GET /export/csv
router.get('/export/csv', allowRoles('BANK_ADMIN', 'AUDITOR'), exportCSV);

export default router;
