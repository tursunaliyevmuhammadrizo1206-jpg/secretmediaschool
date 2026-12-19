import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { CheckCircle2, Trophy, BarChart3 } from 'lucide-react';
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { todayIsoDate } from '../../lib/dateUtils';
import {
  ATTENDANCE_META,
  type AttendanceRecord,
  type AttendanceStatus,
  type Grade,
  type SchoolClass,
  type Student,
  type Subject,
} from '../../types/school';

interface AttendanceStatsSectionProps {
  classes: SchoolClass[];
  subjects: Subject[];
  students: Student[];
  grades: Grade[];
  attendance: AttendanceRecord[];
  selectedClassId: string;
  onSelectClass: (id: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const PIE_COLORS: Record<AttendanceStatus, string> = {
  keldi: '#15803d',
  kelmadi: '#b91c1c',
  kech_qoldi: '#d97706',
  sababli: '#0284c7',
};

export function AttendanceStatsSection({
  classes,
  subjects,
  students,
  grades,
  attendance,
  selectedClassId,
  onSelectClass,
  onNotify,
}: AttendanceStatsSectionProps) {
  const { profile, isDirector, isTeacher } = useAuth();
  const [viewMode, setViewMode] = useState<'stats' | 'mark'>('stats');
  const [markDate, setMarkDate] = useState<string>(todayIsoDate());
  const [busyId, setBusyId] = useState<string>('');

  const canManageClass =
    isDirector || (isTeacher && profile?.assignedClassId === selectedClassId);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === selectedClassId)
        .sort((a, b) => a.orderNumber - b.orderNumber || a.fullName.localeCompare(b.fullName)),
    [students, selectedClassId]
  );

  const classGrades = useMemo(
    () => grades.filter((g) => g.classId === selectedClassId),
    [grades, selectedClassId]
  );

  const classAttendance = useMemo(
    () => attendance.filter((a) => a.classId === selectedClassId),
    [attendance, selectedClassId]
  );

  // Real attendance counts and percentage
  const attendanceSummary = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = {
      keldi: 0,
      kelmadi: 0,
      kech_qoldi: 0,
      sababli: 0,
    };
    classAttendance.forEach((r) => {
      counts[r.status] = (counts[r.status] || 0) + 1;
    });
    const total = classAttendance.length;
    const presentLike = counts.keldi + counts.kech_qoldi;
    const rate = total > 0 ? Math.round((presentLike / total) * 100) : 0;

    const pieData = (Object.keys(counts) as AttendanceStatus[])
      .map((key) => ({
        key,
        name: ATTENDANCE_META[key].label,
        value: counts[key],
      }))
      .filter((item) => item.value > 0);

