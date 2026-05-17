const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes — verify JWT and attach req.user.
exports.protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, error: 'Not authorized to access this route' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret123');
    const user = await User.findById(decoded.id);

    if (!user) {
      // Token references a user that no longer exists (deleted account).
      return res.status(401).json({ success: false, error: 'User no longer exists' });
    }

    req.user = user;
    next();
  } catch (err) {
    // jwt expired / malformed / signature mismatch all land here.
    return res.status(401).json({ success: false, error: 'Not authorized to access this route' });
  }
};

// Restrict route to specific roles. Must run AFTER protect.
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `User role ${req.user ? req.user.role : 'unknown'} is not authorized to access this route`,
      });
    }
    next();
  };
};
