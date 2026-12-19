import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Lock, User, LogIn, Eye, EyeOff } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { useAuth } from '../../contexts/AuthContext';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function LoginModal({ open, onClose, onSuccess }: LoginModalProps) {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await login(username, password);
      if (res.ok) {
        setUsername('');
        setPassword('');
        onClose();
        onSuccess?.();
      } else {
        setErrorMsg(res.message || "Login yoki parol noto'g'ri.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tizimga kirish"
      subtitle="Direktor va o'qituvchilar uchun shaxsiy kabinet"
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="sms-login"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Login
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="sms-login"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="masalan: direktor_login"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c] focus:bg-white transition-all"
            />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tizim loginni ichki elektron manzilga avtomatik aylantiradi.
          </p>
        </div>

        <div>
          <label
            htmlFor="sms-password"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Parol
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="sms-password"
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Parolni kiriting"
              className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c] focus:bg-white transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? "Parolni yashirish" : "Parolni ko'rsatish"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium"
          >
            {errorMsg}
          </motion.div>
        )}

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={submitting}
          className="w-full py-3 px-4 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          {submitting ? 'Tekshirilmoqda...' : 'Kirish'}
        </motion.button>
      </form>
    </Modal>
  );
}
