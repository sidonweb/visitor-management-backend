import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/database.js';

class AuthController {
  async register(req, res, next) {
    try {
        console.log("Controller reached, host:", req.host);

      const { name, email, phone, department, password } = req.body;

      const existingHost = await prisma.host.findUnique({
        where: { email }
      });

      if (existingHost) {
        return res.status(409).json({ error: 'Email already registered' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const host = await prisma.host.create({
        data: {
          name,
          email,
          phone,
          department,
          password: hashedPassword
        },
        select: {
          id: true,
          name: true,
          email: true,
          department: true,
          createdAt: true
        }
      });

      res.status(201).json({
        message: 'Host registered successfully',
        host
      });
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      const host = await prisma.host.findUnique({
        where: { email }
      });

      if (!host) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (!host.isActive) {
        return res.status(403).json({ error: 'Account is inactive' });
      }

      const isValidPassword = await bcrypt.compare(password, host.password);

      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { hostId: host.id, email: host.email },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      res.json({
        message: 'Login successful',
        token,
        host: {
          id: host.id,
          name: host.name,
          email: host.email,
          department: host.department
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new AuthController();