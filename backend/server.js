import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = createApp();
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `\x1b[36m👑 Vastrika API Server running in ${process.env.NODE_ENV || 'development'} mode on http://localhost:${PORT}\x1b[0m`
  );
  console.log(`\x1b[35m📊 Health check: http://localhost:${PORT}/api/health\x1b[0m`);
});
