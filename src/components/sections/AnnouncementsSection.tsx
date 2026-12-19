import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Video,
  Megaphone,
  Upload,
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
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { formatTimestampUz } from '../../lib/dateUtils';
import { Lightbox, Modal } from '../ui/Modal';
import {
  FIELD_LIMITS,
  type Announcement,
  type MediaType,
} from '../../types/school';

interface AnnouncementsSectionProps {
  announcements: Announcement[];
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export function AnnouncementsSection({
  announcements,
  onNotify,
}: AnnouncementsSectionProps) {
  const { profile, isDirector, isStaff } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Announcement | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [previewType, setPreviewType] = useState<MediaType>('none');
  const [uploading, setUploading] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [lightboxAlt, setLightboxAlt] = useState<string>("E'lon rasmi");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedAnnouncements = useMemo(() => {
    return [...announcements].sort((a, b) => {
      const aTime =
        typeof a.createdAt === 'object' && a.createdAt !== null && 'seconds' in a.createdAt
          ? Number((a.createdAt as { seconds: number }).seconds)
          : 0;
      const bTime =
        typeof b.createdAt === 'object' && b.createdAt !== null && 'seconds' in b.createdAt
          ? Number((b.createdAt as { seconds: number }).seconds)
          : 0;
      return bTime - aTime;
    });
  }, [announcements]);

  const openCreate = () => {
    setEditingItem(null);
    setTitle('');
    setBody('');
    setMediaFile(null);
    setPreviewUrl('');
    setPreviewType('none');
    setModalOpen(true);
  };

  const openEdit = (item: Announcement) => {
    setEditingItem(item);
    setTitle(item.title || '');
    setBody(item.body);
    setMediaFile(null);
    setPreviewUrl(item.mediaUrl || '');
    setPreviewType(item.mediaType || 'none');
    setModalOpen(true);
  };

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      onNotify("Fayl hajmi 25 MB dan oshmasligi kerak.", 'error');
      return;
    }
    if (file.type.startsWith('image/')) {
      setPreviewType('image');
    } else if (file.type.startsWith('video/')) {
      setPreviewType('video');
    } else {
      onNotify("Faqat rasm yoki video fayllar yuklanadi.", 'error');
      return;
    }
    setMediaFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const cleanBody = body.trim().slice(0, FIELD_LIMITS.announcementBodyMax);
    if (!cleanBody) return;

    setUploading(true);
    try {
      let mediaUrl = editingItem?.mediaUrl || '';
      let mediaType: MediaType = editingItem?.mediaType || 'none';
      let mediaStoragePath = editingItem?.mediaStoragePath || '';

      if (mediaFile) {
        const cleanName = mediaFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `announcements/${profile.uid}/${Date.now()}_${cleanName}`;
        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, mediaFile, { contentType: mediaFile.type });
        mediaUrl = await getDownloadURL(storageRef);
        mediaStoragePath = path;
        mediaType = mediaFile.type.startsWith('video/') ? 'video' : 'image';
      } else if (previewType === 'none') {
        mediaUrl = '';
        mediaStoragePath = '';
        mediaType = 'none';
      }

