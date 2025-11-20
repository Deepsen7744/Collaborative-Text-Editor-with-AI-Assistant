const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    // Check for token in cookies first, then in Authorization header
    let token = req.cookies.token || 
                (req.headers.authorization && req.headers.authorization.startsWith('Bearer') 
                  ? req.headers.authorization.split(' ')[1] 
                  : null);

    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required. Please login.' 
      });
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not found.' 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: error.message || 'Invalid authentication token.' 
    });
  }
};

const authorize = (...roles) => {
  return async (req, res, next) => {
    try {
      const documentId = req.params.id;
      const Document = require('../models/Document');
      const document = await Document.findById(documentId);

      if (!document) {
        return res.status(404).json({ 
          success: false, 
          message: 'Document not found' 
        });
      }

      // Check if user is owner
      if (document.owner.toString() === req.user._id.toString()) {
        return next();
      }

      // Check permissions
      const permission = document.permissions.find(
        p => p.user.toString() === req.user._id.toString()
      );

      if (!permission) {
        return res.status(403).json({ 
          success: false, 
          message: 'You do not have access to this document' 
        });
      }

      if (roles.length > 0 && !roles.includes(permission.role)) {
        return res.status(403).json({ 
          success: false, 
          message: 'You do not have permission to perform this action' 
        });
      }

      req.document = document;
      next();
    } catch (error) {
      return res.status(500).json({ 
        success: false, 
        message: error.message 
      });
    }
  };
};

module.exports = {
  authenticate,
  authorize,
};

