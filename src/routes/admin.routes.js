import { Router } from 'express';
import {
  getAdminProducts,
  getAdminProductById,
  getAdminCategories,
  getCustomers,
  getCustomerById,
  updateCustomerStatus,
  uploadImage,
} from '../controllers/admin.controller.js';
import {
  getOverview,
  getSales,
  getTopProducts,
  getTopCategories,
  getLowStock,
} from '../controllers/analytics.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { uploadSingleImage } from '../middleware/upload.middleware.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/products', getAdminProducts);
router.get('/products/:id', getAdminProductById);
router.get('/categories', getAdminCategories);

router.get('/customers', getCustomers);
router.get('/customers/:id', getCustomerById);
router.patch('/customers/:id/status', updateCustomerStatus);

router.post('/upload-image', uploadSingleImage, uploadImage);

router.get('/analytics/overview', getOverview);
router.get('/analytics/sales', getSales);
router.get('/analytics/top-products', getTopProducts);
router.get('/analytics/top-categories', getTopCategories);
router.get('/analytics/low-stock', getLowStock);

export default router;
