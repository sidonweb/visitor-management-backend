import express from 'express';
import superAdminAuthController from '../controllers/superAdminAuthController.js';
import superAdminHostController from '../controllers/superAdminHostController.js';
import authMiddleware, { superAdminOnly } from '../middleware/auth.js';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';

const router = express.Router();

// Super admin login (no auth required)
router.post('/login', [
  body('email').isEmail(),
  body('password').notEmpty(),
  validate
], superAdminAuthController.login);

// All routes below require super admin auth
router.use(authMiddleware, superAdminOnly);

// Host management
router.post('/hosts', [
  body('name').trim().notEmpty(),
  body('email').isEmail(),
  body('phone').trim().notEmpty(),
  body('department').trim().notEmpty(),
  body('password').isLength({ min: 6 }),
  validate
], superAdminHostController.createHost);

router.get('/hosts', superAdminHostController.getAllHosts);

router.patch('/hosts/:id', [
  body('name').optional().trim().notEmpty(),
  body('phone').optional().trim().notEmpty(),
  body('department').optional().trim().notEmpty(),
  body('isActive').optional().isBoolean(),
  body('password').optional().isLength({ min: 6 }),
  validate
], superAdminHostController.updateHost);

router.delete('/hosts/:id', superAdminHostController.deleteHost);

// Host permissions
router.put('/hosts/:hostId/permissions', [
  body('canManageHostIds').isArray(),
  validate
], superAdminHostController.setHostPermissions);

router.get('/hosts/:hostId/permissions', superAdminHostController.getHostPermissions);

export default router;
