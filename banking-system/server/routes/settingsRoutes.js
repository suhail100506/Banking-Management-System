import express from 'express';
import {
  getSystemConfig,
  updateSystemConfig,
  getFees,
  updateFee,
  getBranches,
  updateBranch
} from '../controllers/settingsController.js';
import { verifyToken } from '../middleware/auth.js';
import { allowRoles } from '../middleware/rbac.js';

const router = express.Router();

// Allow public to fetch branches for registration page dropdowns
router.get('/branches', getBranches);

// Protect other settings routes
router.use(verifyToken);

// System Config (SUPER_ADMIN only)
router.get('/config', allowRoles('SUPER_ADMIN'), getSystemConfig);
router.patch('/config', allowRoles('SUPER_ADMIN'), updateSystemConfig);

// Fee config
router.get('/fees', allowRoles('SUPER_ADMIN', 'BANK_ADMIN'), getFees);
router.patch('/fees/:feeType', allowRoles('SUPER_ADMIN'), updateFee);

// Branch config
router.patch('/branches/:id', allowRoles('BANK_ADMIN'), updateBranch);

export default router;
