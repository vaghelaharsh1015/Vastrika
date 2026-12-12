import dotenv from 'dotenv';
import { createApp } from '../backend/app.js';

dotenv.config();

const app = createApp();

export default app;
