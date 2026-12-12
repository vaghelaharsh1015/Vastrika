import Product from '../models/Product.js';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ALLOWED_PRODUCT_FIELDS = [
  'customId',
  'name',
  'category',
  'subCategory',
  'price',
  'originalPrice',
  'discount',
  'image',
  'gallery',
  'description',
  'fabric',
  'craft',
  'occasion',
  'care',
  'dispatchTime',
  'inStock',
  'isActive',
  'stockQuantity',
  'isFeatured',
  'isNewArrival',
  'isBestSeller',
  'isTrending',
  'sizes',
  'colors',
  'tags',
];

const pickProductFields = (body) => {
  const payload = {};
  for (const key of ALLOWED_PRODUCT_FIELDS) {
    if (body[key] !== undefined) {
      payload[key] = body[key];
    }
  }
  return payload;
};

const findProductByIdentifier = async (id) => {
  if (id.match(/^[0-9a-fA-F]{24}$/)) {
    const byId = await Product.findById(id);
    if (byId) return byId;
  }
  return Product.findOne({ customId: id });
};

// @desc    Fetch all products with filtering, search & pagination
// @route   GET /api/products
// @access  Public
export const getProducts = async (req, res) => {
  try {
    const pageSize = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const page = Math.max(1, Number(req.query.page) || 1);

    const andConditions = [];

    // 1. Keyword search (Name, Description, Tags, Fabric, Category, SubCategory)
    if (typeof req.query.keyword === 'string' && req.query.keyword.trim()) {
      const safeKeyword = escapeRegex(req.query.keyword.trim());
      andConditions.push({
        $or: [
          { name: { $regex: safeKeyword, $options: 'i' } },
          { description: { $regex: safeKeyword, $options: 'i' } },
          { tags: { $regex: safeKeyword, $options: 'i' } },
          { fabric: { $regex: safeKeyword, $options: 'i' } },
          { category: { $regex: safeKeyword, $options: 'i' } },
          { subCategory: { $regex: safeKeyword, $options: 'i' } },
        ],
      });
    }

    // 2. Category filter
    if (typeof req.query.category === 'string' && req.query.category.trim() && req.query.category.toLowerCase() !== 'all') {
      const catRegex = new RegExp(`^${escapeRegex(req.query.category.trim())}$`, 'i');
      andConditions.push({
        $or: [{ category: catRegex }, { subCategory: catRegex }],
      });
    }

    const query = andConditions.length > 0 ? { $and: andConditions } : {};

    // 3. Price filter
    if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
      query.price = {};
      if (req.query.minPrice !== undefined && req.query.minPrice !== '') {
        const minP = Number(req.query.minPrice);
        if (!Number.isNaN(minP)) query.price.$gte = minP;
      }
      if (req.query.maxPrice !== undefined && req.query.maxPrice !== '') {
        const maxP = Number(req.query.maxPrice);
        if (!Number.isNaN(maxP) && Number.isFinite(maxP)) query.price.$lte = maxP;
      }
      if (Object.keys(query.price).length === 0) delete query.price;
    }

    // 4. Size filter
    if (typeof req.query.size === 'string' && req.query.size.trim() && req.query.size.toLowerCase() !== 'all') {
      query.sizes = req.query.size.trim();
    }

    // 5. Badges / Flags
    if (req.query.isFeatured === 'true') query.isFeatured = true;
    if (req.query.isNewArrival === 'true') query.isNewArrival = true;
    if (req.query.isBestSeller === 'true') query.isBestSeller = true;
    if (req.query.isTrending === 'true') query.isTrending = true;

    // 6. In stock & active filters
    if (req.query.inStock === 'true') query.inStock = true;
    if (req.query.includeInactive !== 'true') {
      query.isActive = { $ne: false };
    }
    if (req.query.stockStatus === 'low') {
      query.stockQuantity = { $gt: 0, $lte: 5 };
    } else if (req.query.stockStatus === 'out') {
      andConditions.push({ $or: [{ stockQuantity: { $lte: 0 } }, { inStock: false }] });
      query.$and = andConditions;
    }

    // 7. Sorting
    let sortOption = { createdAt: -1 };
    if (req.query.sortBy) {
      switch (req.query.sortBy) {
        case 'price-asc':
        case 'price-low':
        case 'low-to-high':
          sortOption = { price: 1 };
          break;
        case 'price-desc':
        case 'price-high':
        case 'high-to-low':
          sortOption = { price: -1 };
          break;
        case 'rating':
        case 'highest-rated':
          sortOption = { rating: -1 };
          break;
        case 'discount':
        case 'highest-discount':
          sortOption = { discount: -1 };
          break;
        case 'bestseller':
        case 'popular':
          sortOption = { isBestSeller: -1, reviewCount: -1, rating: -1 };
          break;
        case 'featured':
          sortOption = { isFeatured: -1, createdAt: -1 };
          break;
        case 'newest':
        default:
          sortOption = { isNewArrival: -1, createdAt: -1 };
          break;
      }
    }

    const count = await Product.countDocuments(query);
    const products = await Product.find(query)
      .sort(sortOption)
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    res.json({
      success: true,
      data: products,
      pagination: {
        page,
        pages: Math.max(1, Math.ceil(count / pageSize)),
        total: count,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Error fetching products',
    });
  }
};

