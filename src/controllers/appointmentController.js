import prisma from '../config/database.js';
import emailService from '../services/email.service.js';

class AppointmentController {

  async getHostAppointments(req, res, next) {
    try {
      const hostId = req.host.id;
      const { status, startDate, endDate, page = 1, limit = 20 } = req.query;

      // Get hosts this host can manage
      const host = await prisma.host.findUnique({
        where: { id: hostId },
        include: {
          canManage: {
            select: { id: true }
          }
        }
      });

      const manageableHostIds = host.canManage.map(h => h.id);
      const allHostIds = [hostId, ...manageableHostIds];

      const where = {
        hostId: { in: allHostIds }
      };

      if (status) {
        where.status = status;
      }

      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = new Date(startDate);
        if (endDate) where.createdAt.lte = new Date(endDate);
      }

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const [appointments, total] = await Promise.all([
        prisma.appointment.findMany({
          where,
          skip,
          take: parseInt(limit),
          orderBy: { createdAt: 'desc' },
          include: {
            host: {
              select: {
                id: true,
                name: true,
                department: true
              }
            },
            formLink: {
              select: { linkToken: true }
            }
          }
        }),
        prisma.appointment.count({ where })
      ]);

      res.json({
        appointments,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit))
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Similar updates for getAppointmentById, approveAppointment, rejectAppointment
  // to check if req.host.id can manage the appointment's hostId


  async getAppointmentById(req, res, next) {
    try {
      const { id } = req.params;
      const hostId = req.host.id;

      // Get hosts this host can manage
      const host = await prisma.host.findUnique({
        where: { id: hostId },
        include: {
          canManage: {
            select: { id: true }
          }
        }
      });

      const manageableHostIds = host.canManage.map(h => h.id);
      const allHostIds = [hostId, ...manageableHostIds];

      // Find appointment where hostId is in allHostIds (own + manageable)
      const appointment = await prisma.appointment.findFirst({
        where: {
          id,
          hostId: { in: allHostIds }
        },
        include: {
          host: {
            select: {
              id: true,
              name: true,
              email: true,
              department: true
            }
          },
          formLink: true
        }
      });

      if (!appointment) {
        return res.status(404).json({
          error: 'Appointment not found or you do not have permission to view it'
        });
      }

      res.json({ appointment });
    } catch (error) {
      next(error);
    }
  }

  async approveAppointment(req, res, next) {
    try {
      const { id } = req.params;
      const { appointmentTime } = req.body;
      const hostId = req.host.id;

      // Get hosts this host can manage
      const host = await prisma.host.findUnique({
        where: { id: hostId },
        include: {
          canManage: {
            select: { id: true }
          }
        }
      });

      const manageableHostIds = host.canManage.map(h => h.id);
      const allHostIds = [hostId, ...manageableHostIds];

      // Find appointment with permission check
      const appointment = await prisma.appointment.findFirst({
        where: {
          id,
          hostId: { in: allHostIds },
          status: 'PENDING'
        }
      });

      if (!appointment) {
        return res.status(404).json({
          error: 'Appointment not found, already processed, or you do not have permission'
        });
      }

      const updatedAppointment = await prisma.appointment.update({
        where: { id },
        data: {
          status: 'APPROVED',
          appointmentTime: appointmentTime ? new Date(appointmentTime) : new Date()
        },
        include: {
          host: {
            select: { name: true }
          }
        }
      });

      await emailService.sendApprovalEmail(
        updatedAppointment.visitorEmail,
        updatedAppointment.visitorName,
        updatedAppointment.appointmentTime,
        updatedAppointment.host.name
      );

      res.json({
        message: 'Appointment approved successfully',
        appointment: updatedAppointment
      });
    } catch (error) {
      next(error);
    }
  }

  async rejectAppointment(req, res, next) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const hostId = req.host.id;

      if (!reason || reason.trim().length === 0) {
        return res.status(400).json({
          error: 'Rejection reason is required'
        });
      }

      // Get hosts this host can manage
      const host = await prisma.host.findUnique({
        where: { id: hostId },
        include: {
          canManage: {
            select: { id: true }
          }
        }
      });

      const manageableHostIds = host.canManage.map(h => h.id);
      const allHostIds = [hostId, ...manageableHostIds];

      // Find appointment with permission check
      const appointment = await prisma.appointment.findFirst({
        where: {
          id,
          hostId: { in: allHostIds },
          status: 'PENDING'
        }
      });

      if (!appointment) {
        return res.status(404).json({
          error: 'Appointment not found, already processed, or you do not have permission'
        });
      }

      const updatedAppointment = await prisma.appointment.update({
        where: { id },
        data: {
          status: 'REJECTED',
          rejectionReason: reason
        },
        include: {
          host: {
            select: { name: true }
          }
        }
      });

      await emailService.sendRejectionEmail(
        updatedAppointment.visitorEmail,
        updatedAppointment.visitorName,
        reason,
        updatedAppointment.host.name
      );

      res.json({
        message: 'Appointment rejected',
        appointment: updatedAppointment
      });
    } catch (error) {
      next(error);
    }
  }


  async createWalkInAppointment(req, res, next) {
    try {
      const hostId = req.host.id;
      const {
        visitorName,
        visitorEmail,
        visitorPhone,
        visitorCompany,
        purposeOfVisit
      } = req.body;

      const appointment = await prisma.appointment.create({
        data: {
          visitorName,
          visitorEmail,
          visitorPhone,
          visitorCompany,
          purposeOfVisit,
          hostId,
          source: 'WALKIN',
          status: 'APPROVED',
          appointmentTime: new Date()
        }
      });

      res.status(201).json({
        message: 'Walk-in appointment created',
        appointment
      });
    } catch (error) {
      next(error);
    }
  }

  async getStatistics(req, res, next) {
    try {
      const hostId = req.host.id;

      const [total, pending, approved, rejected, checkedIn, today] = await Promise.all([
        prisma.appointment.count({ where: { hostId } }),
        prisma.appointment.count({ where: { hostId, status: 'PENDING' } }),
        prisma.appointment.count({ where: { hostId, status: 'APPROVED' } }),
        prisma.appointment.count({ where: { hostId, status: 'REJECTED' } }),
        prisma.appointment.count({
          where: { hostId, checkInTime: { not: null } }
        }),
        prisma.appointment.count({
          where: {
            hostId,
            createdAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0))
            }
          }
        })
      ]);

      res.json({
        statistics: {
          total,
          pending,
          approved,
          rejected,
          checkedIn,
          today
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new AppointmentController();
