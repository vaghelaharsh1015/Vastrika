import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const VALID_PAYMENT_METHODS = ['COD', 'UPI', 'CARD', 'NET_BANKING', 'RAZORPAY'];
const VALID_ORDER_STATUSES = [
  'Placed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const resolveProduct = async (item) => {
  if (item.product && String(item.product).match(/^[0-9a-fA-F]{24}$/)) {
    const byId = await Product.findById(item.product);
    if (byId) return byId;
  }
  if (item.customId) {
    return Product.findOne({ customId: String(item.customId) });
  }
  return null;
};

const rollbackStock = async (decremented) => {
  for (const entry of decremented) {
    await Product.findByIdAndUpdate(entry.productId, {
      $inc: { stockQuantity: entry.quantity },
      $set: { inStock: true },
    }).catch(() => {});
  }
};

// @desc    Create new order (server-side price, coupon, and stock validation)
// @route   POST /api/orders
// @access  Public (Guest checkout supported) or Private
export const createOrder = async (req, res) => {
  const decrementedStock = [];

  try {
    const {
      orderItems,
      shippingAddress,
      paymentMethod,
      promoCode,
      guestInfo,
    } = req.body;

    if (!Array.isArray(orderItems) || orderItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No order items found in request',
      });
    }

    if (
      !shippingAddress ||
      !String(shippingAddress.fullName || '').trim() ||
      !String(shippingAddress.phone || '').trim() ||
      !String(shippingAddress.street || '').trim() ||
      !String(shippingAddress.city || '').trim() ||
      !String(shippingAddress.state || '').trim() ||
      !String(shippingAddress.pincode || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Complete shipping address (fullName, phone, street, city, state, pincode) is required',
      });
    }

    const normalizedMethod = String(paymentMethod || 'COD').toUpperCase();
    if (!VALID_PAYMENT_METHODS.includes(normalizedMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method selected',
      });
    }

    const verifiedItems = [];
    let calculatedItemsPrice = 0;

    for (const item of orderItems) {
      const qty = parseInt(item.quantity, 10);
      if (!qty || qty < 1 || qty > 50) {
        await rollbackStock(decrementedStock);
        return res.status(400).json({
          success: false,
          message: 'Invalid item quantity (must be between 1 and 50)',
        });
      }

      const dbProduct = await resolveProduct(item);
      if (!dbProduct || dbProduct.isActive === false) {
        await rollbackStock(decrementedStock);
        return res.status(404).json({
          success: false,
          message: `Product "${item.name || item.customId || 'Unknown'}" is unavailable`,
        });
      }

      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: dbProduct._id,
          inStock: true,
          stockQuantity: { $gte: qty },
        },
        {
          $inc: { stockQuantity: -qty },
        },
        { new: true }
      );

      if (!updatedProduct) {
        await rollbackStock(decrementedStock);
        return res.status(400).json({
          success: false,
          message: `"${dbProduct.name}" is out of stock or has insufficient quantity`,
        });
      }

      if (updatedProduct.stockQuantity === 0) {
        await Product.findByIdAndUpdate(updatedProduct._id, { inStock: false });
      }

      decrementedStock.push({ productId: dbProduct._id, quantity: qty });

      calculatedItemsPrice += dbProduct.price * qty;
      verifiedItems.push({
        product: dbProduct._id,
        customId: dbProduct.customId || dbProduct._id.toHexString(),
        name: dbProduct.name,
        quantity: qty,
        image: dbProduct.image || (dbProduct.gallery && dbProduct.gallery[0]) || '',
        price: dbProduct.price,
        selectedSize: String(item.selectedSize || 'Free Size').trim(),
        selectedColor: String(item.selectedColor || 'Default').trim(),
      });
    }

    // Server-side coupon validation against Coupon collection
    let calculatedDiscount = 0;
    let appliedCouponId = null;
    const normalizedPromo = String(promoCode || '').trim().toUpperCase();
    if (normalizedPromo) {
      const coupon = await Coupon.findOne({ code: normalizedPromo });
      if (!coupon || !coupon.isActive) {
        await rollbackStock(decrementedStock);
        return res.status(400).json({ success: false, message: 'Invalid or inactive promo code' });
      }
      if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
        await rollbackStock(decrementedStock);
        return res.status(400).json({ success: false, message: 'Promo code has expired' });
      }
      if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
        await rollbackStock(decrementedStock);
        return res.status(400).json({ success: false, message: 'Promo code usage limit reached' });
      }
      if (calculatedItemsPrice < coupon.minOrderAmount) {
        await rollbackStock(decrementedStock);
        return res.status(400).json({
          success: false,
          message: `Promo code ${normalizedPromo} requires a minimum order of ₹${coupon.minOrderAmount}`,
        });
      }

      calculatedDiscount =
        coupon.discountType === 'fixed'
          ? Math.min(calculatedItemsPrice, coupon.discountValue)
          : Math.round((calculatedItemsPrice * coupon.discountValue) / 100);

      if (coupon.maxDiscount && calculatedDiscount > coupon.maxDiscount) {
        calculatedDiscount = coupon.maxDiscount;
      }
      appliedCouponId = coupon._id;
    }

    const calculatedShipping =
      calculatedItemsPrice >= 1999 || calculatedItemsPrice === 0 ? 0 : 199;
    const calculatedTax = 0;
    const calculatedTotal = Math.max(
      0,
      calculatedItemsPrice - calculatedDiscount + calculatedShipping + calculatedTax
    );

    const order = new Order({
      user: req.user ? req.user._id : undefined,
      guestInfo: req.user
        ? {
            fullName: req.user.name,
            email: req.user.email,
            phone: req.user.phone || shippingAddress.phone,
          }
        : {
            fullName: String(guestInfo?.fullName || shippingAddress.fullName).trim(),
            email: String(guestInfo?.email || '').trim().toLowerCase(),
            phone: String(guestInfo?.phone || shippingAddress.phone).trim(),
          },
      orderItems: verifiedItems,
      shippingAddress: {
        fullName: String(shippingAddress.fullName).trim(),
        phone: String(shippingAddress.phone).trim(),
        street: String(shippingAddress.street).trim(),
        city: String(shippingAddress.city).trim(),
        state: String(shippingAddress.state).trim(),
        pincode: String(shippingAddress.pincode).trim(),
      },
      paymentMethod: normalizedMethod,
      paymentResult: {
        status: normalizedMethod === 'COD' ? 'Cash on Delivery' : 'Pending Verification',
      },
      itemsPrice: calculatedItemsPrice,
      taxPrice: calculatedTax,
      shippingPrice: calculatedShipping,
      discountAmount: calculatedDiscount,
      promoCode: normalizedPromo,
      totalPrice: calculatedTotal,
      // Online payments are NEVER marked paid without verified payment gateway confirmation
      isPaid: false,
      paidAt: null,
      orderStatus: 'Placed',
    });

    const createdOrder = await order.save();

    if (appliedCouponId) {
      await Coupon.findByIdAndUpdate(appliedCouponId, { $inc: { usedCount: 1 } }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: createdOrder,
    });
  } catch (error) {
    await rollbackStock(decrementedStock);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to place order',
    });
  }
};

