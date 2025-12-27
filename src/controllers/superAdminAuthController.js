import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/database.js';

class SuperAdminAuthController {
  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      const superAdmin = await prisma.superAdmin.findUnique({
        where: { email }
      });

      if (!superAdmin) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (!superAdmin.isActive) {
        return res.status(403).json({ error: 'Account is inactive' });
      }

      const isValidPassword = await bcrypt.compare(password, superAdmin.password);

      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: superAdmin.id, email: superAdmin.email, type: 'superadmin' },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      res.json({
        message: 'Login successful',
        token,
        superAdmin: {
          id: superAdmin.id,
          name: superAdmin.name,
          email: superAdmin.email
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new SuperAdminAuthController();
