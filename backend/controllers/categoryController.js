import Category from '../models/Category.js';
import Product from '../models/Product.js';

const syncCategoriesFromProductsIfEmpty = async () => {
  const count = await Category.countDocuments();
  if (count > 0) return;

  const productCategories = await Product.aggregate([
    {
      $group: {
        _id: '$category',
        image: { $first: '$image' },
      },
    },
  ]);

  for (const c of productCategories) {
    if (!c._id) continue;
    await Category.create({
      name: c._id,
      image: c.image || '',
      description: `${c._id} collection`,
      isActive: true,
    }).catch(() => {});
  }
};

// @desc    Get all categories with product counts
// @route   GET /api/categories
// @access  Public
export const getCategories = async (req, res) => {
  try {
    await syncCategoriesFromProductsIfEmpty();

    const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
    const categories = await Category.find(filter).sort({ name: 1 });

    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    const data = categories.map((cat) => ({
      ...cat.toObject(),
      productCount: countMap.get(cat.name) || 0,
    }));

    return res.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Create a new category
// @route   POST /api/categories
// @access  Private/Admin
export const createCategory = async (req, res) => {
  try {
    const { name, description, image, isActive } = req.body;
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required',
      });
    }

    const exists = await Category.findOne({
      name: { $regex: `^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
      });
    }

    const category = await Category.create({
      name: name.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      image: typeof image === 'string' ? image.trim() : '',
      isActive: typeof isActive === 'boolean' ? isActive : true,
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update a category
// @route   PUT /api/categories/:id
// @access  Private/Admin
export const updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    const oldName = category.name;
    const { name, description, image, isActive } = req.body;

    if (typeof name === 'string' && name.trim()) {
      category.name = name.trim();
    }
    if (typeof description === 'string') {
      category.description = description.trim();
    }
    if (typeof image === 'string') {
      category.image = image.trim();
    }
    if (typeof isActive === 'boolean') {
      category.isActive = isActive;
    }

    const updated = await category.save();

    if (oldName !== updated.name) {
      await Product.updateMany({ category: oldName }, { $set: { category: updated.name } });
    }

    return res.json({
      success: true,
      message: 'Category updated successfully',
      data: updated,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Delete a category safely (blocks if in use unless reassignTo is given)
// @route   DELETE /api/categories/:id
// @access  Private/Admin
export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    const inUseCount = await Product.countDocuments({ category: category.name });
    const reassignTo = req.query.reassignTo || req.body?.reassignTo;

    if (inUseCount > 0) {
      if (!reassignTo || typeof reassignTo !== 'string' || !reassignTo.trim()) {
        return res.status(400).json({
          success: false,
          message: `Category "${category.name}" is used by ${inUseCount} product(s). Reassign products first or select a replacement category.`,
          inUseCount,
        });
      }

      const targetCategory = await Category.findOne({ name: reassignTo.trim() });
      if (!targetCategory || String(targetCategory._id) === String(category._id)) {
        return res.status(400).json({
          success: false,
          message: 'Valid target category is required for reassignment',
        });
      }

      await Product.updateMany(
        { category: category.name },
        { $set: { category: targetCategory.name } }
      );
    }

    await Category.deleteOne({ _id: category._id });

    return res.json({
      success: true,
      message: inUseCount > 0
        ? `Category deleted and ${inUseCount} product(s) reassigned to ${reassignTo}`
        : 'Category deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
