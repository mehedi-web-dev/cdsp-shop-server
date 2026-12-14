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

export default router;
