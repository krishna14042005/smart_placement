import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import opportunityRoutes from './routes/opportunities.js';
import applicationRoutes from './routes/applications.js';
import analyticsRoutes from './routes/analytics.js';
import notificationRoutes from './routes/notifications.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use((request, _response, next) => {
  if (!request.body) request.body = {};
  next();
});

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((_request, response) => {
  response.status(404).json({ message: 'Route not found' });
});

app.use((error, _request, response, _next) => {
  if (error.name === 'MulterError') {
    return response.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({
      message: error.code === 'LIMIT_FILE_SIZE' ? 'Resume must be 5 MB or smaller' : error.message,
    });
  }
  if (error.name === 'ValidationError') {
    return response.status(400).json({ message: error.message });
  }
  if (error.name === 'CastError') {
    return response.status(400).json({ message: 'Invalid resource ID' });
  }

  console.error(error);
  return response.status(error.status || 500).json({
    message: error.status ? error.message : 'An unexpected server error occurred',
  });
});

export default app;
