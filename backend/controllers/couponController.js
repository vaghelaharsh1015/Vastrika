import Coupon from '../models/Coupon.js';

const seedDefaultCouponsIfEmpty = async () => {
  const count = await Coupon.countDocuments();
  if (count > 0) return;

  await Coupon.insertMany([
    {
      code: 'VASTRIKA20',
      description: 'Flat 20% Off on orders above ₹3,000',
      discountType: 'percentage',
      discountValue: 20,
      minOrderAmount: 3000,
      isActive: true,
    },
    {
      code: 'ROYAL10',
      description: 'Flat 10% Off on orders above ₹1,500',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 1500,
      isActive: true,
    },
  ]).catch(() => {});
};

// @desc    Get all coupons (Admin)
// @route   GET /api/coupons
// @access  Private/Admin
export const getCoupons = async (req, res) => {
  try {
    await seedDefaultCouponsIfEmpty();
    const coupons = await Coupon.find({}).sort({ createdAt: -1 });
    return res.json({
      success: true,
      count: coupons.length,
      data: coupons,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Create a new coupon (Admin)
// @route   POST /api/coupons
// @access  Private/Admin
export const createCoupon = async (req, res) => {
  try {
    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      usageLimit,
      expiresAt,
      isActive,
    } = req.body;

    if (typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Coupon code is required',
      });
    }

    const numericValue = Number(discountValue);
    if (!numericValue || numericValue < 1) {
      return res.status(400).json({
        success: false,
        message: 'Discount value must be at least 1',
      });
    }
    if ((discountType || 'percentage') === 'percentage' && numericValue > 90) {
      return res.status(400).json({
        success: false,
        message: 'Percentage discount cannot exceed 90%',
      });
    }

    const normalizedCode = code.trim().toUpperCase();
    const existing = await Coupon.findOne({ code: normalizedCode });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A coupon with this code already exists',
      });
    }

    const coupon = await Coupon.create({
      code: normalizedCode,
      description: typeof description === 'string' ? description.trim() : '',
      discountType: discountType === 'fixed' ? 'fixed' : 'percentage',
      discountValue: numericValue,
      minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
      maxDiscount: maxDiscount ? Math.max(0, Number(maxDiscount)) : null,
      usageLimit: usageLimit ? Math.max(1, parseInt(usageLimit, 10)) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive: typeof isActive === 'boolean' ? isActive : true,
    });

    return res.status(201).json({
      success: true,
      message: 'Coupon created successfully',
      data: coupon,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update a coupon (Admin)
// @route   PUT /api/coupons/:id
// @access  Private/Admin
export const updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found',
      });
    }

    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      usageLimit,
      expiresAt,
      isActive,
    } = req.body;

    if (typeof code === 'string' && code.trim()) coupon.code = code.trim().toUpperCase();
    if (typeof description === 'string') coupon.description = description.trim();
    if (discountType && ['percentage', 'fixed'].includes(discountType)) coupon.discountType = discountType;
    if (discountValue !== undefined) {
      const val = Number(discountValue);
      if (!val || val < 1) {
        return res.status(400).json({ success: false, message: 'Discount value must be at least 1' });
      }
      if (coupon.discountType === 'percentage' && val > 90) {
        return res.status(400).json({ success: false, message: 'Percentage discount cannot exceed 90%' });
      }
      coupon.discountValue = val;
    }
    if (minOrderAmount !== undefined) coupon.minOrderAmount = Math.max(0, Number(minOrderAmount) || 0);
    if (maxDiscount !== undefined) coupon.maxDiscount = maxDiscount ? Math.max(0, Number(maxDiscount)) : null;
    if (usageLimit !== undefined) coupon.usageLimit = usageLimit ? Math.max(1, parseInt(usageLimit, 10)) : null;
    if (expiresAt !== undefined) coupon.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (typeof isActive === 'boolean') coupon.isActive = isActive;

    const updated = await coupon.save();
    return res.json({
      success: true,
      message: 'Coupon updated successfully',
      data: updated,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Delete a coupon (Admin)
// @route   DELETE /api/coupons/:id
// @access  Private/Admin
export const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found',
      });
    }
    await Coupon.deleteOne({ _id: coupon._id });
    return res.json({
      success: true,
      message: 'Coupon deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Validate a coupon code for a given order subtotal
// @route   POST /api/coupons/validate
// @access  Public
export const validateCoupon = async (req, res) => {
  try {
    await seedDefaultCouponsIfEmpty();
    const { code, orderAmount } = req.body;

    if (typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a coupon code',
      });
    }

    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() });
    if (!coupon || !coupon.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or inactive coupon code',
      });
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'This coupon has expired',
      });
    }

    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({
        success: false,
        message: 'This coupon has reached its usage limit',
      });
    }

    const amount = Number(orderAmount) || 0;
    if (amount < coupon.minOrderAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum order of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required`,
      });
    }

    let discountAmount =
      coupon.discountType === 'fixed'
        ? Math.min(amount, coupon.discountValue)
        : Math.round((amount * coupon.discountValue) / 100);

    if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
      discountAmount = coupon.maxDiscount;
    }

    return res.json({
      success: true,
      data: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discountPercent: coupon.discountType === 'percentage' ? coupon.discountValue : null,
        minOrder: coupon.minOrderAmount,
        discountAmount,
        description: coupon.description,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
