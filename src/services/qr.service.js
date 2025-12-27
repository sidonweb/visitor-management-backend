import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';

class QRService {
  async generateQRCode(appointmentId) {
    try {
      const qrToken = `VMS-${appointmentId}-${uuidv4()}`;
      const qrCodeDataURL = await QRCode.toDataURL(qrToken);
      
      return {
        qrToken,
        qrCodeDataURL
      };
    } catch (error) {
      throw new Error('Failed to generate QR code');
    }
  }
}

export default new QRService();