import { Router } from 'express';
import {
  getAdminProducts,
  getAdminCategories,
  getCustomers,
  getCustomerById,
  updateCustomerStatus,
} from '../controllers/admin.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/products', getAdminProducts);
router.get('/categories', getAdminCategories);

router.get('/customers', getCustomers);
router.get('/customers/:id', getCustomerById);
router.patch('/customers/:id/status', updateCustomerStatus);

export default router;
