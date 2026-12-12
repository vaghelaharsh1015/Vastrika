import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Contact from '../models/Contact.js';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get dashboard statistics for Admin
// @route   GET /api/admin/dashboard
// @access  Private/Admin
export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      totalInquiries,
      revenueAgg,
      pendingOrders,
      deliveredOrders,
      lowStockProducts,
      outOfStockCount,
      recentOrders,
      recentUsers,
      categoryStats,
      orderStatusStats,
      salesOverview,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Product.countDocuments(),
      Order.countDocuments(),
      Contact.countDocuments(),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } },
      ]),
      Order.countDocuments({ orderStatus: { $in: ['Placed', 'Processing'] } }),
      Order.countDocuments({ orderStatus: 'Delivered' }),
      Product.find({ stockQuantity: { $gt: 0, $lte: 5 } })
        .select('name category price stockQuantity image customId')
        .sort({ stockQuantity: 1 })
        .limit(10),
      Product.countDocuments({ $or: [{ stockQuantity: { $lte: 0 } }, { inStock: false }] }),
      Order.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('user', 'name email'),
      User.find({})
        .select('-password')
        .sort({ createdAt: -1 })
        .limit(5),
      Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
      Order.aggregate([
        {
          $match: {
            orderStatus: { $ne: 'Cancelled' },
            createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$totalPrice' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 14 },
      ]),
    ]);

    const totalRevenue = revenueAgg[0]?.total || 0;

    return res.json({
      success: true,
      data: {
        totalRevenue,
        totalOrders,
        totalProducts,
        totalUsers,
        totalInquiries,
        pendingOrders,
        deliveredOrders,
        lowStockCount: lowStockProducts.length,
        outOfStockCount,
        lowStockProducts,
        categoryStats,
        orderStatusStats,
        salesOverview,
        recentOrders,
        recentUsers,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Error fetching admin dashboard statistics',
    });
  }
};

// @desc    Get paginated users with search & filters (Admin)
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAdminUsers = async (req, res) => {
  try {
    const pageSize = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const page = Math.max(1, Number(req.query.page) || 1);

    const query = {};
    if (typeof req.query.keyword === 'string' && req.query.keyword.trim()) {
      const safe = escapeRegex(req.query.keyword.trim());
      query.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
      ];
    }
    if (req.query.role && ['user', 'admin'].includes(req.query.role)) {
      query.role = req.query.role;
    }
    if (req.query.isBlocked === 'true') query.isBlocked = true;
    if (req.query.isBlocked === 'false') query.isBlocked = false;

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    const userIds = users.map((u) => u._id);
    const orderCounts = await Order.aggregate([
      { $match: { user: { $in: userIds } } },
      { $group: { _id: '$user', count: { $sum: 1 }, spent: { $sum: '$totalPrice' } } },
    ]);
    const statsMap = new Map(orderCounts.map((o) => [String(o._id), o]));

    const enriched = users.map((u) => {
      const st = statsMap.get(String(u._id));
      return {
        ...u.toObject(),
        orderCount: st?.count || 0,
        totalSpent: st?.spent || 0,
      };
    });

    return res.json({
      success: true,
      data: enriched,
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

// @desc    Get single user details & order history (Admin)
// @route   GET /api/admin/users/:id
// @access  Private/Admin
export const getAdminUserDetails = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 });
    return res.json({
      success: true,
      data: {
        user,
        orders,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Block/unblock user or change role (Admin)
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
export const updateAdminUser = async (req, res) => {
  try {
    const { isBlocked, role } = req.body;
    const target = await User.findById(req.params.id);

    if (!target) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const isSelf = String(target._id) === String(req.user._id);

    if (typeof isBlocked === 'boolean') {
      if (isSelf && isBlocked) {
        return res.status(400).json({
          success: false,
          message: 'You cannot block your own administrator account',
        });
      }
      if (target.role === 'admin' && !target.isBlocked && isBlocked) {
        const activeAdmins = await User.countDocuments({ role: 'admin', isBlocked: { $ne: true } });
        if (activeAdmins <= 1) {
          return res.status(400).json({
            success: false,
            message: 'Cannot block the last active administrator',
          });
        }
      }
      if (target.isBlocked !== isBlocked) {
        target.isBlocked = isBlocked;
        target.tokenVersion = (target.tokenVersion || 0) + 1;
      }
    }

    if (role !== undefined) {
      if (!['user', 'admin'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role specified',
        });
      }
      if (isSelf && role !== 'admin') {
        return res.status(400).json({
          success: false,
          message: 'You cannot demote your own administrator account',
        });
      }
      if (target.role === 'admin' && role !== 'admin') {
        const activeAdmins = await User.countDocuments({ role: 'admin', isBlocked: { $ne: true } });
        if (activeAdmins <= 1) {
          return res.status(400).json({
            success: false,
            message: 'Cannot demote the last active administrator',
          });
        }
      }
      if (target.role !== role) {
        target.role = role;
        target.tokenVersion = (target.tokenVersion || 0) + 1;
      }
    }

    await target.save();
    const safeUser = target.toObject();
    delete safeUser.password;

    return res.json({
      success: true,
      message: 'User updated successfully',
      data: safeUser,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Delete user safely while preserving order history (Admin)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteAdminUser = async (req, res) => {
  try {
    const target = await User.findById(req.params.id);

    if (!target) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (String(target._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own administrator account',
      });
    }

    if (target.role === 'admin') {
      const activeAdmins = await User.countDocuments({ role: 'admin', isBlocked: { $ne: true } });
      if (activeAdmins <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete the last active administrator',
        });
      }
    }

    // Preserve order history: ensure guestInfo has user name/email before removing user record
    await Order.updateMany(
      { user: target._id, 'guestInfo.email': { $in: [null, ''] } },
      {
        $set: {
          guestInfo: {
            fullName: target.name,
            email: target.email,
            phone: target.phone || '',
          },
        },
      }
    );

    await User.deleteOne({ _id: target._id });

    return res.json({
      success: true,
      message: 'User deleted safely (order history preserved)',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
