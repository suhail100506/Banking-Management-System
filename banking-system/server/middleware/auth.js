import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export const tokenBlacklist = new Set(); // Simple in-memory blacklist for invalidated tokens

export const verifyToken = (req, res, next) => {
  let token = null;

  // Read from authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } 
  // Or read from cookie
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({ message: 'Authentication required: No token provided' });
  }

  if (tokenBlacklist.has(token)) {
    return res.status(401).json({ message: 'Authentication failed: Token is invalidated' });
  }

  try {
    const decoded = jwt.verify(token, config.accessTokenSecret);
    req.user = decoded; // Contains { userId, role, branchId }
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Access token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ message: 'Authentication failed: Invalid token' });
  }
};
