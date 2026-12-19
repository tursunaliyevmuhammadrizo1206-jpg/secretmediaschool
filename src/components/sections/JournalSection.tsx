import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Pencil,
  Trash2,
  MessageSquareText,
  BookOpen,
  X,
} from 'lucide-react';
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
import { formatShortUzDate, formatTimestampUz, todayIsoDate } from '../../lib/dateUtils';
import { Modal } from '../ui/Modal';
import {
  FIELD_LIMITS,
  type Grade,
  type SchoolClass,
  type Student,
  type StudentComment,
  type Subject,
} from '../../types/school';

interface JournalSectionProps {
  classes: SchoolClass[];
  subjects: Subject[];
  students: Student[];
  grades: Grade[];
  comments: StudentComment[];
  selectedClassId: string;
  onSelectClass: (id: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const GRADE_STYLE: Record<number, string> = {
  5: 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200',
  4: 'bg-sky-100 text-sky-900 hover:bg-sky-200',
  3: 'bg-amber-100 text-amber-900 hover:bg-amber-200',
  2: 'bg-red-100 text-red-900 hover:bg-red-200',
};

export function JournalSection({
  classes,
  subjects,
  students,
  grades,
  comments,
  selectedClassId,
  onSelectClass,
  onNotify,
}: JournalSectionProps) {
  const { profile, isDirector, isTeacher } = useAuth();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id || 'matematika'
  );
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState<Grade | null>(null);
  const [targetStudent, setTargetStudent] = useState<Student | null>(null);
  const [gradeValue, setGradeValue] = useState<number>(5);
  const [gradeDate, setGradeDate] = useState<string>(todayIsoDate());
  const [gradeNote, setGradeNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [commentStudent, setCommentStudent] = useState<Student | null>(null);
  const [commentText, setCommentText] = useState('');
  const [editingComment, setEditingComment] = useState<StudentComment | null>(null);

  const activeSubjectId = subjects.some((s) => s.id === selectedSubjectId)
    ? selectedSubjectId
    : subjects[0]?.id || '';

  const canManageClass =
    isDirector || (isTeacher && profile?.assignedClassId === selectedClassId);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === selectedClassId)
        .sort((a, b) => a.orderNumber - b.orderNumber || a.fullName.localeCompare(b.fullName)),
    [students, selectedClassId]
  );

  const filteredGrades = useMemo(
    () =>
      grades.filter(
        (g) => g.classId === selectedClassId && g.subjectId === activeSubjectId
      ),
    [grades, selectedClassId, activeSubjectId]
  );

  const dates = useMemo(() => {
    const set = new Set<string>();
    filteredGrades.forEach((g) => set.add(g.date));
    return Array.from(set).sort();
  }, [filteredGrades]);

  const gradeMap = useMemo(() => {
    const map = new Map<string, Grade[]>();
    for (const g of filteredGrades) {
      const key = `${g.studentId}_${g.date}`;
      const list = map.get(key) || [];
      list.push(g);
      map.set(key, list);
    }
    return map;
  }, [filteredGrades]);

  const studentComments = useMemo(() => {
    if (!commentStudent) return [];
    return comments
      .filter((c) => c.studentId === commentStudent.id)
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }, [comments, commentStudent]);

  const openAddGrade = (student?: Student, date?: string) => {
    setEditingGrade(null);
    setTargetStudent(student || classStudents[0] || null);
    setGradeDate(date || todayIsoDate());
    setGradeValue(5);
    setGradeNote('');
    setGradeModalOpen(true);
  };

  const openEditGrade = (grade: Grade, student: Student) => {
    setEditingGrade(grade);
    setTargetStudent(student);
    setGradeDate(grade.date);
    setGradeValue(grade.value);
    setGradeNote(grade.note || '');
    setGradeModalOpen(true);
  };

