import nodemailer from 'nodemailer';
import Notification from '../models/Notification.js';

const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
const transporter = smtpConfigured
  ? nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })
  : null;

export async function createNotification({ recipient, email, title, message, link }) {
  const notification = await Notification.create({
    recipient,
    title,
    message,
    link,
    emailStatus: transporter ? 'failed' : 'not-configured',
  });

  if (!transporter || !email) return notification;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: email,
      subject: title,
      text: message,
    });
    notification.emailStatus = 'sent';
  } catch (error) {
    notification.emailStatus = 'failed';
    console.error(`Email delivery failed for notification ${notification._id}:`, error.message);
  }

  await notification.save();
  return notification;
}
