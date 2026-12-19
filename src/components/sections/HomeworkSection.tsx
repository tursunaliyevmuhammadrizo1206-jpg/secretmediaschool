import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, ClipboardList, Calendar } from 'lucide-react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { formatShortUzDate, todayIsoDate } from '../../lib/dateUtils';
import { Modal } from '../ui/Modal';
import {
  FIELD_LIMITS,
  type Homework,
  type SchoolClass,
  type Subject,
} from '../../types/school';

interface HomeworkSectionProps {
  classes: SchoolClass[];
  subjects: Subject[];
  homework: Homework[];
  selectedClassId: string;
  onSelectClass: (id: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export function HomeworkSection({
  classes,
  subjects,
  homework,
  selectedClassId,
  onSelectClass,
  onNotify,
}: HomeworkSectionProps) {
  const { profile, isDirector, isTeacher } = useAuth();
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Homework | null>(null);
  const [formSubjectId, setFormSubjectId] = useState(subjects[0]?.id || '');
  const [formDate, setFormDate] = useState(todayIsoDate());
  const [formDueDate, setFormDueDate] = useState('');
  const [formTopic, setFormTopic] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const canManageClass =
    isDirector || (isTeacher && profile?.assignedClassId === selectedClassId);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s.name])),
    [subjects]
  );

  const filteredHomework = useMemo(() => {
    return homework
      .filter((h) => h.classId === selectedClassId)
      .filter((h) => subjectFilter === 'all' || h.subjectId === subjectFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [homework, selectedClassId, subjectFilter]);

  const openCreate = () => {
    setEditingItem(null);
    setFormSubjectId(subjectFilter !== 'all' ? subjectFilter : subjects[0]?.id || '');
    setFormDate(todayIsoDate());
    setFormDueDate('');
    setFormTopic('');
    setFormDesc('');
    setModalOpen(true);
  };

  const openEdit = (hw: Homework) => {
    setEditingItem(hw);
    setFormSubjectId(hw.subjectId);
    setFormDate(hw.date);
    setFormDueDate(hw.dueDate || '');
    setFormTopic(hw.topic);
    setFormDesc(hw.description);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile || !formSubjectId) return;
    setSaving(true);
    try {
      const topic = formTopic.trim().slice(0, FIELD_LIMITS.homeworkTopicMax);
      const description = formDesc.trim().slice(0, FIELD_LIMITS.homeworkDescMax);
      if (editingItem) {
        await updateDoc(doc(db, 'homework', editingItem.id), {
          date: formDate,
          dueDate: formDueDate || '',
          topic,
          description,
          updatedAt: serverTimestamp(),
        });
        onNotify('Vazifa yangilandi.');
      } else {
        const id = doc(collection(db, 'homework')).id;
        await setDoc(doc(db, 'homework', id), {
          id,
          classId: selectedClassId,
          subjectId: formSubjectId,
          date: formDate,
          dueDate: formDueDate || '',
          topic,
          description,
          authorId: profile.uid,
          authorName: profile.fullName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify("Uyga vazifa qo'shildi.");
      }
      setModalOpen(false);
    } catch (error) {
      onNotify("Vazifani saqlashda xatolik yuz berdi.", 'error');
      handleFirestoreError(error, OperationType.WRITE, 'homework');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (hw: Homework) => {
    try {
      await deleteDoc(doc(db, 'homework', hw.id));
      onNotify("Vazifa o'chirildi.");
    } catch (error) {
      onNotify("Vazifani o'chirishda xatolik.", 'error');
      handleFirestoreError(error, OperationType.DELETE, `homework/${hw.id}`);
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
              Uyga vazifa va mavzular
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Dars mavzulari va topshiriqlar sinf hamda fan kesimida
            </p>
          </div>
          {canManageClass && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={openCreate}
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Vazifa qo'shish
            </motion.button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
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

          <div className="flex items-center gap-2">
            <label htmlFor="hw-subject" className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
              Fan:
            </label>
            <select
              id="hw-subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            >
              <option value="all">Barcha fanlar</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredHomework.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
            <ClipboardList className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">
              Tanlangan sinf va fan uchun uyga vazifa kiritilmagan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredHomework.map((hw, idx) => (
              <motion.article
                key={hw.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.28 }}
                className="rounded-2xl bg-slate-50/75 border border-slate-200/80 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-[#0f3d2c]">
                      {subjectMap.get(hw.subjectId) || hw.subjectId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatShortUzDate(hw.date)}</span>
                    {hw.dueDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#b91c1c] font-medium">
                          <Calendar className="w-3 h-3" />
                          Muddat: {formatShortUzDate(hw.dueDate)}
                        </span>
                      </>
                    )}
                  </div>

                  {canManageClass && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(hw)}
                        aria-label="Tahrirlash"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#0f3d2c] hover:bg-white cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(hw)}
                        aria-label="O'chirish"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-900">{hw.topic}</h3>
                  <p className="text-sm text-slate-700 mt-1.5 whitespace-pre-wrap leading-relaxed">
                    {hw.description}
                  </p>
                </div>

                <p className="text-xs text-slate-500 pt-1 border-t border-slate-200/70">
                  Muallif: {hw.authorName}
                </p>
              </motion.article>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Vazifani tahrirlash' : "Yangi uyga vazifa"}
        subtitle={classes.find((c) => c.id === selectedClassId)?.name}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editingItem && (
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
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Dars sanasi
              </label>
              <input
                type="date"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Topshirish muddati (ixtiyoriy)
              </label>
              <input
                type="date"
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Dars mavzusi
            </label>
            <input
              type="text"
              required
              minLength={FIELD_LIMITS.homeworkTopicMin}
              maxLength={FIELD_LIMITS.homeworkTopicMax}
              value={formTopic}
              onChange={(e) => setFormTopic(e.target.value)}
              placeholder="masalan: Ko'p xonali sonlarni bo'lish"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Vazifa tafsiloti
            </label>
            <textarea
              rows={4}
              required
              minLength={FIELD_LIMITS.homeworkDescMin}
              maxLength={FIELD_LIMITS.homeworkDescMax}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Darslikning 45-sahifasidagi 1–5 misollarni yechib kelish..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c] resize-none"
            />
          </div>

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
