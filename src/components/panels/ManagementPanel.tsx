import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  GraduationCap,
  School,
  Clock,
  SlidersHorizontal,
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  db,
  createTeacherAuthAccount,
  handleFirestoreError,
  loginToEmail,
  sanitizeId,
  OperationType,
} from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Modal } from '../ui/Modal';
import {
  FIELD_LIMITS,
  type LessonTimeSlot,
  type MenuItemConfig,
  type SchoolClass,
  type Student,
  type Subject,
  type UserProfile,
} from '../../types/school';

interface ManagementPanelProps {
  classes: SchoolClass[];
  subjects: Subject[];
  students: Student[];
  teachers: UserProfile[];
  menuItems: MenuItemConfig[];
  lessonTimes: LessonTimeSlot[];
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
  onRefreshTeachers: () => Promise<void>;
}

type PanelTab = 'students' | 'teachers' | 'classes' | 'times' | 'menu';

export function ManagementPanel({
  classes,
  subjects,
  students,
  teachers,
  menuItems,
  lessonTimes,
  onNotify,
  onRefreshTeachers,
}: ManagementPanelProps) {
  const { profile, isDirector } = useAuth();
  const [activeTab, setActiveTab] = useState<PanelTab>('students');
  const [filterClassId, setFilterClassId] = useState<string>(
    profile?.assignedClassId || classes[0]?.id || ''
  );

  // Student modal state
  const [studentModal, setStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentName, setStudentName] = useState('');
  const [studentClassId, setStudentClassId] = useState('');
  const [studentOrder, setStudentOrder] = useState(1);

  // Teacher modal state (Director only)
  const [teacherModal, setTeacherModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<UserProfile | null>(null);
  const [tFullName, setTFullName] = useState('');
  const [tLogin, setTLogin] = useState('');
  const [tPassword, setTPassword] = useState('');
  const [tShowPass, setTShowPass] = useState(false);
  const [tClassId, setTClassId] = useState('');
  const [tSubjects, setTSubjects] = useState<string[]>([]);

  // Class modal state (Director only)
  const [classModal, setClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [cName, setCName] = useState('');
  const [cGrade, setCGrade] = useState(4);
  const [cTeacherId, setCTeacherId] = useState('');

  // Menu & lesson times drafts
  const [menuDraft, setMenuDraft] = useState<MenuItemConfig[]>(menuItems);
  const [timesDraft, setTimesDraft] = useState<LessonTimeSlot[]>(lessonTimes);
  const [saving, setSaving] = useState(false);

  const effectiveClassId = isDirector
    ? classes.some((c) => c.id === filterClassId)
      ? filterClassId
      : classes[0]?.id || ''
    : profile?.assignedClassId || '';

  const filteredStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === effectiveClassId)
        .sort((a, b) => a.orderNumber - b.orderNumber || a.fullName.localeCompare(b.fullName)),
    [students, effectiveClassId]
  );

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s.name])),
    [subjects]
  );
  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c.name])),
    [classes]
  );

  const tabs: { key: PanelTab; label: string; icon: typeof Users; directorOnly?: boolean }[] = [
    { key: 'students', label: "O'quvchilar", icon: GraduationCap },
    { key: 'teachers', label: "O'qituvchilar", icon: Users, directorOnly: true },
    { key: 'classes', label: 'Sinflar', icon: School, directorOnly: true },
    { key: 'times', label: 'Dars vaqtlari', icon: Clock, directorOnly: true },
    { key: 'menu', label: 'Menyu', icon: SlidersHorizontal, directorOnly: true },
  ];

  const visibleTabs = tabs.filter((t) => !t.directorOnly || isDirector);

  // ---- Student CRUD ----
  const openAddStudent = () => {
    setEditingStudent(null);
    setStudentName('');
    setStudentClassId(effectiveClassId);
    setStudentOrder(filteredStudents.length + 1);
    setStudentModal(true);
  };

  const openEditStudent = (st: Student) => {
    setEditingStudent(st);
    setStudentName(st.fullName);
    setStudentClassId(st.classId);
    setStudentOrder(st.orderNumber);
    setStudentModal(true);
  };

  const handleSaveStudent = async (e: FormEvent) => {
    e.preventDefault();
    if (!studentClassId) return;
    setSaving(true);
    try {
      const fullName = studentName.trim().slice(0, FIELD_LIMITS.studentNameMax);
      if (editingStudent) {
        const payload: Record<string, unknown> = {
          fullName,
          orderNumber: Number(studentOrder),
          updatedAt: serverTimestamp(),
        };
        if (isDirector) payload.classId = studentClassId;
        await updateDoc(doc(db, 'students', editingStudent.id), payload);
        onNotify("O'quvchi ma'lumoti yangilandi.");
      } else {
        const id = doc(collection(db, 'students')).id;
        await setDoc(doc(db, 'students', id), {
          id,
          classId: studentClassId,
          fullName,
          orderNumber: Number(studentOrder),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify("O'quvchi sinfga qo'shildi.");
      }
      setStudentModal(false);
    } catch (error) {
      onNotify("O'quvchini saqlashda xatolik.", 'error');
      handleFirestoreError(error, OperationType.WRITE, 'students');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStudent = async (st: Student) => {
    try {
      await deleteDoc(doc(db, 'students', st.id));
      onNotify(`${st.fullName} o'chirildi.`);
    } catch (error) {
      onNotify("O'quvchini o'chirishda xatolik.", 'error');
      handleFirestoreError(error, OperationType.DELETE, `students/${st.id}`);
    }
  };

  // ---- Teacher CRUD (Director only, uses Secondary Auth App) ----
  const openAddTeacher = () => {
    setEditingTeacher(null);
    setTFullName('');
    setTLogin('');
    setTPassword('');
    setTClassId('');
    setTSubjects([]);
    setTeacherModal(true);
  };

  const openEditTeacher = (t: UserProfile) => {
    setEditingTeacher(t);
    setTFullName(t.fullName);
    setTLogin(t.login);
    setTPassword('');
    setTClassId(t.assignedClassId || '');
    setTSubjects(t.assignedSubjects || []);
    setTeacherModal(true);
  };

  const toggleTeacherSubject = (subId: string) => {
    setTSubjects((prev) =>
      prev.includes(subId) ? prev.filter((id) => id !== subId) : [...prev, subId]
    );
  };

  const handleSaveTeacher = async (e: FormEvent) => {
    e.preventDefault();
    if (!isDirector) return;
    setSaving(true);
    try {
      const fullName = tFullName.trim().slice(0, FIELD_LIMITS.fullNameMax);
      const cleanLogin = tLogin.trim().toLowerCase();
      if (editingTeacher) {
        await updateDoc(doc(db, 'users', editingTeacher.uid), {
          fullName,
          login: cleanLogin,
          email: loginToEmail(cleanLogin),
          assignedClassId: tClassId,
          assignedSubjects: tSubjects.slice(0, FIELD_LIMITS.maxAssignedSubjects),
          updatedAt: serverTimestamp(),
        });
        onNotify("O'qituvchi ma'lumotlari yangilandi.");
      } else {
        if (!/^[a-zA-Z0-9._-]+$/.test(cleanLogin) || cleanLogin.length < 3) {
          onNotify("Login faqat lotin harflari, raqamlar va ._- dan iborat bo'lsin.", 'error');
          setSaving(false);
          return;
        }
        if (tPassword.length < 6) {
          onNotify("Parol kamida 6 ta belgidan iborat bo'lishi kerak.", 'error');
          setSaving(false);
          return;
        }
        // Secondary Firebase Auth keeps the Director signed in!
        const { uid, email } = await createTeacherAuthAccount(cleanLogin, tPassword);
        await setDoc(doc(db, 'users', uid), {
          uid,
          login: cleanLogin,
          email,
          fullName,
          role: 'oqituvchi',
          assignedClassId: tClassId,
          assignedSubjects: tSubjects.slice(0, FIELD_LIMITS.maxAssignedSubjects),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify(`${fullName} muvaffaqiyatli yaratildi! Endi "${cleanLogin}" logini bilan kirishi mumkin.`);
      }
      await onRefreshTeachers();
      setTeacherModal(false);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/email-already-in-use') {
        onNotify("Bu login allaqachon ishlatilgan.", 'error');
      } else if (code === 'auth/operation-not-allowed') {
        onNotify("Firebase Console'da Email/Password kirish usulini yoqing.", 'error');
      } else {
        onNotify("O'qituvchini saqlashda xatolik yuz berdi.", 'error');
      }
      console.error('Teacher save error:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTeacher = async (t: UserProfile) => {
    if (!isDirector) return;
    try {
      await deleteDoc(doc(db, 'users', t.uid));
      await onRefreshTeachers();
      onNotify(`${t.fullName} tizimdan o'chirildi (kirish huquqi bekor qilindi).`);
    } catch (error) {
      onNotify("O'qituvchini o'chirishda xatolik.", 'error');
      handleFirestoreError(error, OperationType.DELETE, `users/${t.uid}`);
    }
  };

  // ---- Class CRUD (Director only) ----
  const openAddClass = () => {
    setEditingClass(null);
    setCName('');
    setCGrade(4);
    setCTeacherId('');
    setClassModal(true);
  };

  const openEditClass = (cls: SchoolClass) => {
    setEditingClass(cls);
    setCName(cls.name);
    setCGrade(cls.gradeLevel);
    setCTeacherId(cls.homeroomTeacherId || '');
    setClassModal(true);
  };

  const handleSaveClass = async (e: FormEvent) => {
    e.preventDefault();
    if (!isDirector) return;
    setSaving(true);
    try {
      const name = cName.trim().slice(0, FIELD_LIMITS.classNameMax);
      const homeroomTeacher = teachers.find((t) => t.uid === cTeacherId);
      if (editingClass) {
        await updateDoc(doc(db, 'classes', editingClass.id), {
          name,
          gradeLevel: Number(cGrade),
          homeroomTeacherId: homeroomTeacher?.uid || '',
          homeroomTeacherName: homeroomTeacher?.fullName || '',
          updatedAt: serverTimestamp(),
        });
        onNotify(`${name} sinfi yangilandi.`);
      } else {
        const id = sanitizeId(name) || doc(collection(db, 'classes')).id;
        await setDoc(doc(db, 'classes', id), {
          id,
          name,
          gradeLevel: Number(cGrade),
          homeroomTeacherId: homeroomTeacher?.uid || '',
          homeroomTeacherName: homeroomTeacher?.fullName || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify(`${name} sinfi qo'shildi.`);
      }
      setClassModal(false);
    } catch (error) {
      onNotify("Sinfni saqlashda xatolik.", 'error');
      handleFirestoreError(error, OperationType.WRITE, 'classes');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClass = async (cls: SchoolClass) => {
    if (!isDirector) return;
    try {
      await deleteDoc(doc(db, 'classes', cls.id));
      onNotify(`${cls.name} sinfi o'chirildi.`);
    } catch (error) {
      onNotify("Sinfni o'chirishda xatolik.", 'error');
      handleFirestoreError(error, OperationType.DELETE, `classes/${cls.id}`);
    }
  };

  // ---- Lesson Times (Director only) ----
  const handleSaveTimes = async () => {
    if (!isDirector) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'lessonTimes'), {
        id: 'lessonTimes',
        slots: timesDraft,
        updatedAt: serverTimestamp(),
      });
      onNotify("Dars vaqtlari saqlandi.");
    } catch (error) {
      onNotify("Dars vaqtlarini saqlashda xatolik.", 'error');
      handleFirestoreError(error, OperationType.WRITE, 'settings/lessonTimes');
    } finally {
      setSaving(false);
    }
  };

  // ---- Menu Settings (Director only) ----
  const moveMenuItem = (idx: number, dir: -1 | 1) => {
    const sorted = [...menuDraft].sort((a, b) => a.order - b.order);
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    const temp = sorted[idx];
    sorted[idx] = sorted[target];
    sorted[target] = temp;
    setMenuDraft(sorted.map((item, i) => ({ ...item, order: i + 1 })));
  };

  const handleSaveMenu = async () => {
    if (!isDirector) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'menu'), {
        id: 'menu',
        items: menuDraft.map((m, i) => ({
          ...m,
          label: m.label.trim() || m.key,
          order: i + 1,
        })),
        updatedAt: serverTimestamp(),
      });
      onNotify("Menyu sozlamalari saqlandi.");
    } catch (error) {
      onNotify("Menyuni saqlashda xatolik.", 'error');
      handleFirestoreError(error, OperationType.WRITE, 'settings/menu');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5 pb-8"
    >
      <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-xl border border-[#d4a017]/20 space-y-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0f3d2c]">
            {isDirector ? 'Direktor paneli' : "O'qituvchi paneli"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {profile?.fullName} · {isDirector ? "To'liq maktab boshqaruvi" : `Biriktirilgan sinf: ${classMap.get(profile?.assignedClassId || '') || 'Biriktirilmagan'}`}
          </p>
        </div>

        {/* Panel Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  if (tab.key === 'menu') setMenuDraft(menuItems);
                  if (tab.key === 'times') setTimesDraft(lessonTimes);
                }}
                className={`whitespace-nowrap shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-[#0f3d2c] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB: Students */}
        {activeTab === 'students' && (
          <div className="space-y-4">
            {!isDirector && !profile?.assignedClassId ? (
              <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                Sizga hali sinf biriktirilmagan. Direktor panelidan sinf biriktirilgach o'quvchilar, jurnal, davomat va dars jadvalini boshqarishingiz mumkin.
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {isDirector ? (
                    <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
                      {classes.map((cls) => (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => setFilterClassId(cls.id)}
                          className={`whitespace-nowrap px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            effectiveClassId === cls.id
                              ? 'bg-[#0f3d2c] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {cls.name}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm font-semibold text-slate-800">
                      {classMap.get(effectiveClassId)} sinfi o'quvchilari ({filteredStudents.length})
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={openAddStudent}
                    className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    O'quvchi qo'shish
                  </button>
                </div>

                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden">
                  {filteredStudents.map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono tabular-nums text-xs text-slate-400 w-6">
                          {st.orderNumber}.
                        </span>
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {st.fullName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditStudent(st)}
                          aria-label="Tahrirlash"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#0f3d2c] hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStudent(st)}
                          aria-label="O'chirish"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {filteredStudents.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-500">
                      Bu sinfda hali o'quvchilar yo'q.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB: Teachers (Director only) */}
        {activeTab === 'teachers' && isDirector && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-600">
                Yangi o'qituvchi qo'shishda siz tizimdan chiqib ketmaysiz (ikkinchi Firebase Auth app ishlatiladi).
              </p>
              <button
                type="button"
                onClick={openAddTeacher}
                className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                O'qituvchi qo'shish
              </button>
            </div>

            {teachers.length === 0 ? (
              <div className="py-10 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-sm text-slate-600">
                Hozircha o'qituvchilar qo'shilmagan. Birinchi o'qituvchini yarating.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden">
                {teachers.map((t) => (
                  <div
                    key={t.uid}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-white hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{t.fullName}</p>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 mt-0.5">
                        <span className="font-mono text-[#0f3d2c]">{t.login}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Sinf: {classMap.get(t.assignedClassId || '') || 'Biriktirilmagan'}
                        </span>
                        {t.assignedSubjects?.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {t.assignedSubjects.map((id) => subjectMap.get(id) || id).join(', ')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditTeacher(t)}
                        aria-label="Tahrirlash"
                        className="p-2 rounded-lg text-slate-400 hover:text-[#0f3d2c] hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTeacher(t)}
                        aria-label="O'chirish"
                        className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: Classes (Director only) */}
        {activeTab === 'classes' && isDirector && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={openAddClass}
                className="whitespace-nowrap inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Sinf qo'shish
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <h3 className="text-lg font-bold text-[#0f3d2c]">{cls.name}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {cls.gradeLevel}-sinf · {students.filter((s) => s.classId === cls.id).length} o'quvchi
                    </p>
                    {cls.homeroomTeacherName && (
                      <p className="text-xs text-slate-500 mt-1">
                        Rahbar: {cls.homeroomTeacherName}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditClass(cls)}
                      aria-label="Tahrirlash"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#0f3d2c] hover:bg-white cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClass(cls)}
                      aria-label="O'chirish"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-white cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: Lesson Bell Times (Director only) */}
        {activeTab === 'times' && isDirector && (
          <div className="space-y-4">
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden">
              {timesDraft.map((slot, idx) => (
                <div
                  key={slot.lessonNumber}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white"
                >
                  <span className="font-mono text-sm font-semibold text-[#0f3d2c] w-20">
                    {slot.lessonNumber}-dars
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={slot.startTime}
                      onChange={(e) => {
                        const copy = [...timesDraft];
                        copy[idx] = { ...slot, startTime: e.target.value };
                        setTimesDraft(copy);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 font-mono text-sm"
                    />
                    <span className="text-slate-400">—</span>
                    <input
                      type="time"
                      value={slot.endTime}
                      onChange={(e) => {
                        const copy = [...timesDraft];
                        copy[idx] = { ...slot, endTime: e.target.value };
                        setTimesDraft(copy);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 font-mono text-sm"
                    />
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveTimes}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f3d2c] hover:bg-[#14503a] text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Dars vaqtlarini saqlash
            </button>
          </div>
        )}

        {/* TAB: Menu Customization (Director only) */}
        {activeTab === 'menu' && isDirector && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {[...menuDraft]
                .sort((a, b) => a.order - b.order)
                .map((item, idx) => (
                  <div
                    key={item.key}
                    className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <input
                      type="text"
                      value={item.label}
                      maxLength={40}
                      onChange={(e) => {
                        const copy = [...menuDraft];
                        const targetIdx = copy.findIndex((m) => m.key === item.key);
                        if (targetIdx >= 0) {
                          copy[targetIdx] = { ...copy[targetIdx], label: e.target.value };
                          setMenuDraft(copy);
                        }
                      }}
                      className="flex-1 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) => {
                            const copy = [...menuDraft];
                            const targetIdx = copy.findIndex((m) => m.key === item.key);
                            if (targetIdx >= 0) {
                              copy[targetIdx] = { ...copy[targetIdx], enabled: e.target.checked };
                              setMenuDraft(copy);
                            }
                          }}
                          className="accent-[#0f3d2c] w-4 h-4"
                        />
                        Yoqilgan
                      </label>
                      <button
                        type="button"
                        onClick={() => moveMenuItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Yuqoriga"
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveMenuItem(idx, 1)}
                        disabled={idx === menuDraft.length - 1}
                        aria-label="Pastga"
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveMenu}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f3d2c] hover:bg-[#14503a] text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Menyuni saqlash
            </button>
          </div>
        )}
      </div>

      {/* Modal: Student */}
      <Modal
        open={studentModal}
        onClose={() => setStudentModal(false)}
        title={editingStudent ? "O'quvchini tahrirlash" : "Yangi o'quvchi"}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveStudent} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              F.I.Sh.
            </label>
            <input
              type="text"
              required
              minLength={FIELD_LIMITS.studentNameMin}
              maxLength={FIELD_LIMITS.studentNameMax}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="masalan: Karimov Azizbek"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {isDirector && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Sinf
                </label>
                <select
                  value={studentClassId}
                  onChange={(e) => setStudentClassId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Tartib raqami
              </label>
              <input
                type="number"
                min={1}
                max={200}
                required
                value={studentOrder}
                onChange={(e) => setStudentOrder(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-[#0f3d2c] hover:bg-[#14503a] text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? 'Saqlanmoqda...' : 'Saqlash'}
          </button>
        </form>
      </Modal>

      {/* Modal: Teacher */}
      <Modal
        open={teacherModal}
        onClose={() => setTeacherModal(false)}
        title={editingTeacher ? "O'qituvchini tahrirlash" : "Yangi o'qituvchi yaratish"}
        subtitle="Login va parol orqali darhol tizimga kira oladi"
      >
        <form onSubmit={handleSaveTeacher} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              F.I.Sh.
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={FIELD_LIMITS.fullNameMax}
              value={tFullName}
              onChange={(e) => setTFullName(e.target.value)}
              placeholder="masalan: Alimova Dilfuza"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Login
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingTeacher)}
                value={tLogin}
                onChange={(e) => setTLogin(e.target.value)}
                placeholder="masalan: dilfuza_4a"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 disabled:opacity-60 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
              />
            </div>

            {!editingTeacher && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Parol
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={tShowPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={tPassword}
                    onChange={(e) => setTPassword(e.target.value)}
                    placeholder="Kamida 6 ta belgi"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
                  />
                  <button
                    type="button"
                    onClick={() => setTShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {tShowPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Biriktirilgan sinf
            </label>
            <select
              value={tClassId}
              onChange={(e) => setTClassId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            >
              <option value="">Sinf tanlanmagan</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Biriktirilgan fanlar
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 rounded-xl bg-slate-50 border border-slate-200">
              {subjects.map((sub) => (
                <label
                  key={sub.id}
                  className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={tSubjects.includes(sub.id)}
                    onChange={() => toggleTeacherSubject(sub.id)}
                    className="accent-[#0f3d2c] w-4 h-4 rounded"
                  />
                  <span className="truncate">{sub.name}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-[#0f3d2c] hover:bg-[#14503a] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? 'Saqlanmoqda...' : editingTeacher ? 'Yangilash' : "O'qituvchini yaratish"}
          </button>
        </form>
      </Modal>

      {/* Modal: Class */}
      <Modal
        open={classModal}
        onClose={() => setClassModal(false)}
        title={editingClass ? 'Sinfni tahrirlash' : "Yangi sinf qo'shish"}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveClass} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Sinf nomi
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.classNameMax}
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="masalan: 5-A"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Sinf darajasi (1–11)
            </label>
            <input
              type="number"
              min={1}
              max={11}
              required
              value={cGrade}
              onChange={(e) => setCGrade(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Sinf rahbari (ixtiyoriy)
            </label>
            <select
              value={cTeacherId}
              onChange={(e) => setCTeacherId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
            >
              <option value="">Belgilanmagan</option>
              {teachers.map((t) => (
                <option key={t.uid} value={t.uid}>
                  {t.fullName}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-[#0f3d2c] hover:bg-[#14503a] text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? 'Saqlanmoqda...' : 'Saqlash'}
          </button>
        </form>
      </Modal>
    </motion.div>
  );
}
