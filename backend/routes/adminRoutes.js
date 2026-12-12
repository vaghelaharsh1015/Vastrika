import express from 'express';
import {
  getDashboardStats,
  getAdminUsers,
  getAdminUserDetails,
  updateAdminUser,
  deleteAdminUser,
} from '../controllers/adminController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, admin);

router.get('/dashboard', getDashboardStats);
router.route('/users').get(getAdminUsers);
router
  .route('/users/:id')
  .get(getAdminUserDetails)
  .put(updateAdminUser)
  .delete(deleteAdminUser);

export default router;
