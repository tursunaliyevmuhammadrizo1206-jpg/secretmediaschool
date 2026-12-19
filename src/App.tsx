import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LogIn,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  collection,
  getDocs,
  onSnapshot,
  query,
  limit,
  doc,
  orderBy,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Snowfall } from './components/festive/Snowfall';
import { GarlandLights } from './components/festive/GarlandLights';
import { LoginModal } from './components/auth/LoginModal';
import { HomeSection } from './components/sections/HomeSection';
import { JournalSection } from './components/sections/JournalSection';
import { HomeworkSection } from './components/sections/HomeworkSection';
import { ScheduleSection } from './components/sections/ScheduleSection';
import { AttendanceStatsSection } from './components/sections/AttendanceStatsSection';
import { AnnouncementsSection } from './components/sections/AnnouncementsSection';
import { ManagementPanel } from './components/panels/ManagementPanel';
import {
  DEFAULT_LESSON_TIMES,
  DEFAULT_MENU_ITEMS,
  type Announcement,
  type AttendanceRecord,
  type Grade,
  type Homework,
  type LessonTimeSlot,
  type MenuItemConfig,
  type ScheduleSlot,
  type SchoolClass,
  type SectionKey,
  type Student,
  type StudentComment,
  type Subject,
  type UserProfile,
} from './types/school';