// @desc    Fetch single product by ID or customId
// @route   GET /api/products/:id
// @access  Public
export const getProductById = async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.params.id);

    if (product) {
      return res.json({
        success: true,
        data: product,
      });
    }
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get product categories summary
// @route   GET /api/products/categories/summary
// @access  Public
export const getCategoriesSummary = async (req, res) => {
  try {
    const categories = await Product.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          minPrice: { $min: '$price' },
          image: { $first: '$image' },
        },
      },
      {
        $project: {
          name: '$_id',
          count: 1,
          minPrice: 1,
          image: 1,
          _id: 0,
        },
      },
    ]);

    res.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Create a new product
// @route   POST /api/products
// @access  Private/Admin
export const createProduct = async (req, res) => {
  try {
    const payload = pickProductFields(req.body);
    const product = new Product(payload);
    const createdProduct = await product.save();
    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: createdProduct,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || 'Invalid product payload',
    });
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
export const updateProduct = async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found to update',
      });
    }

    const updates = pickProductFields(req.body);
    if (updates.price !== undefined && Number(updates.price) < 0) {
      return res.status(400).json({ success: false, message: 'Price cannot be negative' });
    }
    if (updates.stockQuantity !== undefined && Number(updates.stockQuantity) < 0) {
      return res.status(400).json({ success: false, message: 'Stock quantity cannot be negative' });
    }
    Object.assign(product, updates);
    if (product.stockQuantity !== undefined) {
      product.inStock = product.stockQuantity > 0;
    }

    const updatedProduct = await product.save();

    return res.json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
export const deleteProduct = async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found to delete',
      });
    }

    await Product.deleteOne({ _id: product._id });
    return res.json({
      success: true,
      message: 'Product removed successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update product stock quantity (Admin)
// @route   PATCH /api/products/:id/stock
// @access  Private/Admin
export const updateProductStock = async (req, res) => {
  try {
    const qty = Number(req.body.stockQuantity);
    if (Number.isNaN(qty) || qty < 0 || !Number.isInteger(qty)) {
      return res.status(400).json({
        success: false,
        message: 'Stock quantity must be a non-negative integer',
      });
    }

    const product = await findProductByIdentifier(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    product.stockQuantity = qty;
    product.inStock = qty > 0;
    const updated = await product.save();

    return res.json({
      success: true,
      message: 'Stock updated successfully',
      data: updated,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Create new review for a product
// @route   POST /api/products/:id/reviews
// @access  Private
export const createProductReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5',
      });
    }

    if (typeof comment !== 'string' || !comment.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a review comment',
      });
    }

    const product = await findProductByIdentifier(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const alreadyReviewed = product.reviews.some(
      (r) => r.user && r.user.toString() === req.user._id.toString()
    );
    if (alreadyReviewed) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this product',
      });
    }

    const review = {
      name: req.user.name,
      rating: numericRating,
      comment: comment.trim(),
      user: req.user._id,
    };

    product.reviews.push(review);
    product.reviewCount = product.reviews.length;
    product.rating = Number(
      (
        product.reviews.reduce((acc, item) => item.rating + acc, 0) /
        product.reviews.length
      ).toFixed(1)
    );

    await product.save();
    return res.status(201).json({
      success: true,
      message: 'Review added successfully',
      data: product,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
