const Product = require("../../models/product.model.js");

const findById = (id) => {
  return Product.findById(id).populate("category", "name slug");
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
  }).populate("category", "name slug");
};

const deleteById = (id) => {
  return Product.findByIdAndDelete(id);
};

const findAll = () => {
  return Product.find().sort({ created: -1 });
};


module.exports = {
  findById,
  findBySlug,
  create,
  updateById,
  deleteById,
  findAll,
};