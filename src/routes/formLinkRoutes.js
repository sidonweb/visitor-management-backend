import express from 'express';
const router = express.Router();
import formLinkController from '../controllers/formLinkController.js';
import authMiddleware from '../middleware/auth.js';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';

// Protected routes (require authentication)
router.post(
  '/generate',
  authMiddleware,
  [
    body('visitorEmail').optional().isEmail().withMessage('Valid email required'),
    body('expiresInHours').optional().isInt({ min: 1 }).withMessage('Must be positive'),
    validate
  ],
  formLinkController.generateLink
);

router.get('/my-links', authMiddleware, formLinkController.getHostLinks);
router.get('/:id', authMiddleware, formLinkController.getLinkById);
router.delete('/:id', authMiddleware, formLinkController.deleteLink);

// Public routes (no authentication)
router.get('/public/:token', formLinkController.getPublicForm);
router.post(
  '/public/:token/submit',
  [
    body('visitorName').trim().notEmpty().withMessage('Name is required'),
    body('visitorEmail').isEmail().withMessage('Valid email is required'),
    body('visitorPhone').trim().notEmpty().withMessage('Phone is required'),
    body('purposeOfVisit').trim().notEmpty().withMessage('Purpose is required'),
    body('visitorCompany').optional().trim(),
    body('requestedTime').optional().isISO8601().withMessage('Valid date required'),
    validate
  ],
  formLinkController.submitForm
);

export default router;