import express from 'express';
const router = express.Router();
import appointmentController from '../controllers/appointmentController.js';
import authMiddleware from '../middleware/auth.js';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';

// All routes require authentication
router.use(authMiddleware);

router.get('/', appointmentController.getHostAppointments);
router.get('/statistics', appointmentController.getStatistics);
router.get('/:id', appointmentController.getAppointmentById);

router.post(
  '/walk-in',
  [
    body('visitorName').trim().notEmpty().withMessage('Name is required'),
    body('visitorEmail').isEmail().withMessage('Valid email is required'),
    body('visitorPhone').trim().notEmpty().withMessage('Phone is required'),
    body('purposeOfVisit').trim().notEmpty().withMessage('Purpose is required'),
    body('visitorCompany').optional().trim(),
    validate
  ],
  appointmentController.createWalkInAppointment
);

router.patch(
  '/:id/approve',
  [
    body('appointmentTime').optional().isISO8601().withMessage('Valid date required'),
    validate
  ],
  appointmentController.approveAppointment
);

router.patch(
  '/:id/reject',
  [
    body('reason').trim().notEmpty().withMessage('Rejection reason is required'),
    validate
  ],
  appointmentController.rejectAppointment
);

export default router;