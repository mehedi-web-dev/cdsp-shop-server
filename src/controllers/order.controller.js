import {
  checkoutSchema,
  orderIdParamSchema,
  orderQuerySchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
} from '../validators/order.validator.js';
import * as orderService from '../services/order.service.js';

export async function createOrder(req, res) {
  const payload = checkoutSchema.parse(req.body ?? {});
  const order = await orderService.createOrderFromCart(req.user._id, payload);

  res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    data: { order },
  });
}

export async function getMyOrders(req, res) {
  const query = orderQuerySchema.parse(req.query ?? {});
  const result = await orderService.getMyOrders(req.user._id, query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getOrderById(req, res) {
  const { id } = orderIdParamSchema.parse(req.params);
  const order = await orderService.getOrderById(id, req.user);

  res.status(200).json({
    success: true,
    data: { order },
  });
}

export async function cancelOrder(req, res) {
  const { id } = orderIdParamSchema.parse(req.params);
  const order = await orderService.cancelOrder(id, req.user);

  res.status(200).json({
    success: true,
    message: 'Order cancelled successfully',
    data: { order },
  });
}

export async function getAllOrders(req, res) {
  const query = orderQuerySchema.parse(req.query ?? {});
  const result = await orderService.listAllOrders(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function updateOrderStatus(req, res) {
  const { id } = orderIdParamSchema.parse(req.params);
  const { orderStatus } = updateOrderStatusSchema.parse(req.body ?? {});
  const order = await orderService.updateOrderStatus(id, orderStatus);

  res.status(200).json({
    success: true,
    message: 'Order status updated successfully',
    data: { order },
  });
}

export async function updatePaymentStatus(req, res) {
  const { id } = orderIdParamSchema.parse(req.params);
  const payload = updatePaymentStatusSchema.parse(req.body ?? {});
  const order = await orderService.updatePaymentStatus(id, payload);

  res.status(200).json({
    success: true,
    message: 'Payment status updated successfully',
    data: { order },
  });
}
