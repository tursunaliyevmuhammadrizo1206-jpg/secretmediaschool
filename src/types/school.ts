export type UserRole = 'direktor' | 'oqituvchi';

export type AttendanceStatus = 'keldi' | 'kelmadi' | 'kech_qoldi' | 'sababli';

export type WeekDay =
  | 'dushanba'
  | 'seshanba'
  | 'chorshanba'
  | 'payshanba'
  | 'juma'
  | 'shanba';

export type SectionKey =
  | 'home'
  | 'jurnal'
  | 'vazifa'
  | 'jadval'
  | 'statistika'
  | 'elonlar'
  | 'panel';

export type MediaType = 'none' | 'image' | 'video';

export interface UserProfile {
  uid: string;
  login: string;
  email: string;
  fullName: string;
  role: UserRole;
  assignedClassId?: string;
  assignedSubjects: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolClass {
  id: string;
  name: string;
  gradeLevel: number;
  homeroomTeacherId?: string;
  homeroomTeacherName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  classId: string;
  fullName: string;
  orderNumber: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  orderNumber: number;
}

export interface Grade {
  id: string;
  classId: string;
  studentId: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  value: number; // 2..5
  note?: string;
  authorId: string;
  authorName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentComment {
  id: string;
  classId: string;
  studentId: string;
  text: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Homework {
  id: string;
  classId: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  topic: string;
  description: string;
  authorId: string;
  authorName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  note?: string;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ScheduleSlot {
  id: string;
  classId: string;
  day: WeekDay;
  lessonNumber: number; // 1..8
  subjectId: string;
  subjectName: string;
  teacherId?: string;
  teacherName: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  updatedAt?: unknown;
  updatedBy: string;
}

export interface Announcement {
  id: string;
  title?: string;
  body: string;
  mediaUrl?: string;
  mediaType: MediaType;
  mediaStoragePath?: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MenuItemConfig {
  key: Exclude<SectionKey, 'home' | 'panel'>;
  label: string;
  enabled: boolean;
  order: number;
}

export interface LessonTimeSlot {
  lessonNumber: number;
  startTime: string;
  endTime: string;
}

export const FIELD_LIMITS = {
  loginMin: 3,
  loginMax: 64,
  fullNameMin: 2,
  fullNameMax: 120,
  classNameMax: 40,
  studentNameMin: 3,
  studentNameMax: 120,
  gradeNoteMax: 300,
  commentMin: 2,
  commentMax: 600,
  homeworkTopicMin: 2,
  homeworkTopicMax: 160,
  homeworkDescMin: 2,
  homeworkDescMax: 1200,
  attendanceNoteMax: 240,
  announcementTitleMax: 140,
  announcementBodyMax: 3000,
  maxMenuItems: 10,
  maxLessonSlots: 10,
  maxAssignedSubjects: 15,
} as const;

export const INTERNAL_EMAIL_DOMAIN = 'secretmediaschool.local';
export const BOOTSTRAP_DIRECTOR_LOGIN = 'direktor_login';
export const BOOTSTRAP_DIRECTOR_PASSWORD = 'direktor_parol';

export const WEEK_DAYS: { key: WeekDay; label: string; short: string }[] = [
  { key: 'dushanba', label: 'Dushanba', short: 'Du' },
  { key: 'seshanba', label: 'Seshanba', short: 'Se' },
  { key: 'chorshanba', label: 'Chorshanba', short: 'Ch' },
  { key: 'payshanba', label: 'Payshanba', short: 'Pa' },
  { key: 'juma', label: 'Juma', short: 'Ju' },
  { key: 'shanba', label: 'Shanba', short: 'Sh' },
];

export const ATTENDANCE_META: Record<
  AttendanceStatus,
  { label: string; short: string; color: string; bg: string; border: string }
> = {
  keldi: {
    label: 'Keldi',
    short: 'K',
    color: 'text-emerald-800',
    bg: 'bg-emerald-50',
    border: 'border-emerald-300',
  },
  kelmadi: {
    label: 'Kelmadi',
    short: 'Y',
    color: 'text-red-800',
    bg: 'bg-red-50',
    border: 'border-red-300',
  },
  kech_qoldi: {
    label: 'Kech qoldi',
    short: 'Kq',
    color: 'text-amber-800',
    bg: 'bg-amber-50',
    border: 'border-amber-300',
  },
  sababli: {
    label: 'Sababli',
    short: 'S',
    color: 'text-sky-800',
    bg: 'bg-sky-50',
    border: 'border-sky-300',
  },
};

export const DEFAULT_MENU_ITEMS: MenuItemConfig[] = [
  { key: 'jurnal', label: 'Jurnal', enabled: true, order: 1 },
  { key: 'vazifa', label: 'Uyga vazifa', enabled: true, order: 2 },
  { key: 'jadval', label: 'Dars jadvali', enabled: true, order: 3 },
  { key: 'statistika', label: 'Davomat va statistika', enabled: true, order: 4 },
  { key: 'elonlar', label: "E'lonlar", enabled: true, order: 5 },
];

export const DEFAULT_LESSON_TIMES: LessonTimeSlot[] = [
  { lessonNumber: 1, startTime: '08:30', endTime: '09:15' },
  { lessonNumber: 2, startTime: '09:25', endTime: '10:10' },
  { lessonNumber: 3, startTime: '10:25', endTime: '11:10' },
  { lessonNumber: 4, startTime: '11:20', endTime: '12:05' },
  { lessonNumber: 5, startTime: '12:15', endTime: '13:00' },
  { lessonNumber: 6, startTime: '13:10', endTime: '13:55' },
];