      if (editingItem) {
        await updateDoc(doc(db, 'announcements', editingItem.id), {
          title: title.trim().slice(0, FIELD_LIMITS.announcementTitleMax),
          body: cleanBody,
          mediaUrl,
          mediaType,
          mediaStoragePath,
          updatedAt: serverTimestamp(),
        });
        onNotify("E'lon yangilandi.");
      } else {
        const id = doc(collection(db, 'announcements')).id;
        await setDoc(doc(db, 'announcements', id), {
          id,
          title: title.trim().slice(0, FIELD_LIMITS.announcementTitleMax),
          body: cleanBody,
          mediaUrl,
          mediaType,
          mediaStoragePath,
          authorId: profile.uid,
          authorName: profile.fullName,
          authorRole: profile.role,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify("E'lon joylandi.");
      }
      setModalOpen(false);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('storage/')) {
        onNotify(
          "Rasm/video yuklashda xatolik: Firebase Storage yoqilgani va qoidalar joylanganini tekshiring.",
          'error'
        );
      } else {
        onNotify("E'lonni saqlashda xatolik yuz berdi.", 'error');
      }
      handleFirestoreError(error, OperationType.WRITE, 'announcements');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (item: Announcement) => {
    try {
      await deleteDoc(doc(db, 'announcements', item.id));
      if (item.mediaStoragePath) {
        try {
          await deleteObject(ref(storage, item.mediaStoragePath));
        } catch {
          // Non-fatal if storage object already missing
        }
      }
      onNotify("E'lon o'chirildi.");
    } catch (error) {
      onNotify("E'lonni o'chirishda xatolik.", 'error');
      handleFirestoreError(error, OperationType.DELETE, `announcements/${item.id}`);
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
              E'lonlar va yangiliklar
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Maktab tadbirlari, rasmlar va videolar
            </p>
          </div>

          {isStaff && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={openCreate}
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              E'lon joylash
            </motion.button>
          )}
        </div>

        {sortedAnnouncements.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
            <Megaphone className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">
              Hozircha e'lonlar joylanmagan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {sortedAnnouncements.map((item, idx) => {
              const canEdit = isDirector || (profile && item.authorId === profile.uid);
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05, duration: 0.3 }}
                  className="rounded-2xl bg-slate-50/75 border border-slate-200/80 overflow-hidden flex flex-col"
                >
                  {/* Author & role header */}
                  <div className="px-5 py-4 border-b border-slate-200/70 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.authorName}
                      </p>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 mt-0.5">
                        <span className="font-medium text-[#b91c1c]">
                          {item.authorRole === 'direktor' ? 'Direktor' : "O'qituvchi"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTimestampUz(item.createdAt)}</span>
                      </div>
                    </div>

                    {canEdit && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label="Tahrirlash"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#0f3d2c] hover:bg-white cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          aria-label="O'chirish"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-white cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-5 space-y-3 flex-1">
                    {item.title && (
                      <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                    )}
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {item.body}
                    </p>

                    {item.mediaType === 'image' && item.mediaUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setLightboxSrc(item.mediaUrl || null);
                          setLightboxAlt(item.title || "E'lon rasmi");
                        }}
                        className="block w-full rounded-xl overflow-hidden bg-slate-200 cursor-zoom-in group"
                      >
                        <img
                          src={item.mediaUrl}
                          alt={item.title || "E'lon rasmi"}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-80 object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      </button>
                    )}

                    {item.mediaType === 'video' && item.mediaUrl && (
                      <video
                        src={item.mediaUrl}
                        controls
                        preload="metadata"
                        className="w-full max-h-80 rounded-xl bg-black"
                      />
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Announcement Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? "E'lonni tahrirlash" : "Yangi e'lon joylash"}
        subtitle="Rasm yoki videoni galereyadan yuklash mumkin (max 25 MB)"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Sarlavha (ixtiyoriy)
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.announcementTitleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="masalan: Yangi Yil bayrami dasturi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Matn
            </label>
            <textarea
              rows={5}
              required
              maxLength={FIELD_LIMITS.announcementBodyMax}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="E'lon matnini yozing..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3d2c] resize-none"
            />
          </div>

          <div className="space-y-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFilePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 px-4 rounded-xl border border-dashed border-slate-300 hover:border-[#0f3d2c] bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Galereyadan rasm yoki video tanlash
            </button>

            {previewUrl && previewType === 'image' && (
              <div className="relative rounded-xl overflow-hidden bg-slate-100">
                <img
                  src={previewUrl}
                  alt="Oldindan ko'rish"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-52 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setMediaFile(null);
                    setPreviewUrl('');
                    setPreviewType('none');
                  }}
                  className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/70 text-white text-xs cursor-pointer"
                >
                  Olib tashlash
                </button>
              </div>
            )}

            {previewUrl && previewType === 'video' && (
              <div className="space-y-2">
                <video src={previewUrl} controls className="w-full max-h-52 rounded-xl bg-black" />
                <button
                  type="button"
                  onClick={() => {
                    setMediaFile(null);
                    setPreviewUrl('');
                    setPreviewType('none');
                  }}
                  className="text-xs text-red-700 hover:underline cursor-pointer"
                >
                  Videoni olib tashlash
                </button>
              </div>
            )}

            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5" /> Rasm (lightbox)
              </span>
              <span className="inline-flex items-center gap-1">
                <Video className="w-3.5 h-3.5" /> Video (player)
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0f3d2c] hover:bg-[#14503a] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {uploading ? 'Yuklanmoqda...' : editingItem ? 'Yangilash' : 'Joylashtirish'}
          </button>
        </form>
      </Modal>

      <Lightbox
        src={lightboxSrc}
        alt={lightboxAlt}
        onClose={() => setLightboxSrc(null)}
      />
    </motion.div>
  );
}
