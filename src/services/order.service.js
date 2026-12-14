import mongoose from 'mongoose';
import Cart from '../models/cart.model.js';
import Order from '../models/order.model.js';
import Product from '../models/product.model.js';
import { AppError } from '../utils/appError.js';
import { assertValidObjectId } from '../utils/slugify.js';

const FREE_SHIPPING_THRESHOLD = 2000;
const FLAT_SHIPPING_COST = 100;

const ALLOWED_ORDER_TRANSITIONS = {
  pending: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

function calculateShippingCost(subtotal) {
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_COST;
}

async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const isUnsupportedTransaction =
      error?.code === 20 ||
      error?.message?.includes(
        'Transaction numbers are only allowed on a replica set member or mongos'
      );

    if (isUnsupportedTransaction) {
      return work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

async function restoreOrderStock(orderItems, session) {
  for (const item of orderItems) {
    await Product.updateOne(
      { _id: item.product },
      { $inc: { stock: item.quantity } },
      { session }
    );
  }
}

export async function createOrderFromCart(userId, { shippingAddress }) {
  return runInTransaction(async (session) => {
    const cartQuery = Cart.findOne({ user: userId });
    if (session) cartQuery.session(session);
    const cart = await cartQuery;

    if (!cart || cart.items.length === 0) {
      throw new AppError('Cannot place order with an empty cart', 400);
    }

    const orderItems = [];
    let subtotal = 0;

    for (const item of cart.items) {
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: item.product,
          isActive: true,
          stock: { $gte: item.quantity },
        },
        { $inc: { stock: -item.quantity } },
        { returnDocument: 'after', session }
      );

      if (!updatedProduct) {
        const existingQuery = Product.findById(item.product);
        if (session) existingQuery.session(session);
        const existing = await existingQuery;

        if (!existing) {
          throw new AppError('A product in your cart no longer exists', 404);
        }
        if (!existing.isActive) {
          throw new AppError(
            `Product "${existing.name}" is no longer available`,
            400
          );
        }
        throw new AppError(
          `Insufficient stock for "${existing.name}". Available stock: ${existing.stock}`,
          400
        );
      }

      orderItems.push({
        product: updatedProduct._id,
        name: updatedProduct.name,
        image: updatedProduct.images?.[0] || '',
        price: updatedProduct.price,
        quantity: item.quantity,
        selectedSize: item.selectedSize || '',
        selectedColor: item.selectedColor || '',
      });

      subtotal += updatedProduct.price * item.quantity;
    }

    subtotal = Math.round(subtotal * 100) / 100;
    const shippingCost = calculateShippingCost(subtotal);
    const discount = 0;
    const totalAmount =
      Math.round((subtotal + shippingCost - discount) * 100) / 100;

    const [createdOrder] = await Order.create(
      [
        {
          user: userId,
          orderItems,
          shippingAddress,
          paymentMethod: 'COD',
          paymentStatus: 'pending',
          orderStatus: 'pending',
          subtotal,
          shippingCost,
          discount,
          totalAmount,
        },
      ],
      session ? { session } : undefined
    );

    cart.items = [];
    await cart.save(session ? { session } : undefined);

    return createdOrder;
  });
}

export async function getMyOrders(userId, { page = 1, limit = 10 }) {
  const skip = (page - 1) * limit;
  const filter = { user: userId };

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getOrderById(orderId, requester) {
  assertValidObjectId(orderId, 'order');

  const order = await Order.findById(orderId).populate(
    'user',
    'name email role'
  );
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  const orderUserId = order.user?._id?.toString() || order.user.toString();
  if (requester.role !== 'admin' && orderUserId !== requester._id.toString()) {
    throw new AppError('Forbidden: you do not have access to this order', 403);
  }

  return order;
}

export async function cancelOrder(orderId, requester) {
  assertValidObjectId(orderId, 'order');

  return runInTransaction(async (session) => {
    const orderQuery = Order.findById(orderId);
    if (session) orderQuery.session(session);
    const order = await orderQuery;

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    if (
      requester.role !== 'admin' &&
      order.user.toString() !== requester._id.toString()
    ) {
      throw new AppError('Forbidden: you cannot cancel this order', 403);
    }

    if (order.orderStatus === 'delivered') {
      throw new AppError('Delivered orders cannot be cancelled', 400);
    }
    if (order.orderStatus === 'cancelled') {
      throw new AppError('Order is already cancelled', 400);
    }
    if (order.orderStatus === 'shipped') {
      throw new AppError('Shipped orders cannot be cancelled', 400);
    }

    await restoreOrderStock(order.orderItems, session);

    order.orderStatus = 'cancelled';
    await order.save(session ? { session } : undefined);

    return order;
  });
}

export async function listAllOrders({ orderStatus, paymentStatus, page, limit }) {
  const filter = {};
  if (orderStatus) filter.orderStatus = orderStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updateOrderStatus(orderId, newStatus) {
  assertValidObjectId(orderId, 'order');

  return runInTransaction(async (session) => {
    const orderQuery = Order.findById(orderId);
    if (session) orderQuery.session(session);
    const order = await orderQuery;

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    const allowed = ALLOWED_ORDER_TRANSITIONS[order.orderStatus] || [];
    if (!allowed.includes(newStatus)) {
      throw new AppError(
        `Invalid order status transition from "${order.orderStatus}" to "${newStatus}"`,
        400
      );
    }

    if (newStatus === 'cancelled') {
      await restoreOrderStock(order.orderItems, session);
    }
    if (newStatus === 'delivered') {
      order.deliveredAt = new Date();
    }

    order.orderStatus = newStatus;
    await order.save(session ? { session } : undefined);

    return order;
  });
}

export async function updatePaymentStatus(orderId, { paymentStatus }) {
  assertValidObjectId(orderId, 'order');

  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (paymentStatus === 'paid' && order.orderStatus !== 'delivered') {
    throw new AppError(
      'COD payment can only be marked as paid after delivery and cash collection',
      400
    );
  }

  order.paymentStatus = paymentStatus;
  if (paymentStatus === 'paid' && !order.paidAt) {
    order.paidAt = new Date();
  }

  await order.save();
  return order;
}
