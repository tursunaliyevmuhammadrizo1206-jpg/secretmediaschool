import type { Subject, WeekDay } from '../types/school';

export const INITIAL_CLASSES = [
  { id: '4-a', name: '4-A', gradeLevel: 4 },
  { id: '4-d', name: '4-D', gradeLevel: 4 },
];

export const INITIAL_SUBJECTS: Subject[] = [
  { id: 'ona-tili', name: 'Ona tili', shortName: 'Ona tili', orderNumber: 1 },
  { id: 'oqish-savodxonligi', name: "O'qish savodxonligi", shortName: "O'qish", orderNumber: 2 },
  { id: 'matematika', name: 'Matematika', shortName: 'Matem.', orderNumber: 3 },
  { id: 'tabiiy-fanlar', name: 'Tabiiy fanlar', shortName: 'Tabiat', orderNumber: 4 },
  { id: 'tarbiya', name: 'Tarbiya', shortName: 'Tarbiya', orderNumber: 5 },
  { id: 'texnologiya', name: 'Texnologiya', shortName: 'Texnol.', orderNumber: 6 },
  { id: 'tasviriy-sanat', name: "Tasviriy san'at", shortName: 'T. san.', orderNumber: 7 },
  { id: 'musiqa', name: 'Musiqa', shortName: 'Musiqa', orderNumber: 8 },
  { id: 'jismoniy-tarbiya', name: 'Jismoniy tarbiya', shortName: 'Jis. tar.', orderNumber: 9 },
  { id: 'ingliz-tili', name: 'Ingliz tili', shortName: 'Ingliz', orderNumber: 10 },
  { id: 'informatika', name: 'Informatika', shortName: 'Inform.', orderNumber: 11 },
];

// 24 distinct authentic Uzbek students in 4-A
export const STUDENTS_4A: string[] = [
  'Abdullayev Azizbek',
  'Ahmadova Madinabonu',
  'Alimov Javohir',
  'Azimova Nilufar',
  'Bozorov Sardorbek',
  'Davlatova Ziyoda',
  'Ergashev Boburjon',
  'Fayzullayeva Kamola',
  'Gafurov Shohruh',
  'Hakimova Dilnoza',
  'Ismoilov Muhammadali',
  'Jo\'rayeva Sevinch',
  'Karimov Bekzod',
  'Latipova Mohinur',
  'Mamadaliyev Islombek',
  'Nazarova Farzona',
  'Oripov Dostonbek',
  'Pardayeva Shirin',
  'Qodirov Temurbek',
  'Rahimova Jasmina',
  'Saidov Ulug\'bek',
  'Toshmatova Rayhona',
  'Umarov Jasurbek',
  'Xolmatova Gulchehra',
];

// 24 completely distinct authentic Uzbek students in 4-D (no overlap with 4-A)
export const STUDENTS_4D: string[] = [
  'Abdurahmonova Sabina',
  'Akbarov Sanjarbek',
  'Baxtiyorova Nafisa',
  'Berdiyev Og\'abek',
  'Choriyeva Diyora',
  'Dilmurodov Firdavs',
  'Eshonqulova Laylo',
  'G\'aniyev Shodiyor',
  'Haydarova Marjona',
  'Ibragimov Abrorbek',
  'Jalilova Mumtoz',
  'Kamolov Humoyun',
  'Mahmudova Zilola',
  'Mirzayev Asadbek',
  'Nomozova Ruxshona',
  'Olimov Behruzbek',
  'Polatova Sarvinoz',
  'Qo\'chqorov Bunyod',
  'Ruziyeva Dinara',
  'Sattorov Mirjalol',
  'Sultonova Ozoda',
  'To\'xtayev Elbek',
  'Vohidova Nozima',
  'Yusupov Sardor',
];

// Independent default timetable template for 4-A
export const DEFAULT_SCHEDULE_4A: Record<WeekDay, string[]> = {
  dushanba: ['matematika', 'ona-tili', 'oqish-savodxonligi', 'ingliz-tili', 'jismoniy-tarbiya'],
  seshanba: ['ona-tili', 'matematika', 'tabiiy-fanlar', 'informatika', 'musiqa'],
  chorshanba: ['oqish-savodxonligi', 'matematika', 'tarbiya', 'ingliz-tili', 'tasviriy-sanat'],
  payshanba: ['matematika', 'ona-tili', 'tabiiy-fanlar', 'texnologiya', 'jismoniy-tarbiya'],
  juma: ['ona-tili', 'oqish-savodxonligi', 'matematika', 'ingliz-tili', 'informatika'],
  shanba: ['tabiiy-fanlar', 'tarbiya', 'tasviriy-sanat', 'musiqa'],
};

// Completely separate default timetable template for 4-D (different order!)
export const DEFAULT_SCHEDULE_4D: Record<WeekDay, string[]> = {
  dushanba: ['ingliz-tili', 'matematika', 'ona-tili', 'tasviriy-sanat', 'tabiiy-fanlar'],
  seshanba: ['oqish-savodxonligi', 'jismoniy-tarbiya', 'matematika', 'ona-tili', 'texnologiya'],
  chorshanba: ['matematika', 'informatika', 'ingliz-tili', 'tabiiy-fanlar', 'tarbiya'],
  payshanba: ['ona-tili', 'oqish-savodxonligi', 'musiqa', 'matematika', 'ingliz-tili'],
  juma: ['jismoniy-tarbiya', 'matematika', 'ona-tili', 'tabiiy-fanlar', 'tasviriy-sanat'],
  shanba: ['oqish-savodxonligi', 'informatika', 'tarbiya', 'musiqa'],
};
