import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/database.js';

const port = Number(process.env.PORT) || 5000;

try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }
  const smtpSettings = [process.env.SMTP_HOST, process.env.SMTP_USER, process.env.SMTP_PASS];
  if (smtpSettings.some(Boolean) && !smtpSettings.every(Boolean)) {
    throw new Error('Configure SMTP_HOST, SMTP_USER, and SMTP_PASS together, or leave all three empty');
  }
  await connectDatabase();
  app.listen(port, () => {
    console.log(`Placement portal API listening on http://localhost:${port}`);
  });
} catch (error) {
  console.error('Unable to start the API:', error.message);
  process.exitCode = 1;
}
