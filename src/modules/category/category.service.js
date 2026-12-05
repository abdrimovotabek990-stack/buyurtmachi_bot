const slugify = require("slugify");
const ApiError = require("../../utils/ApiError.utils.js");
const categoryRepo = require("./category.repo.js");

// Yordamchi funksiya: create va update da bir xil slug mantiqini qayta yozmaslik uchun
const generateUniqueSlug = async (name, excludeId = null) => {
  let slug = slugify(name, { lower: true, strict: true });
  const slugExists = await categoryRepo.findBySlug(slug, excludeId);

  if (slugExists) {
    const randomNum = Math.random().toString(36).substring(2, 6);
    slug = `${slug}-${randomNum}`;
  }

  return slug;
};

const createCategoryService = async (name) => {
  const trimmedName = name.trim();

  const existingCategory = await categoryRepo.findByName(trimmedName);
  if (existingCategory) {
    throw new ApiError(409, "Allaqachon mavjud");
  }

  const slug = await generateUniqueSlug(trimmedName);

  return categoryRepo.create({ name: trimmedName, slug });
};

const updateCategoryService = async (id, name) => {
  const category = await categoryRepo.findById(id);
  if (!category) {
    throw new ApiError(404, "Kategoriya topilmadi");
  }

  const trimmedName = name.trim();

  if (trimmedName !== category.name) {
    const existingCategory = await categoryRepo.findByName(trimmedName, id);
    if (existingCategory) {
      throw new ApiError(409, "Ushbu nomdagi kategoriya oldindan mavjud");
    }
  }

  const slug = await generateUniqueSlug(trimmedName, id);

  return categoryRepo.updateById(id, { name: trimmedName, slug });
};

const deleteCategoryService = async (id) => {
  const category = await categoryRepo.findById(id);
  if (!category) {
    throw new ApiError(404, "Kategoriya topilmadi");
  }

  const productCount = await categoryRepo.countProductsByCategory(id);
  if (productCount > 0) {
    throw new ApiError(
      400,
      "Bu kategoriyada mahsulotlar mavjud bo'lganligi sababli uni o'chirish mumkin emas"
    );
  }

  return categoryRepo.deleteById(id);
};

const getAllCategoriesService = async () => {
  return categoryRepo.findAll();
};

const getOneCategoryService = async (id) => {
  const category = await categoryRepo.findById(id);
  if (!category) {
    throw new ApiError(404, "Kategoriya topilmadi");
  }

  return category;
};

module.exports = {
  createCategoryService,
  updateCategoryService,
  deleteCategoryService,
  getAllCategoriesService,
  getOneCategoryService,
};