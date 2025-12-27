class SMSService {
  async sendOTP(phoneNumber, otp) {
    // TODO: Implement Twilio or other SMS service
    console.log(`SMS OTP to ${phoneNumber}: ${otp}`);
  }
}

export default new SMSService();