import { v4 as uuidv4 } from 'uuid';
import prisma from '../config/database.js';
import emailService from '../services/email.service.js';

class FormLinkController {
  async generateLink(req, res, next) {
    try {
      const { visitorEmail, expiresInHours = 24, selectableHostIds } = req.body;
      const hostId = req.host.id;

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + parseInt(expiresInHours));

      const formLink = await prisma.formLink.create({
        data: {
          hostId,
          linkToken: uuidv4(),
          expiresAt,
          visitorEmail: visitorEmail || null,
          selectableHostIds: selectableHostIds ? JSON.stringify(selectableHostIds) : null
        },
        include: {
          host: {
            select: { name: true, email: true, department: true }
          }
        }
      });

      const formUrl = `${process.env.FRONTEND_URL}/visitor-form/${formLink.linkToken}`;

      if (visitorEmail) {
        await emailService.sendFormLink(visitorEmail, formUrl, formLink.host, expiresAt);
      }

      res.status(201).json({
        message: 'Form link generated successfully',
        formLink: {
          id: formLink.id,
          url: formUrl,
          token: formLink.linkToken,
          expiresAt: formLink.expiresAt,
          createdAt: formLink.createdAt,
          selectableHostIds: formLink.selectableHostIds
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async getHostLinks(req, res, next) {
    try {
      const hostId = req.host.id;
      const { status = 'active' } = req.query;

      const where = { hostId };

      if (status === 'active') {
        where.isActive = true;
        where.expiresAt = { gte: new Date() };
      } else if (status === 'expired') {
        where.expiresAt = { lt: new Date() };
      }

      const formLinks = await prisma.formLink.findMany({
        where,
        include: {
          appointment: {
            select: {
              id: true,
              visitorName: true,
              status: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      res.json({ formLinks });
    } catch (error) {
      next(error);
    }
  }

  async getPublicForm(req, res, next) {
    try {
      const { token } = req.params;

      const formLink = await prisma.formLink.findUnique({
        where: { linkToken: token },
        include: {
          host: {
            select: {
              id: true,
              name: true,
              department: true
            }
          },
          appointment: true
        }
      });

      if (!formLink) {
        return res.status(404).json({ error: 'Form link not found' });
      }

      if (formLink.appointment) {
        return res.status(400).json({
          error: 'Form already submitted',
          appointment: {
            status: formLink.appointment.status
          }
        });
      }

      if (!formLink.isActive || new Date() > formLink.expiresAt) {
        return res.status(410).json({ error: 'Form link has expired' });
      }

      // Get selectable hosts if any
      let selectableHosts = [formLink.host]; // Default: only creator

      if (formLink.selectableHostIds) {
        const hostIds = JSON.parse(formLink.selectableHostIds);
        selectableHosts = await prisma.host.findMany({
          where: {
            id: { in: hostIds },
            isActive: true
          },
          select: {
            id: true,
            name: true,
            department: true
          }
        });
      }

      res.json({
        formLink: {
          id: formLink.id,
          host: formLink.host,
          selectableHosts,
          expiresAt: formLink.expiresAt
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async submitForm(req, res, next) {
    try {
      const { token } = req.params;
      const {
        visitorName,
        visitorEmail,
        visitorPhone,
        visitorCompany,
        purposeOfVisit,
        requestedTime,
        selectedHostId  // NEW: visitor can select host
      } = req.body;

      const formLink = await prisma.formLink.findUnique({
        where: { linkToken: token },
        include: { host: true, appointment: true }
      });

      if (!formLink || !formLink.isActive || new Date() > formLink.expiresAt) {
        return res.status(410).json({ error: 'Form link has expired' });
      }

      if (formLink.appointment) {
        return res.status(400).json({ error: 'Form already submitted' });
      }

      // Determine final host
      let finalHostId = formLink.hostId; // default: creator

      if (selectedHostId && formLink.selectableHostIds) {
        const allowedHostIds = JSON.parse(formLink.selectableHostIds);
        if (allowedHostIds.includes(selectedHostId)) {
          finalHostId = selectedHostId;
        }
      }

      const appointment = await prisma.appointment.create({
        data: {
          visitorName,
          visitorEmail,
          visitorPhone,
          visitorCompany,
          purposeOfVisit,
          requestedTime: requestedTime ? new Date(requestedTime) : null,
          hostId: finalHostId,
          formLinkId: formLink.id,
          source: 'ONLINE',
          status: 'PENDING'
        }
      });

      await prisma.formLink.update({
        where: { id: formLink.id },
        data: { isActive: false }
      });

      // Get final host for email
      const finalHost = await prisma.host.findUnique({
        where: { id: finalHostId }
      });

      await emailService.sendHostNotification(
        finalHost.email,
        appointment,
        finalHost.name
      );

      res.status(201).json({
        message: 'Appointment request submitted successfully',
        appointment: {
          id: appointment.id,
          status: appointment.status
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteLink(req, res, next) {
    try {
      const { id } = req.params;
      const hostId = req.host.id;

      const formLink = await prisma.formLink.findFirst({
        where: { id, hostId }
      });

      if (!formLink) {
        return res.status(404).json({ error: 'Form link not found' });
      }

      await prisma.formLink.update({
        where: { id },
        data: { isActive: false }
      });

      res.json({ message: 'Form link deactivated successfully' });
    } catch (error) {
      next(error);
    }
  }

  async getLinkById(req, res, next) {
    try {
      const { id } = req.params;
      const hostId = req.host.id;

      const formLink = await prisma.formLink.findFirst({
        where: { id, hostId },
        include: {
          appointment: true
        }
      });

      if (!formLink) {
        return res.status(404).json({ error: 'Form link not found' });
      }

      res.json({ formLink });
    } catch (error) {
      next(error);
    }
  }
}

export default new FormLinkController();