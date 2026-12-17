admin qo'shish uchun

node src/seeds/admin.seed.js



bot.js        # Botni ishga tushirish va barcha listenerlarni ulash

keyboards.js  # User va Courier uchun barcha reply/inline tugmalar

start.js      # Foydalanuvchi qadamlari (ism kiritish, lokatsiya kutish va h.k.)

auth.js       # /start va kontakt orqali rol aniqlash (User vs Courier)

admin.js      # /panel deb yuborish orqali admin panelga kiradi va adminga 
                [dashboard][kanal] resize bo'lib tugmalar chiqadi. dashboardda barcha buyurtmalar tarixi(soni(oylik, yillik)) va barcha tushgan summalarni chiqarib beradi
                📊 Bot statistikasi:
                👥 Barcha userlar: n ta
                🟢 So'nggi 24 soatda faol: n ta
                🆕 Bugun qo'shilganlar: n ta
                🚫 Bloklangan userlar: n ta
                🍴 umumiy buyurtmalar soni: n ta
                🍽️ bugungi buyurtmalar soni: n ta
                🫗 bekor qilingan buyurtmalar soni: n ta
                🚖 yetkazilgan buyurtmalar soni: n ta

                [kanal] ulashda esa admin kanal ulaydi va bu kanalga 
                user bergan buyurtmalar va yetkazilgan buyurtmalar yozilib turadi bot tomonidan yoziladi hammasi kanalga.
                


user.js        # Mijoz menyusi: Katalog, Savat, Buyurtma berish, Tarix, Profil
                user pul to'lagandan keyin barcha malumotlarni kiritgan bo'lsa bot bekor courierga buyurtmalarni birlashtiradi va courierga ham xabar yuboradi va holatlarni eslatrib turadi.

courier.js     # Dastavkachi menyusi: Biriktirilgan buyurtmalar, Yo'lda / Yetkazildi

notify.js      # Admin uchun kanalga xabar yuboradi, 
                userlar va courierlar esa botni o'ziga xabar yuboradi yani Buyurtma holatlarini 

