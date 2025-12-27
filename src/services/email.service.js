import nodemailer from 'nodemailer';

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }

  async sendFormLink(visitorEmail, formUrl, host, expiresAt) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: visitorEmail,
      subject: `Visitor Form - Meeting Request with ${host.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Visitor Registration Form</h2>
          <p>Hello,</p>
          <p>${host.name} from ${host.department} has sent you a visitor registration form.</p>
          <p>Please click the link below to fill out the form:</p>
          <a href="${formUrl}" style="display: inline-block; padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0;">
            Fill Visitor Form
          </a>
          <p><strong>Link expires at:</strong> ${expiresAt.toLocaleString()}</p>
          <p>If you did not expect this email, please ignore it.</p>
        </div>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Form link sent to ${visitorEmail}`);
    } catch (error) {
      console.error('Error sending form link:', error);
      throw error;
    }
  }

  async sendHostNotification(hostEmail, appointment, hostName) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: hostEmail,
      subject: 'New Visitor Appointment Request',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>New Visitor Request</h2>
          <p>Hello ${hostName},</p>
          <p>You have received a new visitor appointment request:</p>
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <p><strong>Visitor Name:</strong> ${appointment.visitorName}</p>
            <p><strong>Email:</strong> ${appointment.visitorEmail}</p>
            <p><strong>Phone:</strong> ${appointment.visitorPhone}</p>
            ${appointment.visitorCompany ? `<p><strong>Company:</strong> ${appointment.visitorCompany}</p>` : ''}
            <p><strong>Purpose:</strong> ${appointment.purposeOfVisit}</p>
            ${appointment.requestedTime ? `<p><strong>Requested Time:</strong> ${new Date(appointment.requestedTime).toLocaleString()}</p>` : ''}
          </div>
          <p>Please log in to your dashboard to approve or reject this request.</p>
          <a href="${process.env.FRONTEND_URL}/dashboard" style="display: inline-block; padding: 10px 20px; background-color: #2196F3; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0;">
            Go to Dashboard
          </a>
        </div>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Notification sent to ${hostEmail}`);
    } catch (error) {
      console.error('Error sending host notification:', error);
      throw error;
    }
  }

  async sendApprovalEmail(visitorEmail, visitorName, appointmentTime, hostName) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: visitorEmail,
      subject: 'Appointment Approved - Visitor Pass',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4CAF50;">✓ Appointment Approved</h2>
          <p>Hello ${visitorName},</p>
          <p>Great news! Your appointment request has been approved.</p>
          <div style="background-color: #e8f5e9; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <p><strong>Host:</strong> ${hostName}</p>
            <p><strong>Appointment Time:</strong> ${appointmentTime.toLocaleString()}</p>
          </div>
          <h3>Next Steps:</h3>
          <ol>
            <li>Arrive at the company on the scheduled date and time</li>
            <li>Go to the visitor kiosk at the reception</li>
            <li>Select "Verify & Generate Ticket"</li>
            <li>Enter your email or phone number</li>
            <li>Complete OTP verification</li>
            <li>Receive your QR code ticket</li>
          </ol>
          <p>Your QR code will allow you to access the premises through the turnstile.</p>
        </div>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Approval email sent to ${visitorEmail}`);
    } catch (error) {
      console.error('Error sending approval email:', error);
      throw error;
    }
  }

  async sendRejectionEmail(visitorEmail, visitorName, reason, hostName) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: visitorEmail,
      subject: 'Appointment Request - Update',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Appointment Request Update</h2>
          <p>Hello ${visitorName},</p>
          <p>Thank you for your interest in visiting our company. Unfortunately, your appointment request with ${hostName} could not be accommodated at this time.</p>
          <div style="background-color: #fff3e0; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <p><strong>Reason:</strong> ${reason}</p>
          </div>
          <p>If you have any questions or would like to reschedule, please contact ${hostName} directly.</p>
        </div>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Rejection email sent to ${visitorEmail}`);
    } catch (error) {
      console.error('Error sending rejection email:', error);
      throw error;
    }
  }

  async sendOTP(email, otp) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Your Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Verification Code</h2>
          <p>Your verification code for visitor check-in is:</p>
          <div style="background-color: #f5f5f5; padding: 20px; text-align: center; border-radius: 5px; margin: 15px 0;">
            <h1 style="color: #2196F3; letter-spacing: 5px; margin: 0;">${otp}</h1>
          </div>
          <p>This code will expire in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.</p>
          <p style="color: #666; font-size: 12px;">If you did not request this code, please ignore this email.</p>
        </div>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`OTP sent to ${email}`);
    } catch (error) {
      console.error('Error sending OTP:', error);
      throw error;
    }
  }
}

export default new EmailService();