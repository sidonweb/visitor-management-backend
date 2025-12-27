import jwt from 'jsonwebtoken';
import prisma from '../config/database.js';

// Existing host auth
export const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if it's a host or superadmin based on decoded type
    if (decoded.type === 'superadmin') {
      const superAdmin = await prisma.superAdmin.findUnique({
        where: { id: decoded.id },
        select: { id: true, email: true, name: true, isActive: true }
      });

      if (!superAdmin || !superAdmin.isActive) {
        return res.status(401).json({ error: 'Invalid or inactive super admin' });
      }

      req.superAdmin = superAdmin;
      req.userType = 'superadmin';
    } else {
      const host = await prisma.host.findUnique({
        where: { id: decoded.hostId },
        select: { id: true, email: true, name: true, department: true, isActive: true, role: true }
      });

      if (!host || !host.isActive) {
        return res.status(401).json({ error: 'Invalid or inactive account' });
      }

      req.host = host;
      req.userType = 'host';
    }

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// NEW: Super admin only middleware
export const superAdminOnly = (req, res, next) => {
  if (req.userType !== 'superadmin') {
    return res.status(403).json({ error: 'Super admin access required' });
  }
  next();
};

export default authMiddleware;
