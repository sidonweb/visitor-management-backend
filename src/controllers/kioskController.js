import prisma from '../config/database.js';
import emailService from '../services/email.service.js';
import smsService from '../services/sms.service.js';
import otpService from '../services/otp.service.js';
import qrService from '../services/qr.service.js';

class KioskController {
  async requestOTP(req, res, next) {
    try {
      const { identifier, type } = req.body; // type: 'email' or 'phone'

      if (!identifier || !type) {
        return res.status(400).json({ 
          error: 'Identifier and type are required' 
        });
      }

      const where = type === 'email' 
        ? { visitorEmail: identifier }
        : { visitorPhone: identifier };

      where.status = 'APPROVED';
      where.qrCode = null; // Only for appointments without QR yet

      const appointment = await prisma.appointment.findFirst({
        where,
        orderBy: { appointmentTime: 'desc' }
      });

      if (!appointment) {
        return res.status(404).json({ 
          error: 'No approved appointment found for this identifier' 
        });
      }

      // Check if appointment time is valid (not in far future)
      const appointmentDate = new Date(appointment.appointmentTime);
      const now = new Date();
      const hoursDiff = (appointmentDate - now) / (1000 * 60 * 60);

      if (hoursDiff > 24) {
        return res.status(400).json({ 
          error: 'Appointment is more than 24 hours away' 
        });
      }

      const otp = otpService.generateOTP();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + parseInt(process.env.OTP_EXPIRY_MINUTES || 10));

      await prisma.oTPVerification.create({
        data: {
          appointmentId: appointment.id,
          identifier,
          identifierType: type,
          otp,
          expiresAt
        }
      });

      if (type === 'email') {
        await emailService.sendOTP(identifier, otp);
      } else {
        await smsService.sendOTP(identifier, otp);
      }

      res.json({
        message: 'OTP sent successfully',
        expiresIn: process.env.OTP_EXPIRY_MINUTES || 10
      });
    } catch (error) {
      next(error);
    }
  }

  async verifyOTP(req, res, next) {
    try {
      const { identifier, otp } = req.body;

      if (!identifier || !otp) {
        return res.status(400).json({ 
          error: 'Identifier and OTP are required' 
        });
      }

      const otpRecord = await prisma.oTPVerification.findFirst({
        where: {
          identifier,
          otp,
          isVerified: false,
          expiresAt: { gte: new Date() }
        },
        include: {
          appointment: true
        },
        orderBy: { createdAt: 'desc' }
      });

      if (!otpRecord) {
        return res.status(400).json({ 
          error: 'Invalid or expired OTP' 
        });
      }

      await prisma.oTPVerification.update({
        where: { id: otpRecord.id },
        data: {
          isVerified: true,
          verifiedAt: new Date()
        }
      });

      const { qrToken, qrCodeDataURL } = await qrService.generateQRCode(
        otpRecord.appointment.id
      );

      const updatedAppointment = await prisma.appointment.update({
        where: { id: otpRecord.appointment.id },
        data: {
          qrCode: qrToken,
          qrGeneratedAt: new Date()
        },
        include: {
          host: {
            select: { name: true, department: true }
          }
        }
      });

      res.json({
        message: 'OTP verified successfully',
        qrCode: qrCodeDataURL,
        appointment: {
          id: updatedAppointment.id,
          visitorName: updatedAppointment.visitorName,
          hostName: updatedAppointment.host.name,
          department: updatedAppointment.host.department,
          appointmentTime: updatedAppointment.appointmentTime
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async scanQRCode(req, res, next) {
    try {
      const { qrCode } = req.body;

      if (!qrCode) {
        return res.status(400).json({ error: 'QR code is required' });
      }

      const appointment = await prisma.appointment.findUnique({
        where: { qrCode },
        include: {
          host: {
            select: { name: true, department: true, phone: true }
          }
        }
      });

      if (!appointment) {
        return res.status(404).json({ error: 'Invalid QR code' });
      }

      if (appointment.status !== 'APPROVED') {
        return res.status(400).json({ 
          error: 'Appointment is not approved',
          status: appointment.status
        });
      }

      // Check if already checked in
      if (appointment.checkInTime && !appointment.checkOutTime) {
        return res.json({
          message: 'Visitor already checked in',
          action: 'checkout_available',
          appointment: {
            visitorName: appointment.visitorName,
            hostName: appointment.host.name,
            checkInTime: appointment.checkInTime
          }
        });
      }

      res.json({
        message: 'QR code valid',
        action: appointment.checkOutTime ? 'new_visit' : 'checkin',
        appointment: {
          id: appointment.id,
          visitorName: appointment.visitorName,
          visitorCompany: appointment.visitorCompany,
          hostName: appointment.host.name,
          hostDepartment: appointment.host.department,
          hostPhone: appointment.host.phone,
          appointmentTime: appointment.appointmentTime,
          checkInTime: appointment.checkInTime,
          checkOutTime: appointment.checkOutTime
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async checkIn(req, res, next) {
    try {
      const { qrCode } = req.body;

      const appointment = await prisma.appointment.findUnique({
        where: { qrCode }
      });

      if (!appointment || appointment.status !== 'APPROVED') {
        return res.status(400).json({ error: 'Invalid appointment' });
      }

      if (appointment.checkInTime && !appointment.checkOutTime) {
        return res.status(400).json({ error: 'Already checked in' });
      }

      const updatedAppointment = await prisma.appointment.update({
        where: { id: appointment.id },
        data: { checkInTime: new Date() }
      });

      res.json({
        message: 'Check-in successful',
        checkInTime: updatedAppointment.checkInTime
      });
    } catch (error) {
      next(error);
    }
  }

  async checkOut(req, res, next) {
    try {
      const { qrCode } = req.body;

      const appointment = await prisma.appointment.findUnique({
        where: { qrCode }
      });

      if (!appointment || !appointment.checkInTime) {
        return res.status(400).json({ error: 'Not checked in' });
      }

      if (appointment.checkOutTime) {
        return res.status(400).json({ error: 'Already checked out' });
      }

      const updatedAppointment = await prisma.appointment.update({
        where: { id: appointment.id },
        data: { checkOutTime: new Date() }
      });

      res.json({
        message: 'Check-out successful',
        checkOutTime: updatedAppointment.checkOutTime,
        visitDuration: Math.round(
          (updatedAppointment.checkOutTime - updatedAppointment.checkInTime) / (1000 * 60)
        ) + ' minutes'
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new KioskController();