import express from 'express';
const router = express.Router();
import kioskController from '../controllers/kioskController.js';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';
import rateLimit from 'express-rate-limit';

// Rate limiting for OTP requests
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many OTP requests, please try again later'
});

// All kiosk routes are public (no auth required)
router.post(
  '/request-otp',
  otpLimiter,
  [
    body('identifier').trim().notEmpty().withMessage('Identifier is required'),
    body('type').isIn(['email', 'phone']).withMessage('Type must be email or phone'),
    validate
  ],
  kioskController.requestOTP
);

router.post(
  '/verify-otp',
  [
    body('identifier').trim().notEmpty().withMessage('Identifier is required'),
    body('otp').trim().isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
    validate
  ],
  kioskController.verifyOTP
);

router.post(
  '/scan-qr',
  [
    body('qrCode').trim().notEmpty().withMessage('QR code is required'),
    validate
  ],
  kioskController.scanQRCode
);

router.post(
  '/check-in',
  [
    body('qrCode').trim().notEmpty().withMessage('QR code is required'),
    validate
  ],
  kioskController.checkIn
);

router.post(
  '/check-out',
  [
    body('qrCode').trim().notEmpty().withMessage('QR code is required'),
    validate
  ],
  kioskController.checkOut
);

export default router;