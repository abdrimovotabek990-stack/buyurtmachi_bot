const Product = require("../../models/product.model.js");

const findById = (id) => {
  return Product.findById(id).populate("category", "name");
};

const findBySlug = (slug, excludeId = null) => {
  const query = excludeId ? { slug, _id: { $ne: excludeId } } : { slug };
  return Product.findOne(query);
};

const create = (data) => {
  return Product.create(data);
};

const updateById = (id, data) => {
  return Product.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).populate("category", "name");
};

const deleteById = (id) => {
  return Product.findByIdAndDelete(id);
};

const findAll = (filter = {}) => {
  return Product.find(filter)
    .populate("category", "name")
    .sort({ createdAt: -1 });
};

const findBySearch = (searchTerm) => {
  const regex = new RegExp(searchTerm, "i");
  return Product.find({
    $or: [{ title: regex }, { description: regex }],
  })
    .populate("category", "name")
    .sort({ createdAt: -1 });
};

module.exports = {
  findById,
  findBySlug,
  create,
  updateById,
  deleteById,
  findAll,
  findBySearch,
};