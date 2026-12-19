# SecretMediaSchool: Google AI Studio (Build) uchun prompt

Quyidagi matnni to'liq nusxalab, AI Studio > Build bo'limiga qo'ying.

---

SecretMediaSchool nomli maktab saytini to'liq ishlaydigan ilova qilib yarat.

TEXNOLOGIYA:
- React + Tailwind CSS + Framer Motion (animatsiya)
- Backend: Firebase (Authentication, Firestore, Storage). Hammasi bepul rejada ishlasin.
- Firestore Security Rules va Storage Rules to'liq yozilsin. Ruxsatlar faqat interfeysda emas, qoidalarda ham tekshirilsin.
- Kodni ishlaydigan holda ber, oxirida Firebase sozlash qadamlarini qisqa yoz.

UMUMIY QOIDALAR:
- Sayt tili: o'zbek (lotin)
- Butun sayt YANGI YIL dizaynida: yog'ayotgan qor, archa, girlyandalar, qizil, yashil, oq va oltin ranglar
- Animatsiyasiz bo'lim qolmasin: sahifa o'tishi, kartalar, tugmalar, ro'yxatlar, modal oynalar
- Telefonga to'liq moslashgan (mobile-first)
- Namuna, lorem ipsum va soxta ma'lumot bo'lmasin

BOSH SAHIFA:
- Tepada kichik jonli soat (soniyalar yurib turadi)
- Tagida oy, yil, sana va hafta kuni (o'zbekcha)
- Pastda bo'limlar: Jurnal, Uyga vazifa, Dars jadvali, Davomat va statistika, E'lonlar

SINFLAR VA O'QUVCHILAR:
- Sinflar: 4-A va 4-D
- Har sinfda 24 tadan o'quvchi. Ism-familiyalari o'zbekcha va hammasi bir-biridan boshqa-boshqa. Ularni boshlang'ich ma'lumot sifatida bazaga qo'sh.
- Fanlar (O'zbekiston boshlang'ich maktabi): Ona tili, O'qish savodxonligi, Matematika, Tabiiy fanlar, Tarbiya, Texnologiya, Tasviriy san'at, Musiqa, Jismoniy tarbiya, Ingliz tili, Informatika

HAMMA KO'RA OLADIGAN BO'LIMLAR (kirmasdan):
- Jurnal: sinf va fan tanlanadi, o'quvchilar baholari sana bo'yicha jadvalda ko'rinadi
- Uyga vazifa va mavzular: sinf va fan bo'yicha
- Dars jadvali: hafta kuni, dars raqami, fan, dars vaqti va darsni o'tadigan o'qituvchi. Har sinfning jadvali ALOHIDA va MUSTAQIL (biri o'zgarsa ikkinchisiga ta'sir qilmasin, parallel bo'lmasin).
- Davomat va statistika: animatsiyali grafiklar (sinf davomati foizi, o'quvchi va fan bo'yicha o'rtacha baho, eng yaxshi o'quvchilar). Bazadan real hisoblansin.
- E'lonlar: kartada tepada muallif ismi va roli, keyin matn, rasm va video (rasm uchun lightbox, video uchun player)

KIRISH:
- Direktor va o'qituvchi login + parol orqali kiradi. Login ichki email ko'rinishiga aylantirilsin (masalan login@secretmediaschool.local), Firebase Auth ishlatilsin.
- Rollar alohida saqlansin (users kolleksiyasida role: "direktor" yoki "oqituvchi") va Security Rules shu rolga qarab ruxsat bersin.
- Birinchi direktor: login "direktor_login", parol "direktor_parol". Birinchi ishga tushishda bir marta avtomatik yaratilsin.

O'QITUVCHI PANELI:
- E'lon joylash (galereyadan rasm va video yuklash, matn)
- Baho qo'yish, tahrirlash, o'chirish
- Fikr (izoh) yozish
- Sinfga bola qo'shish, tahrirlash, o'chirish
- Davomat belgilash (Keldi / Kelmadi / Kech qoldi / Sababli)
- Faqat o'z sinfining dars jadvalini o'zgartirish

DIREKTOR PANELI (o'qituvchining hamma imkoniyati ustiga):
- O'qituvchi qo'shish, tahrirlash, o'chirish va ular uchun login-parol yaratish. Direktor yangi o'qituvchi yaratganda o'zi akkauntdan chiqib ketmasligi uchun ikkinchi Firebase app nusxasi (secondary auth) ishlatilsin. Yaratilgan o'qituvchi darhol kira olsin va 100% ishlasin.
- O'qituvchiga fan belgilash
- Barcha sinflar dars jadvalini sozlash va dars vaqtlarini o'zgartirish
- Sinfni qo'shish, tahrirlash, o'chirish
- Menyu bo'limlarini sozlash (nomi, yoqish/o'chirish, tartibi)
- Hamma sinfda baho, davomat, fikr, e'lon, bola qo'shish/tahrirlash/o'chirish

E'LON QOIDASI:
- E'lonni faqat direktor va o'qituvchi joylaydi
- O'qituvchi o'z e'lonini tahrirlaydi/o'chiradi, direktor hammasini
- Rasm/video Firebase Storage'da (hamma o'qiydi, faqat direktor va o'qituvchi yozadi)

OXIRIDA:
- Security Rules'ni tekshir va xatolarni tuzat
- O'qituvchi yaratib, login qilib ko'rish bo'yicha test qadamlarini yoz

---

## Eslatmalar

- "24 tadan o'qituvchi" deb yozilgan joy "24 tadan o'quvchi" deb olindi. O'qituvchilarni direktor panelidan o'zi qo'shadi.
- Direktor paroli ochiq yozilgan. Sayt ishga tushgach, uni almashtiring.
- Agar AI Studio bir javobda hammasini sig'dira olmasa, "davom et" deb yozing.
