import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, loginToEmail, handleFirestoreError, OperationType } from '../lib/firebase';
import { ensureInitialSchoolData } from '../lib/seed';
import {
  BOOTSTRAP_DIRECTOR_LOGIN,
  BOOTSTRAP_DIRECTOR_PASSWORD,
  type UserProfile,
} from '../types/school';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isDirector: boolean;
  isTeacher: boolean;
  isStaff: boolean;
  seeding: boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  runSeedIfNeeded: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function translateAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return "Login yoki parol noto'g'ri.";
    case 'auth/invalid-email':
      return "Login formati noto'g'ri (kamida 3 ta belgi, lotin harflari va raqamlar).";
    case 'auth/too-many-requests':
      return "Juda ko'p urinish bo'ldi. Biroz kutib, qayta urinib ko'ring.";
    case 'auth/operation-not-allowed':
      return "Firebase Console -> Authentication -> Sign-in method bo'limida Email/Password usulini yoqing.";
    case 'auth/network-request-failed':
      return "Internet aloqasini tekshiring va qayta urinib ko'ring.";
    case 'auth/email-already-in-use':
      return "Bu login allaqachon ro'yxatdan o'tgan.";
    case 'auth/weak-password':
      return "Parol kamida 6 ta belgidan iborat bo'lishi kerak.";
    default:
      return "Tizimga kirishda xatolik yuz berdi. Qayta urinib ko'ring.";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadUserProfile = useCallback(async (firebaseUser: User | null): Promise<UserProfile | null> => {
    if (!firebaseUser) {
      setProfile(null);
      return null;
    }
    const path = `users/${firebaseUser.uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile(data);
        return data;
      }

      // First-time bootstrap for direktor_login profile document if missing
      const directorEmail = loginToEmail(BOOTSTRAP_DIRECTOR_LOGIN);
      if (firebaseUser.email?.toLowerCase() === directorEmail) {
        const newDirectorProfile: UserProfile = {
          uid: firebaseUser.uid,
          login: BOOTSTRAP_DIRECTOR_LOGIN,
          email: directorEmail,
          fullName: 'Maktab Direktori',
          role: 'direktor',
          assignedClassId: '',
          assignedSubjects: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'users', firebaseUser.uid), newDirectorProfile);
        setProfile({ ...newDirectorProfile, createdAt: new Date(), updatedAt: new Date() });
        return newDirectorProfile;
      }

      setProfile(null);
      return null;
    } catch (error) {
      console.error('Profilni yuklashda xatolik:', error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        try {
          await loadUserProfile(fbUser);
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserProfile]);

  const runSeedIfNeeded = useCallback(async (): Promise<boolean> => {
    if (!user || profile?.role !== 'direktor') return false;
    setSeeding(true);
    try {
      return await ensureInitialSchoolData(user.uid);
    } finally {
      setSeeding(false);
    }
  }, [user, profile?.role]);

  const login = useCallback(
    async (username: string, password: string): Promise<{ ok: boolean; message?: string }> => {
      const cleanLogin = username.trim().toLowerCase();
      if (cleanLogin.length < 3) {
        return { ok: false, message: "Login kamida 3 ta belgidan iborat bo'lishi kerak." };
      }
      if (password.length < 6) {
        return { ok: false, message: "Parol kamida 6 ta belgidan iborat bo'lishi kerak." };
      }

      const email = loginToEmail(cleanLogin);

      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const loaded = await loadUserProfile(cred.user);
        if (!loaded) {
          await signOut(auth);
          return {
            ok: false,
            message: "Bu akkaunt uchun maktab profili topilmadi yoki direktor tomonidan o'chirilgan.",
          };
        }
        if (loaded.role === 'direktor') {
          setSeeding(true);
          try {
            await ensureInitialSchoolData(cred.user.uid);
          } catch (seedErr) {
            console.error("Boshlang'ich ma'lumotlarni yuklashda xatolik:", seedErr);
          } finally {
            setSeeding(false);
          }
        }
        return { ok: true };
      } catch (err: unknown) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code: unknown }).code)
            : '';

        // Auto-create the first director account once if it doesn't exist yet
        if (
          cleanLogin === BOOTSTRAP_DIRECTOR_LOGIN &&
          password === BOOTSTRAP_DIRECTOR_PASSWORD &&
          (code === 'auth/user-not-found' || code === 'auth/invalid-credential')
        ) {
          try {
            const cred = await createUserWithEmailAndPassword(auth, email, password);
            const directorProfile: UserProfile = {
              uid: cred.user.uid,
              login: BOOTSTRAP_DIRECTOR_LOGIN,
              email,
              fullName: 'Maktab Direktori',
              role: 'direktor',
              assignedClassId: '',
              assignedSubjects: [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(doc(db, 'users', cred.user.uid), directorProfile);
            setProfile({ ...directorProfile, createdAt: new Date(), updatedAt: new Date() });

            setSeeding(true);
            try {
              await ensureInitialSchoolData(cred.user.uid);
            } finally {
              setSeeding(false);
            }
            return { ok: true };
          } catch (createErr: unknown) {
            const createCode =
              typeof createErr === 'object' && createErr !== null && 'code' in createErr
                ? String((createErr as { code: unknown }).code)
                : '';
            if (createCode === 'auth/email-already-in-use') {
              return { ok: false, message: "Login yoki parol noto'g'ri." };
            }
            return { ok: false, message: translateAuthError(createCode) };
          }
        }

        return { ok: false, message: translateAuthError(code) };
      }
    },
    [loadUserProfile]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadUserProfile(auth.currentUser);
    }
  }, [loadUserProfile]);

  const isDirector = profile?.role === 'direktor';
  const isTeacher = profile?.role === 'oqituvchi';
  const isStaff = isDirector || isTeacher;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isDirector,
        isTeacher,
        isStaff,
        seeding,
        login,
        logout,
        refreshProfile,
        runSeedIfNeeded,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth AuthProvider ichida ishlatilishi kerak');
  }
  return ctx;
}
