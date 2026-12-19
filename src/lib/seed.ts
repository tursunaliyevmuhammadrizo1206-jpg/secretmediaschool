import {
  doc,
  getDoc,
  writeBatch,
  serverTimestamp,
  type WriteBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  INITIAL_CLASSES,
  INITIAL_SUBJECTS,
  STUDENTS_4A,
  STUDENTS_4D,
  DEFAULT_SCHEDULE_4A,
  DEFAULT_SCHEDULE_4D,
} from '../data/initialSeedData';
import {
  DEFAULT_LESSON_TIMES,
  DEFAULT_MENU_ITEMS,
  WEEK_DAYS,
} from '../types/school';

const CHUNK_SIZE = 14;

async function commitOpsInChunks(
  ops: Array<(batch: WriteBatch) => void>,
  contextPath: string
): Promise<void> {
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const slice = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of slice) op(batch);
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, contextPath);
    }
  }
}

/**
 * Seeds classes (4-A, 4-D), 11 subjects, 48 unique students (24 per class),
 * independent class schedules, lesson bell times, and menu configuration.
 * Runs strictly ONCE guarded by `settings/seedState`.
 */
export async function ensureInitialSchoolData(directorUid: string): Promise<boolean> {
  const sentinelRef = doc(db, 'settings', 'seedState');
  try {
    const snap = await getDoc(sentinelRef);
    if (snap.exists() && snap.data()?.seeded === true) {
      return false;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/seedState');
  }

  // 1. Settings: menu & lesson times
  await commitOpsInChunks(
    [
      (b) =>
        b.set(doc(db, 'settings', 'menu'), {
          id: 'menu',
          items: DEFAULT_MENU_ITEMS,
          updatedAt: serverTimestamp(),
        }),
      (b) =>
        b.set(doc(db, 'settings', 'lessonTimes'), {
          id: 'lessonTimes',
          slots: DEFAULT_LESSON_TIMES,
          updatedAt: serverTimestamp(),
        }),
    ],
    'settings'
  );

  // 2. Classes & Subjects
  const baseOps: Array<(batch: WriteBatch) => void> = [];
  for (const cls of INITIAL_CLASSES) {
    baseOps.push((b) =>
      b.set(doc(db, 'classes', cls.id), {
        id: cls.id,
        name: cls.name,
        gradeLevel: cls.gradeLevel,
        homeroomTeacherId: '',
        homeroomTeacherName: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  }
  for (const subj of INITIAL_SUBJECTS) {
    baseOps.push((b) =>
      b.set(doc(db, 'subjects', subj.id), {
        id: subj.id,
        name: subj.name,
        shortName: subj.shortName,
        orderNumber: subj.orderNumber,
      })
    );
  }
  await commitOpsInChunks(baseOps, 'classes_subjects');

  // 3. 24 students in 4-A and 24 students in 4-D
  const studentOps: Array<(batch: WriteBatch) => void> = [];
  STUDENTS_4A.forEach((fullName, idx) => {
    const num = idx + 1;
    const id = `4a-s-${String(num).padStart(2, '0')}`;
    studentOps.push((b) =>
      b.set(doc(db, 'students', id), {
        id,
        classId: '4-a',
        fullName,
        orderNumber: num,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });
  STUDENTS_4D.forEach((fullName, idx) => {
    const num = idx + 1;
    const id = `4d-s-${String(num).padStart(2, '0')}`;
    studentOps.push((b) =>
      b.set(doc(db, 'students', id), {
        id,
        classId: '4-d',
        fullName,
        orderNumber: num,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });
  await commitOpsInChunks(studentOps, 'students');

  // 4. Independent timetables for 4-A and 4-D
  const subjectMap = new Map(INITIAL_SUBJECTS.map((s) => [s.id, s.name]));
  const scheduleOps: Array<(batch: WriteBatch) => void> = [];

  const pushClassSchedule = (
    classId: string,
    template: typeof DEFAULT_SCHEDULE_4A
  ) => {
    for (const dayObj of WEEK_DAYS) {
      const lessonList = template[dayObj.key] || [];
      lessonList.forEach((subjectId, idx) => {
        const lessonNumber = idx + 1;
        const slotTime = DEFAULT_LESSON_TIMES[idx] || {
          startTime: '08:30',
          endTime: '09:15',
        };
        const slotId = `${classId}_${dayObj.key}_${lessonNumber}`;
        scheduleOps.push((b) =>
          b.set(doc(db, 'scheduleSlots', slotId), {
            id: slotId,
            classId,
            day: dayObj.key,
            lessonNumber,
            subjectId,
            subjectName: subjectMap.get(subjectId) || subjectId,
            teacherId: '',
            teacherName: 'Belgilanmagan',
            startTime: slotTime.startTime,
            endTime: slotTime.endTime,
            updatedAt: serverTimestamp(),
            updatedBy: directorUid,
          })
        );
      });
    }
  };

  pushClassSchedule('4-a', DEFAULT_SCHEDULE_4A);
  pushClassSchedule('4-d', DEFAULT_SCHEDULE_4D);
  await commitOpsInChunks(scheduleOps, 'scheduleSlots');

  // 5. Mark sentinel complete
  await commitOpsInChunks(
    [
      (b) =>
        b.set(sentinelRef, {
          id: 'seedState',
          seeded: true,
          seededBy: directorUid,
          updatedAt: serverTimestamp(),
        }),
    ],
    'settings/seedState'
  );

  return true;
}