// @desc    Get logged in user's orders
// @route   GET /api/orders/myorders
// @access  Private
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get single order by ID (owner or admin only)
// @route   GET /api/orders/:id
// @access  Private
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email phone');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const isOwner =
      order.user && order.user._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this order',
      });
    }

    return res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get all orders with search, status, date filter & pagination (Admin)
// @route   GET /api/orders
// @access  Private/Admin
export const getAllOrders = async (req, res) => {
  try {
    const pageSize = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const page = Math.max(1, Number(req.query.page) || 1);

    const query = {};
    if (req.query.status && VALID_ORDER_STATUSES.includes(req.query.status)) {
      query.orderStatus = req.query.status;
    }

    if (req.query.startDate || req.query.endDate) {
      query.createdAt = {};
      if (req.query.startDate) {
        const s = new Date(req.query.startDate);
        if (!Number.isNaN(s.getTime())) query.createdAt.$gte = s;
      }
      if (req.query.endDate) {
        const e = new Date(req.query.endDate);
        if (!Number.isNaN(e.getTime())) {
          e.setHours(23, 59, 59, 999);
          query.createdAt.$lte = e;
        }
      }
      if (Object.keys(query.createdAt).length === 0) delete query.createdAt;
    }

    if (typeof req.query.keyword === 'string' && req.query.keyword.trim()) {
      const kw = req.query.keyword.trim();
      const safe = escapeRegex(kw);
      const orConditions = [
        { 'guestInfo.fullName': { $regex: safe, $options: 'i' } },
        { 'guestInfo.email': { $regex: safe, $options: 'i' } },
        { 'shippingAddress.fullName': { $regex: safe, $options: 'i' } },
        { 'shippingAddress.phone': { $regex: safe, $options: 'i' } },
      ];
      if (kw.match(/^[0-9a-fA-F]{24}$/)) {
        orConditions.push({ _id: kw });
      }
      query.$or = orConditions;
    }

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    return res.json({
      success: true,
      count: orders.length,
      data: orders,
      pagination: {
        page,
        pages: Math.max(1, Math.ceil(total / pageSize)),
        total,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update order status (Admin)
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
export const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus, isPaid, paymentResult } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    if (orderStatus) {
      if (!VALID_ORDER_STATUSES.includes(orderStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid order status value',
        });
      }
      order.orderStatus = orderStatus;
      if (orderStatus === 'Delivered') {
        order.deliveredAt = Date.now();
        if (order.paymentMethod === 'COD') {
          order.isPaid = true;
          if (!order.paidAt) order.paidAt = Date.now();
          order.paymentResult = {
            ...(order.paymentResult || {}),
            status: 'Paid (COD)',
            update_time: new Date().toISOString(),
          };
        }
      }
    }

    if (typeof isPaid === 'boolean') {
      if (isPaid && order.paymentMethod !== 'COD') {
        // Never mark an online payment as paid without verified payment gateway confirmation
        const verifiedTxId = paymentResult?.id || order.paymentResult?.id;
        if (!verifiedTxId) {
          return res.status(400).json({
            success: false,
            message: 'Online payments cannot be marked as paid without verified payment gateway confirmation',
          });
        }
        order.paymentResult = {
          ...(order.paymentResult || {}),
          id: verifiedTxId,
          status: 'Verified',
          update_time: new Date().toISOString(),
        };
      }
      order.isPaid = isPaid;
      if (isPaid && !order.paidAt) {
        order.paidAt = Date.now();
      } else if (!isPaid) {
        order.paidAt = null;
      }
    }

    const updatedOrder = await order.save();

    return res.json({
      success: true,
      message: 'Order status updated successfully',
      data: updatedOrder,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