  const handleSaveGrade = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile || !targetStudent || !activeSubjectId) return;
    setSaving(true);
    try {
      const trimmedNote = gradeNote.trim().slice(0, FIELD_LIMITS.gradeNoteMax);
      if (editingGrade) {
        await updateDoc(doc(db, 'grades', editingGrade.id), {
          date: gradeDate,
          value: Number(gradeValue),
          note: trimmedNote,
          updatedAt: serverTimestamp(),
        });
        onNotify('Baho yangilandi.');
      } else {
        const id = doc(collection(db, 'grades')).id;
        await setDoc(doc(db, 'grades', id), {
          id,
          classId: selectedClassId,
          studentId: targetStudent.id,
          subjectId: activeSubjectId,
          date: gradeDate,
          value: Number(gradeValue),
          note: trimmedNote,
          authorId: profile.uid,
          authorName: profile.fullName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify("Baho qo'shildi.");
      }
      setGradeModalOpen(false);
    } catch (error) {
      onNotify("Bahoni saqlashda xatolik yuz berdi.", 'error');
      handleFirestoreError(error, OperationType.WRITE, 'grades');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGrade = async (grade: Grade) => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'grades', grade.id));
      setGradeModalOpen(false);
      onNotify("Baho o'chirildi.");
    } catch (error) {
      onNotify("Bahoni o'chirishda xatolik yuz berdi.", 'error');
      handleFirestoreError(error, OperationType.DELETE, `grades/${grade.id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile || !commentStudent) return;
    const text = commentText.trim().slice(0, FIELD_LIMITS.commentMax);
    if (text.length < FIELD_LIMITS.commentMin) return;
    setSaving(true);
    try {
      if (editingComment) {
        await updateDoc(doc(db, 'comments', editingComment.id), {
          text,
          updatedAt: serverTimestamp(),
        });
        onNotify('Fikr yangilandi.');
      } else {
        const id = doc(collection(db, 'comments')).id;
        await setDoc(doc(db, 'comments', id), {
          id,
          classId: selectedClassId,
          studentId: commentStudent.id,
          text,
          authorId: profile.uid,
          authorName: profile.fullName,
          authorRole: profile.role,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify("Fikr qo'shildi.");
      }
      setCommentText('');
      setEditingComment(null);
    } catch (error) {
      onNotify("Fikrni saqlashda xatolik yuz berdi.", 'error');
      handleFirestoreError(error, OperationType.WRITE, 'comments');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteComment = async (comment: StudentComment) => {
    try {
      await deleteDoc(doc(db, 'comments', comment.id));
      onNotify("Fikr o'chirildi.");
    } catch (error) {
      onNotify("Fikrni o'chirishda xatolik.", 'error');
      handleFirestoreError(error, OperationType.DELETE, `comments/${comment.id}`);
    }
  };

  const activeClassName = classes.find((c) => c.id === selectedClassId)?.name || '';
  const activeSubjectName = subjects.find((s) => s.id === activeSubjectId)?.name || '';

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
              Elektron jurnal
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {activeClassName} sinfi · {activeSubjectName} · Baholar sana bo'yicha
            </p>
          </div>

          {canManageClass && classStudents.length > 0 && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => openAddGrade()}
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Baho qo'yish
            </motion.button>
          )}
        </div>

        {/* Class & Subject Controls */}
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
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

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <label htmlFor="journal-subject" className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
              Fan:
            </label>
            <select
              id="journal-subject"
              value={activeSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Grades Matrix */}
        {classStudents.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">
              Ushbu sinfda hozircha o'quvchilar mavjud emas.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5 sm:mx-0 px-5 sm:px-0">
            <table className="w-full min-w-[540px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-xs text-slate-600">
                  <th className="py-3 px-3 font-semibold w-10 sticky left-0 bg-slate-50 z-10">#</th>
                  <th className="py-3 px-3 font-semibold min-w-[190px] sticky left-10 bg-slate-50 z-10">
                    O'quvchi F.I.Sh.
                  </th>
                  {dates.map((d) => (
                    <th key={d} className="py-3 px-2.5 font-mono tabular-nums font-semibold text-center whitespace-nowrap">
                      {formatShortUzDate(d)}
                    </th>
                  ))}
                  {dates.length === 0 && (
                    <th className="py-3 px-3 font-medium text-slate-400 text-center">
                      Hali baholar yo'q
                    </th>
                  )}
                  <th className="py-3 px-3 font-semibold text-center w-24">O'rtacha</th>
                  <th className="py-3 px-3 font-semibold text-center w-24">Fikr</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classStudents.map((student, idx) => {
                  const sGrades = filteredGrades.filter((g) => g.studentId === student.id);
                  const avg =
                    sGrades.length > 0
                      ? (sGrades.reduce((sum, g) => sum + g.value, 0) / sGrades.length).toFixed(2)
                      : '—';
                  const commentCount = comments.filter((c) => c.studentId === student.id).length;

                  return (
                    <tr
                      key={student.id}
                      className="hover:bg-emerald-50/40 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-500 sticky left-0 bg-white">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 sticky left-10 bg-white">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">{student.fullName}</span>
                          {canManageClass && (
                            <button
                              type="button"
                              onClick={() => openAddGrade(student)}
                              title="Baho qo'yish"
                              className="p-1 rounded-md text-slate-400 hover:text-[#b91c1c] hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      {dates.map((d) => {
                        const cellGrades = gradeMap.get(`${student.id}_${d}`) || [];
                        return (
                          <td key={d} className="py-2 px-1.5 text-center">
                            <div className="inline-flex items-center justify-center gap-1 flex-wrap">
                              {cellGrades.map((g) => (
                                <button
                                  key={g.id}
                                  type="button"
                                  disabled={!canManageClass}
                                  onClick={() => canManageClass && openEditGrade(g, student)}
                                  title={g.note ? `${g.note} (${g.authorName})` : g.authorName}
                                  className={`w-7 h-7 rounded-lg font-mono tabular-nums text-xs font-bold transition-colors ${
                                    GRADE_STYLE[g.value] || 'bg-slate-100 text-slate-800'
                                  } ${canManageClass ? 'cursor-pointer' : 'cursor-default'}`}
                                >
                                  {g.value}
                                </button>
                              ))}
                              {cellGrades.length === 0 && (
                                <span className="text-slate-300 text-xs">·</span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                      {dates.length === 0 && (
                        <td className="py-2.5 px-3 text-center text-xs text-slate-400">
                          —
                        </td>
                      )}
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums font-semibold text-[#0f3d2c]">
                        {avg}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setCommentStudent(student);
                            setEditingComment(null);
                            setCommentText('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-[#0f3d2c] hover:bg-emerald-50 transition-colors cursor-pointer"
                        >
                          <MessageSquareText className="w-3.5 h-3.5" />
                          <span className="font-mono tabular-nums">{commentCount}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Grade Modal */}
      <Modal
        open={gradeModalOpen}
        onClose={() => setGradeModalOpen(false)}
        title={editingGrade ? 'Bahoni tahrirlash' : "Yangi baho qo'yish"}
        subtitle={`${activeClassName} · ${activeSubjectName}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveGrade} className="space-y-4">
          {!editingGrade && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                O'quvchi
              </label>
              <select
                value={targetStudent?.id || ''}
                onChange={(e) => {
                  const s = classStudents.find((st) => st.id === e.target.value) || null;
                  setTargetStudent(s);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
              >
                {classStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.orderNumber}. {s.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {editingGrade && targetStudent && (
            <div className="p-3 rounded-xl bg-slate-50 text-sm font-medium text-slate-800">
              {targetStudent.fullName}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Sana
            </label>
            <input
              type="date"
              required
              value={gradeDate}
              onChange={(e) => setGradeDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Baho
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[5, 4, 3, 2].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setGradeValue(val)}
                  className={`py-3 rounded-xl font-mono text-lg font-bold border-2 transition-all cursor-pointer ${
                    gradeValue === val
                      ? 'border-[#0f3d2c] bg-[#0f3d2c] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Izoh (ixtiyoriy)
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.gradeNoteMax}
              value={gradeNote}
              onChange={(e) => setGradeNote(e.target.value)}
              placeholder="masalan: Nazorat ishi, og'zaki javob"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            {editingGrade && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDeleteGrade(editingGrade)}
                className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                O'chirish
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0f3d2c] hover:bg-[#14503a] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Student Remarks (Fikr / izoh) Modal */}
      <Modal
        open={Boolean(commentStudent)}
        onClose={() => {
          setCommentStudent(null);
          setEditingComment(null);
          setCommentText('');
        }}
        title={commentStudent ? commentStudent.fullName : ''}
        subtitle="O'qituvchi va direktor fikrlari (izohlar)"
      >
        <div className="space-y-5">
          {canManageClass && (
            <form onSubmit={handleSaveComment} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  {editingComment ? 'Fikrni tahrirlash' : 'Yangi fikr yozish'}
                </label>
                {editingComment && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingComment(null);
                      setCommentText('');
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" /> Bekor qilish
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                required
                minLength={FIELD_LIMITS.commentMin}
                maxLength={FIELD_LIMITS.commentMax}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="O'quvchining faolligi, xulqi yoki o'zlashtirishi haqida izoh..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c] resize-none"
              />
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#0f3d2c] hover:bg-[#14503a] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {editingComment ? 'Yangilash' : 'Fikrni saqlash'}
              </button>
            </form>
          )}

          <div className="space-y-3">
            {studentComments.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                Hozircha bu o'quvchi bo'yicha fikr qoldirilmagan.
              </p>
            ) : (
              studentComments.map((c) => {
                const canEdit = isDirector || (profile && c.authorId === profile.uid);
                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-1.5">
                        <span className="font-semibold text-slate-900">{c.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{c.authorRole === 'direktor' ? 'Direktor' : "O'qituvchi"}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400">{formatTimestampUz(c.createdAt)}</span>
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingComment(c);
                              setCommentText(c.text);
                            }}
                            aria-label="Tahrirlash"
                            className="p-1 text-slate-400 hover:text-[#0f3d2c] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(c)}
                            aria-label="O'chirish"
                            className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-slate-800 whitespace-pre-wrap">{c.text}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
