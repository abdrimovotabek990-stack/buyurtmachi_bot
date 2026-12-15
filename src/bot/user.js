//  USER KEYBOARDS ==> idea

const userMainKeyboard = () =>
  Markup.keyboard([
    ['🛒 Buyurtma berish', '👤 Profil'],
    ['❤️ Sevimlilarim', '🛍 Savatdagilar'],
    ['📜 Buyurtmalar tarixi'],
  ]).resize();

const userProfileKeyboard = () =>
  Markup.keyboard([
    ['💳 Hisobni to\'ldirish', 'ℹ️ Ma\'lumotlarim'],
    ['🔙 Orqaga'],
  ]).resize();

const userCategoryKeyboard = () =>
  Markup.keyboard([
    ['☕ Coffee', '🍦 Muzqaymoq'],
    ['🍬 Shirinliklar'],
    ['🔙 Orqaga'],
  ]).resize();

const productNavKeyboard = () =>
  Markup.keyboard([
    ['⬅️ Oldinga', '➡️ Keyingisi'],
    ['🛒 Savatga qo\'shish', '❤️ Sevimlilarga qo\'shish'],
    ['✅ Buyurtma berish'],
    ['🔙 Orqaga'],
  ]).resize();

const favNavKeyboard = () =>
  Markup.keyboard([
    ['⬅️ Oldinga', '➡️ Keyingisi'],
    ['💔 Sevimlilardan chiqarish'],
    ['🔙 Orqaga'],
  ]).resize();

const paymentKeyboard = () =>
  Markup.keyboard([
    ['💳 Payme', '💳 Click'],
    ['💳 Uzum', '💳 Paynet'],
    ['👨‍💻 Admin orqali'],
    ['🔙 Orqaga'],
  ]).resize();

const locationKeyboard = () =>
  Markup.keyboard([
    [Markup.button.locationRequest('📍 Joylashuvni yuborish')],
    ['✏️ Manzilni yozma kiriting'],
    ['🔙 Orqaga'],
  ]).resize();

const phoneKeyboard = () =>
  Markup.keyboard([
    [Markup.button.contactRequest('📱 Raqamni yuborish')],
    ['🔙 Orqaga'],
  ]).resize();