    return { counts, total, rate, pieData };
  }, [classAttendance]);

  // Real average grade by subject
  const subjectAvgData = useMemo(() => {
    return subjects
      .map((sub) => {
        const sg = classGrades.filter((g) => g.subjectId === sub.id);
        const avg =
          sg.length > 0
            ? Number((sg.reduce((sum, g) => sum + g.value, 0) / sg.length).toFixed(2))
            : 0;
        return {
          name: sub.shortName,
          fullName: sub.name,
          avg,
          count: sg.length,
        };
      })
      .filter((s) => s.count > 0);
  }, [subjects, classGrades]);

  // Real top students ranking
  const topStudents = useMemo(() => {
    return classStudents
      .map((st) => {
        const sg = classGrades.filter((g) => g.studentId === st.id);
        const sa = classAttendance.filter((a) => a.studentId === st.id);
        const avg =
          sg.length > 0 ? sg.reduce((sum, g) => sum + g.value, 0) / sg.length : 0;
        const attRate =
          sa.length > 0
            ? Math.round(
                (sa.filter((a) => a.status === 'keldi' || a.status === 'kech_qoldi').length /
                  sa.length) *
                  100
              )
            : null;
        return {
          ...st,
          avg,
          gradeCount: sg.length,
          attRate,
        };
      })
      .filter((st) => st.gradeCount > 0)
      .sort((a, b) => b.avg - a.avg || b.gradeCount - a.gradeCount)
      .slice(0, 8);
  }, [classStudents, classGrades, classAttendance]);

  const classAvgGrade = useMemo(() => {
    if (classGrades.length === 0) return '—';
    return (
      classGrades.reduce((sum, g) => sum + g.value, 0) / classGrades.length
    ).toFixed(2);
  }, [classGrades]);

  const attendanceForDate = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    classAttendance
      .filter((a) => a.date === markDate)
      .forEach((a) => map.set(a.studentId, a));
    return map;
  }, [classAttendance, markDate]);

  const handleSetAttendance = async (student: Student, status: AttendanceStatus) => {
    if (!profile || !canManageClass) return;
    const recordId = `${selectedClassId}_${student.id}_${markDate}`;
    setBusyId(student.id);
    try {
      const existing = attendanceForDate.get(student.id);
      if (existing) {
        await updateDoc(doc(db, 'attendance', existing.id), {
          status,
          authorId: profile.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'attendance', recordId), {
          id: recordId,
          classId: selectedClassId,
          studentId: student.id,
          date: markDate,
          status,
          note: '',
          authorId: profile.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      onNotify(`${student.fullName}: ${ATTENDANCE_META[status].label}`);
    } catch (error) {
      onNotify("Davomatni saqlashda xatolik.", 'error');
      handleFirestoreError(error, OperationType.WRITE, `attendance/${recordId}`);
    } finally {
      setBusyId('');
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0f3d2c]">
              Davomat va statistika
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Barcha ko'rsatkichlar ma'lumotlar bazasidan real vaqtda hisoblanadi
            </p>
          </div>

          {canManageClass && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setViewMode('stats')}
                className={`whitespace-nowrap shrink-0 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  viewMode === 'stats'
                    ? 'bg-white text-[#0f3d2c] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Grafiklar
              </button>
              <button
                type="button"
                onClick={() => setViewMode('mark')}
                className={`whitespace-nowrap shrink-0 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  viewMode === 'mark'
                    ? 'bg-[#b91c1c] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Davomat belgilash
              </button>
            </div>
          )}
        </div>

        {/* Class tabs */}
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

        {viewMode === 'mark' && canManageClass ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="att-date" className="text-sm font-medium text-slate-700">
                Sana:
              </label>
              <input
                id="att-date"
                type="date"
                value={markDate}
                onChange={(e) => setMarkDate(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
              />
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden">
              {classStudents.map((st, idx) => {
                const current = attendanceForDate.get(st.id)?.status;
                return (
                  <div
                    key={st.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-slate-50/70"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono tabular-nums text-xs text-slate-400 w-6">
                        {idx + 1}.
                      </span>
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {st.fullName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(Object.keys(ATTENDANCE_META) as AttendanceStatus[]).map((status) => {
                        const meta = ATTENDANCE_META[status];
                        const active = current === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            disabled={busyId === st.id}
                            onClick={() => handleSetAttendance(st, status)}
                            className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                              active
                                ? `${meta.bg} ${meta.color} ${meta.border} ring-1 ring-offset-1 ring-current`
                                : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            {meta.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Real KPI summary strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-2xl bg-emerald-50/80 p-4 border border-emerald-200/70">
                <p className="text-xs font-medium text-emerald-800">Davomat foizi</p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-emerald-950 mt-1">
                  {attendanceSummary.total > 0 ? `${attendanceSummary.rate}%` : '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-amber-50/80 p-4 border border-amber-200/70">
                <p className="text-xs font-medium text-amber-800">Sinf o'rtacha bahosi</p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-amber-950 mt-1">
                  {classAvgGrade}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/80">
                <p className="text-xs font-medium text-slate-600">Jami baholar</p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                  {classGrades.length}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/80">
                <p className="text-xs font-medium text-slate-600">Davomat yozuvlari</p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                  {attendanceSummary.total}
                </p>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Attendance pie chart */}
              <div className="rounded-2xl border border-slate-200 p-5">
                <h3 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0f3d2c]" />
                  Davomat taqsimoti
                </h3>
                {attendanceSummary.pieData.length === 0 ? (
                  <div className="h-60 flex items-center justify-center text-sm text-slate-500 text-center px-4">
                    Hali davomat belgilanmagan. O'qituvchi yoki direktor davomat kiritgach grafik avtomatik shakllanadi.
                  </div>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={attendanceSummary.pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={86}
                          paddingAngle={3}
                          isAnimationActive
                        >
                          {attendanceSummary.pieData.map((entry) => (
                            <Cell key={entry.key} fill={PIE_COLORS[entry.key]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                  {(Object.keys(ATTENDANCE_META) as AttendanceStatus[]).map((k) => (
                    <div key={k} className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-50">
                      <span className="text-slate-700 font-medium">{ATTENDANCE_META[k].label}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {attendanceSummary.counts[k]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Subject average grade bar chart */}
              <div className="rounded-2xl border border-slate-200 p-5">
                <h3 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#b91c1c]" />
                  Fanlar bo'yicha o'rtacha baho
                </h3>
                {subjectAvgData.length === 0 ? (
                  <div className="h-60 flex items-center justify-center text-sm text-slate-500 text-center px-4">
                    Hali baholar kiritilmagan. Jurnal bo'limida baholar qo'yilgach grafik ko'rinadi.
                  </div>
                ) : (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={subjectAvgData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: '#475569' }}
                          angle={-25}
                          textAnchor="end"
                        />
                        <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: '#475569' }} />
                        <Tooltip
                          formatter={(val: unknown) => [`${val}`, "O'rtacha baho"]}
                        />
                        <Bar dataKey="avg" fill="#0f3d2c" radius={[6, 6, 0, 0]} isAnimationActive />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Top Students Leaderboard */}
            <div className="rounded-2xl border border-slate-200 p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#d4a017]" />
                Eng yaxshi o'quvchilar
              </h3>
              {topStudents.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  O'quvchilar reytingi real baholar kiritilgach avtomatik hisoblanadi.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {topStudents.map((st, idx) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-[#0f3d2c] text-[#f5c542] font-mono tabular-nums text-xs font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {st.fullName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {st.gradeCount} ta baho
                            {st.attRate !== null ? ` · Davomat: ${st.attRate}%` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-lg font-bold text-[#0f3d2c] shrink-0">
                        {st.avg.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