function SchoolPortal() {
  const { profile, authReady, isDirector, isStaff, logout, seeding } = useAuth();
  const [activeSection, setActiveSection] = useState<SectionKey>('home');
  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'success' | 'error' } | null>(
    null
  );

  // Firestore data state
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [comments, setComments] = useState<StudentComment[]>([]);
  const [homework, setHomework] = useState<Homework[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [teachers, setTeachers] = useState<UserProfile[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemConfig[]>(DEFAULT_MENU_ITEMS);
  const [lessonTimes, setLessonTimes] = useState<LessonTimeSlot[]>(DEFAULT_LESSON_TIMES);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string>('4-a');

  const notify = useCallback((msg: string, tone: 'success' | 'error' = 'success') => {
    setToast({ msg, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3600);
  }, []);

  // Load real-time public school collections (bounded with limit)
  useEffect(() => {
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'classes'), orderBy('gradeLevel'), limit(30)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as SchoolClass);
          setClasses(list);
          setDataLoaded(true);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'subjects'), orderBy('orderNumber'), limit(30)),
        (snap) => {
          setSubjects(snap.docs.map((d) => d.data() as Subject));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'subjects')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'students'), limit(400)),
        (snap) => {
          setStudents(snap.docs.map((d) => d.data() as Student));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'students')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'grades'), limit(1000)),
        (snap) => {
          setGrades(snap.docs.map((d) => d.data() as Grade));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'grades')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'comments'), limit(500)),
        (snap) => {
          setComments(snap.docs.map((d) => d.data() as StudentComment));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'comments')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'homework'), limit(300)),
        (snap) => {
          setHomework(snap.docs.map((d) => d.data() as Homework));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'homework')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'attendance'), limit(1200)),
        (snap) => {
          setAttendance(snap.docs.map((d) => d.data() as AttendanceRecord));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendance')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'scheduleSlots'), limit(500)),
        (snap) => {
          setScheduleSlots(snap.docs.map((d) => d.data() as ScheduleSlot));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'scheduleSlots')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'announcements'), limit(100)),
        (snap) => {
          setAnnouncements(snap.docs.map((d) => d.data() as Announcement));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'announcements')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'menu'),
        (snap) => {
          if (snap.exists() && Array.isArray(snap.data()?.items)) {
            setMenuItems(snap.data().items as MenuItemConfig[]);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'settings/menu')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'lessonTimes'),
        (snap) => {
          if (snap.exists() && Array.isArray(snap.data()?.slots)) {
            setLessonTimes(snap.data().slots as LessonTimeSlot[]);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'settings/lessonTimes')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, []);

  // Keep selectedClassId valid when classes change
  useEffect(() => {
    if (classes.length > 0 && !classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  // Load staff list only for Director (strict PII isolation)
  const loadTeachers = useCallback(async () => {
    if (!authReady || !isDirector) {
      setTeachers([]);
      return;
    }
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(100)));
      const list = snap.docs
        .map((d) => d.data() as UserProfile)
        .filter((u) => u.role === 'oqituvchi');
      setTeachers(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  }, [authReady, isDirector]);

  useEffect(() => {
    void loadTeachers();
  }, [loadTeachers]);

  const navItems = useMemo(() => {
    return [...menuItems]
      .filter((m) => m.enabled)
      .sort((a, b) => a.order - b.order);
  }, [menuItems]);

  const navigate = (key: SectionKey) => {
    setActiveSection(key);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#081c15] relative flex flex-col">
      <Snowfall count={32} />

      {/* Clean 3-zone top bar */}
      <header className="sticky top-0 z-30 bg-[#081c15]/92 backdrop-blur-md border-b border-[#d4a017]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#f5c542] hover:text-yellow-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            SecretMediaSchool
          </button>

          {/* Zone 2: Clean single-line nav links (up to 5) */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-emerald-100/85">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => navigate(item.key)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeSection === item.key
                    ? 'border-[#f5c542] text-white'
                    : 'border-transparent hover:text-white hover:border-emerald-400/50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary action */}
          <div className="flex items-center gap-2 shrink-0">
            {isStaff ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate('panel')}
                  className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    activeSection === 'panel'
                      ? 'bg-[#f5c542] text-[#081c15]'
                      : 'bg-[#b91c1c] hover:bg-[#991b1b] text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {isDirector ? 'Direktor paneli' : 'Panel'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    if (activeSection === 'panel') navigate('home');
                    notify("Tizimdan chiqdingiz.");
                  }}
                  aria-label="Chiqish"
                  title="Chiqish"
                  className="p-2 rounded-xl text-emerald-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Kirish
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menyu"
              className="lg:hidden p-2 rounded-xl text-emerald-100 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Animated New Year Garland strip */}
        <GarlandLights />

        {/* Mobile dropdown navigation */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden overflow-hidden bg-[#0a251b] border-b border-[#d4a017]/25"
            >
              <div className="px-4 py-3 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className={`text-left px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                    activeSection === 'home'
                      ? 'bg-white/10 text-[#f5c542]'
                      : 'text-emerald-100 hover:bg-white/5'
                  }`}
                >
                  Bosh sahifa
                </button>
                {navItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigate(item.key)}
                    className={`text-left px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                      activeSection === item.key
                        ? 'bg-white/10 text-[#f5c542]'
                        : 'text-emerald-100 hover:bg-white/5'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="relative z-20 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {seeding && (
          <div className="mb-4 p-4 rounded-2xl bg-[#f5c542]/15 border border-[#f5c542]/40 text-yellow-100 text-sm text-center">
            Boshlang'ich sinflar (4-A, 4-D), 48 nafar o'quvchi, fanlar va mustaqil dars jadvallari yuklanmoqda...
          </div>
        )}

        <AnimatePresence mode="wait">
          {activeSection === 'home' && (
            <HomeSection
              key="home"
              menuItems={menuItems}
              onNavigate={navigate}
              classCount={classes.length}
              studentCount={students.length}
              subjectCount={subjects.length}
              announcementCount={announcements.length}
              needsInitialization={dataLoaded && classes.length === 0}
              onOpenLogin={() => setLoginOpen(true)}
            />
          )}

          {activeSection === 'jurnal' && (
            <JournalSection
              key="jurnal"
              classes={classes}
              subjects={subjects}
              students={students}
              grades={grades}
              comments={comments}
              selectedClassId={selectedClassId}
              onSelectClass={setSelectedClassId}
              onNotify={notify}
            />
          )}

          {activeSection === 'vazifa' && (
            <HomeworkSection
              key="vazifa"
              classes={classes}
              subjects={subjects}
              homework={homework}
              selectedClassId={selectedClassId}
              onSelectClass={setSelectedClassId}
              onNotify={notify}
            />
          )}

          {activeSection === 'jadval' && (
            <ScheduleSection
              key="jadval"
              classes={classes}
              subjects={subjects}
              scheduleSlots={scheduleSlots}
              lessonTimes={lessonTimes}
              teachers={teachers}
              selectedClassId={selectedClassId}
              onSelectClass={setSelectedClassId}
              onNotify={notify}
            />
          )}

          {activeSection === 'statistika' && (
            <AttendanceStatsSection
              key="statistika"
              classes={classes}
              subjects={subjects}
              students={students}
              grades={grades}
              attendance={attendance}
              selectedClassId={selectedClassId}
              onSelectClass={setSelectedClassId}
              onNotify={notify}
            />
          )}

          {activeSection === 'elonlar' && (
            <AnnouncementsSection
              key="elonlar"
              announcements={announcements}
              onNotify={notify}
            />
          )}

          {activeSection === 'panel' && isStaff && (
            <ManagementPanel
              key="panel"
              classes={classes}
              subjects={subjects}
              students={students}
              teachers={teachers}
              menuItems={menuItems}
              lessonTimes={lessonTimes}
              onNotify={notify}
              onRefreshTeachers={loadTeachers}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="relative z-20 border-t border-[#d4a017]/20 mt-auto py-5 px-4 text-center text-xs text-emerald-100/65">
        SecretMediaSchool · {new Date().getFullYear()} · Yangi yilingiz muborak!
      </footer>

      {/* Login Modal */}
      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={() => {
          notify('Muvaffaqiyatli kirdingiz!');
          navigate('panel');
        }}
      />

      {/* Animated Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className={`fixed bottom-5 right-5 z-[70] max-w-sm px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2.5 text-sm font-medium ${
              toast.tone === 'error'
                ? 'bg-red-950 text-red-50 border-red-700'
                : 'bg-white text-[#0f3d2c] border-[#d4a017]/40'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SchoolPortal />
      </AuthProvider>
    </ErrorBoundary>
  );
}
