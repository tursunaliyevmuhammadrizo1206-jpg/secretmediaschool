import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, Clock, User } from 'lucide-react';
import {
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { getUzWeekdayKey } from '../../lib/dateUtils';
import { Modal } from '../ui/Modal';
import {
  WEEK_DAYS,
  type LessonTimeSlot,
  type ScheduleSlot,
  type SchoolClass,
  type Subject,
  type UserProfile,
  type WeekDay,
} from '../../types/school';

interface ScheduleSectionProps {
  classes: SchoolClass[];
  subjects: Subject[];
  scheduleSlots: ScheduleSlot[];
  lessonTimes: LessonTimeSlot[];
  teachers: UserProfile[];
  selectedClassId: string;
  onSelectClass: (id: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export function ScheduleSection({
  classes,
  subjects,
  scheduleSlots,
  lessonTimes,
  teachers,
  selectedClassId,
  onSelectClass,
  onNotify,
}: ScheduleSectionProps) {
  const { profile, isDirector, isTeacher } = useAuth();
  const [selectedDay, setSelectedDay] = useState<WeekDay>(() =>
    getUzWeekdayKey(new Date())
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ScheduleSlot | null>(null);
  const [formLessonNumber, setFormLessonNumber] = useState(1);
  const [formSubjectId, setFormSubjectId] = useState(subjects[0]?.id || '');
  const [formTeacherId, setFormTeacherId] = useState('');
  const [formTeacherName, setFormTeacherName] = useState('');
  const [formStartTime, setFormStartTime] = useState('08:30');
  const [formEndTime, setFormEndTime] = useState('09:15');
  const [saving, setSaving] = useState(false);

  const canManageClass =
    isDirector || (isTeacher && profile?.assignedClassId === selectedClassId);

  const activeClassName = classes.find((c) => c.id === selectedClassId)?.name || '';

  // Strictly scoped to the selected class ONLY — completely independent per class
  const daySlots = useMemo(() => {
    return scheduleSlots
      .filter((s) => s.classId === selectedClassId && s.day === selectedDay)
      .sort((a, b) => a.lessonNumber - b.lessonNumber);
  }, [scheduleSlots, selectedClassId, selectedDay]);

  const timeForLesson = (num: number) =>
    lessonTimes.find((t) => t.lessonNumber === num) || {
      lessonNumber: num,
      startTime: '08:30',
      endTime: '09:15',
    };

  const openAdd = () => {
    const used = new Set(daySlots.map((s) => s.lessonNumber));
    let nextNum = 1;
    while (used.has(nextNum) && nextNum <= 8) nextNum += 1;
    const bell = timeForLesson(Math.min(nextNum, 8));
    setEditingSlot(null);
    setFormLessonNumber(Math.min(nextNum, 8));
    setFormSubjectId(subjects[0]?.id || '');
    setFormTeacherId('');
    setFormTeacherName(profile?.fullName || '');
    setFormStartTime(bell.startTime);
    setFormEndTime(bell.endTime);
    setModalOpen(true);
  };

  const openEdit = (slot: ScheduleSlot) => {
    setEditingSlot(slot);
    setFormLessonNumber(slot.lessonNumber);
    setFormSubjectId(slot.subjectId);
    setFormTeacherId(slot.teacherId || '');
    setFormTeacherName(slot.teacherName);
    setFormStartTime(slot.startTime);
    setFormEndTime(slot.endTime);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile || !formSubjectId) return;
    const subject = subjects.find((s) => s.id === formSubjectId);
    if (!subject) return;

    setSaving(true);
    try {
      const teacherName = formTeacherName.trim() || 'Belgilanmagan';
      if (editingSlot) {
        const updatePayload: Record<string, unknown> = {
          subjectId: subject.id,
          subjectName: subject.name,
          teacherId: formTeacherId,
          teacherName,
          updatedAt: serverTimestamp(),
          updatedBy: profile.uid,
        };
        if (isDirector) {
          updatePayload.startTime = formStartTime;
          updatePayload.endTime = formEndTime;
        }
        await updateDoc(doc(db, 'scheduleSlots', editingSlot.id), updatePayload);
        onNotify(`${activeClassName} dars jadvali yangilandi.`);
      } else {
        const slotId = `${selectedClassId}_${selectedDay}_${formLessonNumber}`;
        const bell = timeForLesson(formLessonNumber);
        await setDoc(doc(db, 'scheduleSlots', slotId), {
          id: slotId,
          classId: selectedClassId,
          day: selectedDay,
          lessonNumber: Number(formLessonNumber),
          subjectId: subject.id,
          subjectName: subject.name,
          teacherId: formTeacherId,
          teacherName,
          startTime: isDirector ? formStartTime : bell.startTime,
          endTime: isDirector ? formEndTime : bell.endTime,
          updatedAt: serverTimestamp(),
          updatedBy: profile.uid,
        });
        onNotify(`${activeClassName} jadvaliga dars qo'shildi.`);
      }
      setModalOpen(false);
    } catch (error) {
      onNotify("Jadvalni saqlashda xatolik yuz berdi.", 'error');
      handleFirestoreError(error, OperationType.WRITE, 'scheduleSlots');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slot: ScheduleSlot) => {
    try {
      await deleteDoc(doc(db, 'scheduleSlots', slot.id));
      onNotify("Dars jadvaldan o'chirildi.");
    } catch (error) {
      onNotify("Darsni o'chirishda xatolik.", 'error');
      handleFirestoreError(error, OperationType.DELETE, `scheduleSlots/${slot.id}`);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5 pb-8"
    >
      <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-xl border border-[#d4a017]/20 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0f3d2c]">
              Dars jadvali
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {activeClassName} sinfining mustaqil haftalik jadvali — boshqa sinflarga ta'sir qilmaydi
            </p>
          </div>
          {canManageClass && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={openAdd}
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Dars qo'shish
            </motion.button>
          )}
        </div>

        {/* Independent class selector */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
          {classes.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => onSelectClass(cls.id)}
              className={`whitespace-nowrap shrink-0 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                selectedClassId === cls.id
                  ? 'bg-[#0f3d2c] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cls.name}
            </button>
          ))}
        </div>

        {/* Weekday tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {WEEK_DAYS.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => setSelectedDay(d.key)}
              className={`whitespace-nowrap shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                selectedDay === d.key
                  ? 'bg-[#b91c1c] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="hidden sm:inline">{d.label}</span>
              <span className="sm:hidden">{d.short}</span>
            </button>
          ))}
        </div>

        {/* Lessons list */}
        {daySlots.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
            <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">
              {activeClassName} sinfi uchun bu kunda darslar kiritilmagan.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden">
            {daySlots.map((slot, idx) => (
              <motion.div
                key={slot.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.25 }}
                className="flex items-center justify-between gap-4 px-4 sm:px-5 py-4 bg-white hover:bg-emerald-50/40 transition-colors"
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#0f3d2c] text-[#f5c542] font-mono tabular-nums text-base font-bold flex items-center justify-center shrink-0">
                    {slot.lessonNumber}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                      {slot.subjectName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                      <span className="font-mono tabular-nums inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {slot.startTime}–{slot.endTime}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <User className="w-3 h-3" />
                        {slot.teacherName}
                      </span>
                    </div>
                  </div>
                </div>

                {canManageClass && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(slot)}
                      aria-label="Tahrirlash"
                      className="p-2 rounded-lg text-slate-400 hover:text-[#0f3d2c] hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(slot)}
                      aria-label="O'chirish"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSlot ? 'Darsni tahrirlash' : "Jadvalga dars qo'shish"}
        subtitle={`${activeClassName} · ${WEEK_DAYS.find((d) => d.key === selectedDay)?.label}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editingSlot && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Dars raqami
              </label>
              <select
                value={formLessonNumber}
                onChange={(e) => {
                  const num = Number(e.target.value);
                  setFormLessonNumber(num);
                  const bell = timeForLesson(num);
                  setFormStartTime(bell.startTime);
                  setFormEndTime(bell.endTime);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}-dars ({timeForLesson(n).startTime}–{timeForLesson(n).endTime})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Fan</label>
            <select
              value={formSubjectId}
              onChange={(e) => setFormSubjectId(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {teachers.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                O'qituvchi (ro'yxatdan tanlash)
              </label>
              <select
                value={formTeacherId}
                onChange={(e) => {
                  const uid = e.target.value;
                  setFormTeacherId(uid);
                  const found = teachers.find((t) => t.uid === uid);
                  if (found) setFormTeacherName(found.fullName);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
              >
                <option value="">Qo'lda kiritish</option>
                {teachers.map((t) => (
                  <option key={t.uid} value={t.uid}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Darsni o'tadigan o'qituvchi F.I.Sh.
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={formTeacherName}
              onChange={(e) => setFormTeacherName(e.target.value)}
              placeholder="masalan: Karimova Nodira"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            />
          </div>

          {isDirector && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Boshlanishi
                </label>
                <input
                  type="time"
                  required
                  value={formStartTime}
                  onChange={(e) => setFormStartTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Tugashi
                </label>
                <input
                  type="time"
                  required
                  value={formEndTime}
                  onChange={(e) => setFormEndTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0f3d2c] hover:bg-[#14503a] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {saving ? 'Saqlanmoqda...' : 'Saqlash'}
          </button>
        </form>
      </Modal>
    </motion.div>
  );
}
