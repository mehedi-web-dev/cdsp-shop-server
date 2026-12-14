import {
  adminCategoryQuerySchema,
  adminCustomerQuerySchema,
  adminProductQuerySchema,
  customerIdParamSchema,
  productIdParamSchema,
  updateCustomerStatusSchema,
} from '../validators/admin.validator.js';
import * as adminService from '../services/admin.service.js';
import { uploadImageToImgBB } from '../services/imgbb.service.js';

export async function getAdminProducts(req, res) {
  const query = adminProductQuerySchema.parse(req.query ?? {});
  const result = await adminService.listAdminProducts(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getAdminProductById(req, res) {
  const { id } = productIdParamSchema.parse(req.params);
  const product = await adminService.getAdminProductById(id);

  res.status(200).json({
    success: true,
    data: { product },
  });
}

export async function getAdminCategories(req, res) {
  const query = adminCategoryQuerySchema.parse(req.query ?? {});
  const result = await adminService.listAdminCategories(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getCustomers(req, res) {
  const query = adminCustomerQuerySchema.parse(req.query ?? {});
  const result = await adminService.listCustomers(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getCustomerById(req, res) {
  const { id } = customerIdParamSchema.parse(req.params);
  const customer = await adminService.getCustomerById(id);

  res.status(200).json({
    success: true,
    data: { customer },
  });
}

export async function updateCustomerStatus(req, res) {
  const { id } = customerIdParamSchema.parse(req.params);
  const { isActive } = updateCustomerStatusSchema.parse(req.body ?? {});
  const customer = await adminService.updateCustomerStatus(
    id,
    isActive,
    req.user._id
  );

  res.status(200).json({
    success: true,
    message: `Customer account ${isActive ? 'activated' : 'deactivated'} successfully`,
    data: { customer },
  });
}

export async function uploadImage(req, res) {
  const result = await uploadImageToImgBB(req.file);

  res.status(200).json({
    success: true,
    message: 'Image uploaded successfully',
    data: result,
  });
}
