import bcrypt from 'bcryptjs';
import prisma from '../config/database.js';

class SuperAdminHostController {
  // Create host
  async createHost(req, res, next) {
    try {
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
          phone: true,
          department: true,
          isActive: true,
          createdAt: true
        }
      });

      res.status(201).json({
        message: 'Host created successfully',
        host
      });
    } catch (error) {
      next(error);
    }
  }

  // Get all hosts
  async getAllHosts(req, res, next) {
    try {
      const hosts = await prisma.host.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          department: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: {
              appointments: true,
              formLinks: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      res.json({ hosts });
    } catch (error) {
      next(error);
    }
  }

  // Update host
  async updateHost(req, res, next) {
    try {
      const { id } = req.params;
      const { name, phone, department, isActive, password } = req.body;

      const updateData = { name, phone, department, isActive };
      
      if (password) {
        updateData.password = await bcrypt.hash(password, 10);
      }

      const host = await prisma.host.update({
        where: { id },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          department: true,
          isActive: true
        }
      });

      res.json({
        message: 'Host updated successfully',
        host
      });
    } catch (error) {
      next(error);
    }
  }

  // Delete host
  async deleteHost(req, res, next) {
    try {
      const { id } = req.params;

      await prisma.host.delete({
        where: { id }
      });

      res.json({ message: 'Host deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Manage permissions (Host A can manage Host B)
  async setHostPermissions(req, res, next) {
    try {
      const { hostId } = req.params;
      const { canManageHostIds } = req.body; // Array of host IDs

      await prisma.host.update({
        where: { id: hostId },
        data: {
          canManage: {
            set: canManageHostIds.map(id => ({ id }))
          }
        }
      });

      res.json({ message: 'Permissions updated successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Get host permissions
  async getHostPermissions(req, res, next) {
    try {
      const { hostId } = req.params;

      const host = await prisma.host.findUnique({
        where: { id: hostId },
        include: {
          canManage: {
            select: {
              id: true,
              name: true,
              email: true,
              department: true
            }
          },
          managedBy: {
            select: {
              id: true,
              name: true,
              email: true,
              department: true
            }
          }
        }
      });

      res.json({
        hostId: host.id,
        hostName: host.name,
        canManage: host.canManage,
        managedBy: host.managedBy
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new SuperAdminHostController();
