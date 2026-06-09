import express from 'express';
import {
  register,
  login,
  verifyOTP,
  logout,
  forgotPassword,
  resetPassword,
  refreshToken,
  setup2FA,
  verify2FA
} from '../controllers/authController.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', verifyToken, logout);
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp', verifyOTP);
router.post('/reset-password', resetPassword);
router.post('/refresh-token', refreshToken);

router.post('/setup-2fa', verifyToken, setup2FA);
router.post('/verify-2fa', verifyToken, verify2FA);

export default router;
