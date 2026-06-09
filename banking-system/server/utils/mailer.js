import nodemailer from 'nodemailer';
import { config } from '../config/env.js';

let transporter;

// Create transporter
if (config.smtp.user && config.smtp.pass) {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass
    }
  });
} else {
  console.log('No SMTP credentials found in config. Mails will be logged to server console.');
}

export const sendMail = async ({ to, subject, text, html }) => {
  if (transporter) {
    try {
      const info = await transporter.sendMail({
        from: config.smtp.from,
        to,
        subject,
        text,
        html
      });
      console.log(`Email sent successfully: ${info.messageId}`);
      return info;
    } catch (error) {
      console.error('SMTP Mail Dispatch Error:', error);
    }
  } else {
    console.log(`[MOCK EMAIL DISPATCH]
To: ${to}
Subject: ${subject}
Text: ${text}
HTML: ${html ? 'Yes (rendered as text above)' : 'No'}
=============================================`);
    return { mock: true, messageId: `mock_${Date.now()}` };
  }
};

export const sendOTPMail = async (email, otp, purpose) => {
  const subject = `Banking System - OTP Verification Code`;
  const text = `Your OTP code is: ${otp}. It is valid for 10 minutes. Purpose: ${purpose}.`;
  const html = `
    <div style="font-family: sans-serif; padding: 20px; border: 1px solid #ddd; max-width: 500px; border-radius: 8px;">
      <h2 style="color: #1E3A5F; border-bottom: 2px solid #1E3A5F; padding-bottom: 10px;">Security Verification Code</h2>
      <p>Hello,</p>
      <p>Your OTP code is requested for: <strong>${purpose}</strong>.</p>
      <div style="background-color: #F4F6F9; padding: 15px; border-radius: 5px; text-align: center; margin: 20px 0;">
        <span style="font-size: 28px; font-weight: bold; letter-spacing: 4px; color: #2E86AB;">${otp}</span>
      </div>
      <p style="color: #777; font-size: 12px;">This code is valid for 10 minutes. Please do not share it with anyone.</p>
    </div>
  `;
  return sendMail({ to: email, subject, text, html });
};
