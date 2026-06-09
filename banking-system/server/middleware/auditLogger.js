import AuditLog from '../models/AuditLog.js';

export const logAudit = async ({
  userId,
  action,
  module,
  targetId,
  targetModel,
  ipAddress,
  userAgent,
  metadata
}) => {
  try {
    // Audit logs are append-only. Never update or delete.
    await AuditLog.create({
      userId,
      action,
      module,
      targetId,
      targetModel,
      ipAddress,
      userAgent,
      metadata
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
};

// Middleware wrapper that can be attached to routes to log standard requests
export const auditRoute = (action, module, targetModel = null) => {
  return (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function (body) {
      res.send = originalSend;
      originalSend.apply(res, arguments);
      
      // Only log on successful responses (2xx)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        let targetId = null;
        let parsedBody = null;
        
        try {
          parsedBody = JSON.parse(body);
          if (parsedBody && parsedBody._id) {
            targetId = parsedBody._id;
          } else if (parsedBody && parsedBody.data && parsedBody.data._id) {
            targetId = parsedBody.data._id;
          }
        } catch (e) {
          // ignore parsing error
        }

        logAudit({
          userId: req.user ? req.user.userId : null,
          action,
          module,
          targetId: targetId || req.params.id || null,
          targetModel,
          ipAddress: req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress,
          userAgent: req.headers['user-agent'],
          metadata: {
            method: req.method,
            url: req.originalUrl,
            params: req.params,
            query: req.query,
            body: req.method !== 'GET' ? req.body : undefined
          }
        });
      }
    };
    next();
  };
};
