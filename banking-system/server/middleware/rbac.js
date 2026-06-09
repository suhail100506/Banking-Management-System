export const allowRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized: User not authenticated' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Forbidden: You do not have permission to access this resource',
        userRole: req.user.role
      });
    }

    next();
  };
};

// Middleware to check if customer is accessing their own resource
export const checkOwnership = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  // Admin, Teller, and Auditor can access anything
  if (['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'AUDITOR'].includes(req.user.role)) {
    return next();
  }

  // For CUSTOMER, we flag they must only query their own ID
  // Handled in individual controllers using req.user.userId
  next();
};
