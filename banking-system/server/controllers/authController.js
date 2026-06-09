import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import User from '../models/User.js';
import OTP from '../models/OTP.js';
import Branch from '../models/Branch.js';
import { config } from '../config/env.js';
import { sendOTPMail } from '../utils/mailer.js';
import { tokenBlacklist } from '../middleware/auth.js';
import { logAudit } from '../middleware/auditLogger.js';

// Helper to generate access & refresh tokens
const generateTokens = (user) => {
  const payload = {
    userId: user._id,
    role: user.role,
    branchId: user.branchId
  };

  const accessToken = jwt.sign(payload, config.accessTokenSecret, { expiresIn: '15m' });
  const refreshToken = jwt.sign(payload, config.refreshTokenSecret, { expiresIn: '7d' });

  return { accessToken, refreshToken };
};

// Helper to set refresh token in cookie
const setRefreshTokenCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
};

export const register = async (req, res, next) => {
  try {
    const { fullName, email, phone, password, confirmPassword, branchId } = req.body;

    if (!fullName || !email || !phone || !password || !confirmPassword) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    // Verify branch exists if selected
    if (branchId) {
      const branch = await Branch.findById(branchId);
      if (!branch) {
        return res.status(400).json({ message: 'Selected branch does not exist' });
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user. Uniqueness is handled by unique indexes (error caught in errorHandler)
    const user = await User.create({
      fullName,
      email,
      phone,
      passwordHash,
      role: 'CUSTOMER', // Default role is CUSTOMER
      branchId: branchId || null
    });

    // Generate and send OTP for verification
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    // Mark previous OTPs as used (data rule: never update OTP, but mark old ones isUsed: true)
    await OTP.updateMany({ userId: user._id, purpose: 'EMAIL_VERIFY' }, { isUsed: true });

    await OTP.create({
      userId: user._id,
      otp: otpCode,
      purpose: 'EMAIL_VERIFY',
      expiresAt
    });

    await sendOTPMail(user.email, otpCode, 'EMAIL_VERIFY');

    await logAudit({
      userId: user._id,
      action: 'USER_REGISTERED',
      module: 'AUTH',
      targetId: user._id,
      targetModel: 'User',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { email: user.email }
    });

    res.status(201).json({
      message: 'Registration successful. OTP sent to email.',
      userId: user._id
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email, isDeleted: false });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account is deactivated. Contact admin.' });
    }

    // Check if 2FA is enabled
    if (user.twoFactorEnabled) {
      // Generate OTP for 2FA login verification
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await OTP.updateMany({ userId: user._id, purpose: 'LOGIN_2FA' }, { isUsed: true });
      await OTP.create({
        userId: user._id,
        otp: otpCode,
        purpose: 'LOGIN_2FA',
        expiresAt
      });

      // Try sending OTP (could be Email/SMS, we'll email for robustness)
      await sendOTPMail(user.email, otpCode, 'LOGIN_2FA');

      return res.status(200).json({
        twoFactorRequired: true,
        userId: user._id,
        message: '2FA verification required. OTP sent.'
      });
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user);
    setRefreshTokenCookie(res, refreshToken);

    await logAudit({
      userId: user._id,
      action: 'USER_LOGIN',
      module: 'AUTH',
      targetId: user._id,
      targetModel: 'User',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({
      message: 'Login successful',
      token: accessToken,
      user: {
        userId: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        branchId: user.branchId,
        kycStatus: user.kycStatus,
        twoFactorEnabled: user.twoFactorEnabled
      }
    });
  } catch (error) {
    next(error);
  }
};

export const verifyOTP = async (req, res, next) => {
  try {
    const { userId, otp, purpose } = req.body;

    if (!otp || !purpose) {
      return res.status(400).json({ message: 'OTP and purpose are required' });
    }

    const query = { purpose, otp, isUsed: false, expiresAt: { $gt: new Date() } };
    if (userId) query.userId = userId;

    const otpDoc = await OTP.findOne(query).sort({ createdAt: -1 });

    if (!otpDoc) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Mark OTP as used (Create a new record or update the status)
    otpDoc.isUsed = true;
    await otpDoc.save();

    const user = await User.findById(otpDoc.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Perform verification action
    if (purpose === 'EMAIL_VERIFY') {
      user.kycStatus = 'PENDING'; // Register verified email status
      await user.save();
    }

    // Generate tokens for successful verify
    const { accessToken, refreshToken } = generateTokens(user);
    setRefreshTokenCookie(res, refreshToken);

    await logAudit({
      userId: user._id,
      action: `OTP_VERIFIED_${purpose}`,
      module: 'AUTH',
      targetId: user._id,
      targetModel: 'User',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({
      message: 'OTP verified successfully',
      token: accessToken,
      user: {
        userId: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        branchId: user.branchId,
        kycStatus: user.kycStatus,
        twoFactorEnabled: user.twoFactorEnabled
      }
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    if (req.token) {
      tokenBlacklist.add(req.token);
    }
    res.clearCookie('refreshToken');
    
    if (req.user) {
      await logAudit({
        userId: req.user.userId,
        action: 'USER_LOGOUT',
        module: 'AUTH',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });
    }

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email, isDeleted: false });
    if (!user) {
      // Return 200 for security reasons to hide active emails
      return res.status(200).json({ message: 'If the email exists, an OTP has been sent.' });
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await OTP.updateMany({ userId: user._id, purpose: 'PASSWORD_RESET' }, { isUsed: true });
    await OTP.create({
      userId: user._id,
      otp: otpCode,
      purpose: 'PASSWORD_RESET',
      expiresAt
    });

    await sendOTPMail(user.email, otpCode, 'PASSWORD_RESET');

    res.status(200).json({
      message: 'Password reset OTP sent to email.',
      userId: user._id
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { userId, newPassword, confirmPassword } = req.body;

    if (!userId || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    user.passwordHash = passwordHash;
    user.updatedAt = new Date();
    await user.save();

    await logAudit({
      userId: user._id,
      action: 'PASSWORD_RESET',
      module: 'AUTH',
      targetId: user._id,
      targetModel: 'User',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({ message: 'Password has been reset successfully. Please login.' });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken || req.body.refreshToken;

    if (!token) {
      return res.status(401).json({ message: 'Refresh token required' });
    }

    try {
      const decoded = jwt.verify(token, config.refreshTokenSecret);
      const user = await User.findById(decoded.userId);

      if (!user || !user.isActive || user.isDeleted) {
        return res.status(401).json({ message: 'Invalid refresh token: Account inactive or deleted' });
      }

      const { accessToken, refreshToken: newRefreshToken } = generateTokens(user);
      setRefreshTokenCookie(res, newRefreshToken);

      res.status(200).json({
        token: accessToken,
        user: {
          userId: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          branchId: user.branchId,
          kycStatus: user.kycStatus
        }
      });
    } catch (err) {
      return res.status(401).json({ message: 'Invalid or expired refresh token' });
    }
  } catch (error) {
    next(error);
  }
};

export const setup2FA = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `${config.twoFactorAppName}:${user.email}`
    });

    user.twoFactorSecret = secret.base32;
    await user.save();

    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);

    res.status(200).json({
      secret: secret.base32,
      qrCode: qrCodeUrl
    });
  } catch (error) {
    next(error);
  }
};

export const verify2FA = async (req, res, next) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user.userId);
    if (!user || !user.twoFactorSecret) {
      return res.status(400).json({ message: '2FA has not been initiated for this user' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: code,
      window: 1 // Allow 1-step clock skew tolerance
    });

    if (!verified) {
      return res.status(400).json({ message: 'Invalid 2FA token' });
    }

    user.twoFactorEnabled = true;
    await user.save();

    await logAudit({
      userId: user._id,
      action: '2FA_ENABLED',
      module: 'AUTH',
      targetId: user._id,
      targetModel: 'User',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({ message: '2FA setup verified and enabled successfully' });
  } catch (error) {
    next(error);
  }
};
