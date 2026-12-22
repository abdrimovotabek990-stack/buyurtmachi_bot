const Category = require("../../models/categories.model.js");
const productModel = require("../../models/product.model.js");

const findById = (id) => {
  return Category.findById(id);
};

// excludeId berilsa (update paytida), o'sha id dan tashqari qidiradi
const findByName = (name, excludeId = null) => {
  const query = excludeId ? { name, _id: { $ne: excludeId } } : { name };
  return Category.findOne(query);
};

const findBySlug = (slug, excludeId = null) => {
  const query = excludeId ? { slug, _id: { $ne: excludeId } } : { slug };
  return Category.findOne(query);
};

const create = (data) => {
  return Category.create(data);
};

const updateById = (id, data) => {
  return Category.findByIdAndUpdate(id, data, { new: true });
};

const deleteById = (id) => {
  return Category.findByIdAndDelete(id);
};

const findAll = () => {
  return Category.find().sort({ createdAt: -1 });
};

const countProductsByCategory = (categoryId) => {
  return productModel.countDocuments({ category: categoryId });
};

module.exports = {
  findById,
  findByName,
  findBySlug,
  create,
  updateById,
  deleteById,
  findAll,
  countProductsByCategory,
};