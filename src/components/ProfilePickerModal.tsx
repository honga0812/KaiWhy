import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Crown,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  UserPlus,
  X,
} from 'lucide-react';
import { AGE_TIER_LABELS, CITY_OPTIONS, t } from '../data/i18n';
import type { AgeTier, ChildAccount, Locale } from '../types/kaiwhy';
import { KaiWhyWordmark } from './KaiWhyWordmark';

export interface ProfilePickerModalProps {
  isOpen: boolean;
  isBlockingLaunch?: boolean;
  locale: Locale;
  isPro: boolean;
  childrenList: ChildAccount[];
  activeChildId: string;
  autoEnterChildId: string | null;
  onSelectChild: (id: string) => void;
  onSetAutoEnter: (id: string | null) => void;
  onAddChild: (input: {
    name: string;
    ageTier: AgeTier;
    city: string;
    avatarEmoji: string;
    photoDataUrl?: string;
  }) => { ok: boolean; requiresPro?: boolean; child?: ChildAccount };
  onUpdateChild?: (
    id: string,
    patch: Partial<Pick<ChildAccount, 'name' | 'ageTier' | 'city' | 'avatarEmoji' | 'photoDataUrl'>>,
  ) => void;
  onOpenPaywall: (feature?: string) => void;
  onClose?: () => void;
}

const ANIMAL_AVATARS = ['🦊', '🐼', '🦁', '🐰', '🦖', '🦉', '🐶', '🐱'];
const AGE_TIERS: AgeTier[] = ['3-5', '6-8', '9+'];

/**
 * Center-crops any uploaded image into a 200x200 square JPEG dataURL via HTML5 <canvas>.
 * 100% local in-browser processing — zero cloud upload, zero PII leakage.
 */
function compressPhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read-failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode-failed'));
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas-unsupported'));
          return;
        }
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ProfilePickerModal: React.FC<ProfilePickerModalProps> = ({
  isOpen,
  isBlockingLaunch = false,
  locale,
  isPro,
  childrenList,
  activeChildId,
  autoEnterChildId,
  onSelectChild,
  onSetAutoEnter,
  onAddChild,
  onUpdateChild,
  onOpenPaywall,
  onClose,
}) => {
  const isTW = locale === 'zh-TW';
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingChildId, setEditingChildId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState('🦊');
  const [photoUpdatedToast, setPhotoUpdatedToast] = useState<string | null>(null);
  const [rememberDefault, setRememberDefault] = useState<boolean>(Boolean(autoEnterChildId));
  const [newName, setNewName] = useState('');
  const [newAgeTier, setNewAgeTier] = useState<AgeTier>('3-5');
  const [newCity, setNewCity] = useState('台北市');
  const [newEmoji, setNewEmoji] = useState('🦊');
  const [newPhotoUrl, setNewPhotoUrl] = useState<string | undefined>(undefined);
  const [createdBanner, setCreatedBanner] = useState<{ name: string; friendCode: string } | null>(
    null,
  );
  const [formHint, setFormHint] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const canAddMore = isPro ? childrenList.length < 5 : childrenList.length < 1;

  const handleChooseChild = (child: ChildAccount) => {
    onSelectChild(child.id);
    if (rememberDefault) {
      onSetAutoEnter(child.id);
    } else if (autoEnterChildId) {
      onSetAutoEnter(null);
    }
    onClose?.();
  };

  const handleToggleRemember = (checked: boolean) => {
    setRememberDefault(checked);
    if (!checked) {
      onSetAutoEnter(null);
    } else if (activeChildId) {
      onSetAutoEnter(activeChildId);
    }
  };

  const handleStartAdd = () => {
    setFormHint(null);
    setCreatedBanner(null);
    if (!isPro && childrenList.length >= 1) {
      onOpenPaywall(
        isTW
          ? 'VIP / Family Pass 最多可建立 5 位小朋友專屬檔案，每位都有獨立圖鑑與好友碼！'
          : 'VIP / Family Pass 最多可建立 5 位小朋友专属档案，每位都有独立图鉴与好友码！',
      );
      return;
    }
    if (childrenList.length >= 5) {
      setFormHint(
        isTW ? '已達到最多 5 位小朋友檔案上限喔！' : '已达到最多 5 位小朋友档案上限哦！',
      );
      return;
    }
    setShowAddForm(true);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressPhotoToDataUrl(file);
      setNewPhotoUrl(dataUrl);
      setFormHint(null);
    } catch {
      setFormHint(
        isTW ? '這張圖片沒辦法讀取，換一張試試看吧！' : '这张图片没办法读取，换一张试试看吧！',
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExistingChildPhotoChange = async (
    child: ChildAccount,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUpdateChild) return;
    try {
      const dataUrl = await compressPhotoToDataUrl(file);
      onUpdateChild(child.id, { photoDataUrl: dataUrl });
      setFormHint(null);
      setPhotoUpdatedToast(
        isTW
          ? `已更新「${child.name}」的專屬大頭貼！（僅存本機裝置）`
          : `已更新「${child.name}」的专属头像照！（仅存本机装置）`,
      );
    } catch {
      setFormHint(
        isTW ? '這張圖片沒辦法讀取，換一張試試看吧！' : '这张图片没办法读取，换一张试试看吧！',
      );
    }
  };

  const handleOpenEditChild = (child: ChildAccount, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingChildId(child.id);
    setEditName(child.name);
    setEditEmoji(child.avatarEmoji || '🦊');
    setFormHint(null);
  };

  const handleSaveEditChild = (child: ChildAccount, e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onUpdateChild) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setFormHint(isTW ? '小朋友名字不能空白喔！' : '小朋友名字不能空白哦！');
      return;
    }
    onUpdateChild(child.id, { name: trimmed, avatarEmoji: editEmoji });
    setEditingChildId(null);
    setFormHint(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setFormHint(isTW ? '請先幫小探險家取個名字吧！' : '请先帮小探险家取个名字吧！');
      return;
    }

    const res = onAddChild({
      name: trimmed,
      ageTier: newAgeTier,
      city: newCity,
      avatarEmoji: newEmoji,
      photoDataUrl: newPhotoUrl,
    });

    if (!res.ok) {
      if (res.requiresPro) {
        onOpenPaywall(
          isTW
            ? 'VIP / Family Pass 最多可建立 5 位小朋友專屬檔案！'
            : 'VIP / Family Pass 最多可建立 5 位小朋友专属档案！',
        );
      }
      return;
    }

    const mintedCode = res.child?.friendCode ?? 'KAI-NEW';
    setCreatedBanner({ name: trimmed, friendCode: mintedCode });
    setShowAddForm(false);
    setNewName('');
    setNewPhotoUrl(undefined);
    setNewEmoji('🦊');
    setFormHint(null);
  };

  const content = (
    <div
      className="storybook-card relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FFFDF7] p-5 sm:p-7 space-y-5 my-auto"
      onClick={(e) => e.stopPropagation()}
      data-testid="profile-picker-modal"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          {isBlockingLaunch && (
            <div className="flex items-center gap-2 mb-1">
              <img src="./logo.png" alt="KaiWhy" className="w-9 h-9 object-contain" />
              <KaiWhyWordmark size="sm" />
            </div>
          )}
          <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B] leading-snug">
            {isTW ? '今天是哪位小探險家？' : '今天是哪位小探险家？'}
          </h2>
          <p className="text-sm sm:text-base font-bold text-[#526277]">
            {isTW
              ? '點選頭像進入專屬好奇心圖鑑與分齡推薦（最多支援 5 位小朋友）'
              : '点选头像进入专属好奇心图鉴与分龄推荐（最多支持 5 位小朋友）'}
          </p>
        </div>

        {!isBlockingLaunch && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-2xl bg-[#FFF7E6] border-2 border-[#E8DFC8] text-[#526277] hover:text-[#1E293B] flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={isTW ? '關閉' : '关闭'}
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Newly Created Child Celebration Banner */}
      {createdBanner && (
        <div
          className="animate-kai-pop rounded-2xl bg-[#ECFDF5] border-2 border-[#2EC4B6]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
          data-testid="child-created-banner"
        >
          <div className="flex items-center gap-2 text-sm sm:text-base font-black text-[#169C8F]">
            <Sparkles className="w-5 h-5 shrink-0" />
            <span>
              {isTW
                ? `歡迎 ${createdBanner.name} 加入！專屬好友碼已誕生：`
                : `欢迎 ${createdBanner.name} 加入！专属好友码已诞生：`}
            </span>
          </div>
          <span className="px-3 py-1 rounded-full bg-white border border-[#2EC4B6] text-sm font-black text-[#1E293B] tracking-wider">
            {createdBanner.friendCode}
          </span>
        </div>
      )}

      {/* Photo Updated Confirmation Toast */}
      {photoUpdatedToast && (
        <div
          className="animate-kai-pop rounded-2xl bg-[#ECFDF5] border-2 border-[#2EC4B6]/60 px-4 py-2.5 flex items-center justify-between gap-2 text-sm font-black text-[#169C8F]"
          data-testid="photo-updated-toast"
        >
          <span className="flex items-center gap-2">
            <Camera className="w-4 h-4 shrink-0" />
            <span>{photoUpdatedToast}</span>
          </span>
          <button
            type="button"
            onClick={() => setPhotoUpdatedToast(null)}
            className="text-xs font-extrabold text-[#526277] hover:text-[#1E293B] cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Children Avatar Grid */}
      {!showAddForm ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {childrenList.map((child) => {
              const isSelected = child.id === activeChildId;
              const isEditing = editingChildId === child.id;
              const ageLabel = t(AGE_TIER_LABELS[child.ageTier].label, locale).split(' · ')[0];
              const uploadInputId = `child-photo-upload-${child.id}`;

              return (
                <div
                  key={child.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (!isEditing) handleChooseChild(child);
                  }}
                  onKeyDown={(e) => {
                    if (!isEditing && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      handleChooseChild(child);
                    }
                  }}
                  className={`group relative rounded-[26px] p-4 text-center border-2 transition-all cursor-pointer flex flex-col items-center gap-2.5 hover:-translate-y-1 ${
                    isSelected
                      ? 'bg-[#EFF8FF] border-[#38BDF8] shadow-[0_6px_0_#BAE6FD]'
                      : 'bg-[#FFFDF7] border-[#EFE4CA] shadow-[0_6px_0_#EFE4CA] hover:bg-[#FFF7E6]'
                  }`}
                  data-testid={`profile-card-${child.id}`}
                >
                  {/* Top-left tiny edit button (rename / switch back to emoji) */}
                  {onUpdateChild && !isEditing && (
                    <button
                      type="button"
                      onClick={(e) => handleOpenEditChild(child, e)}
                      className="absolute top-2.5 left-2.5 w-7 h-7 rounded-full bg-white/90 border border-[#E2D6B8] text-[#526277] hover:text-[#0284C7] hover:border-[#38BDF8] flex items-center justify-center shadow-xs cursor-pointer"
                      title={isTW ? '編輯暱稱或頭像' : '编辑昵称或头像'}
                      aria-label={isTW ? `編輯 ${child.name}` : `编辑 ${child.name}`}
                      data-testid={`edit-child-btn-${child.id}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {isSelected && (
                    <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#2EC4B6] text-white flex items-center justify-center shadow-xs">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  )}

                  {/* Hidden file input for iPhone/iPad Photo Library & Camera */}
                  {onUpdateChild && (
                    <input
                      id={uploadInputId}
                      type="file"
                      accept="image/*"
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => void handleExistingChildPhotoChange(child, e)}
                      className="hidden"
                      data-testid={`child-photo-input-${child.id}`}
                    />
                  )}

                  {/* Big Circular Photo or Emoji Avatar + Camera Badge */}
                  <div className="relative">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-4 border-white shadow-md bg-gradient-to-br from-[#FFF7E6] to-[#EFF8FF] flex items-center justify-center text-4xl sm:text-5xl">
                      {child.photoDataUrl ? (
                        <img
                          src={child.photoDataUrl}
                          alt={child.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{child.avatarEmoji || '🦊'}</span>
                      )}
                    </div>
                    {onUpdateChild && (
                      <label
                        htmlFor={uploadInputId}
                        onClick={(e) => e.stopPropagation()}
                        title={isTW ? '換大頭貼' : '换头像照'}
                        className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-white border-2 border-white shadow-sm flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                      >
                        <Camera className="w-4 h-4" />
                      </label>
                    )}
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleSaveEditChild(child, e)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full space-y-2 pt-1"
                    >
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        maxLength={14}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-white border-2 border-[#38BDF8] text-sm font-bold text-[#1E293B] text-center focus:outline-none"
                      />
                      <div className="flex flex-wrap justify-center gap-1">
                        {ANIMAL_AVATARS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => {
                              setEditEmoji(em);
                              onUpdateChild?.(child.id, {
                                avatarEmoji: em,
                                photoDataUrl: undefined,
                              });
                            }}
                            className={`w-7 h-7 rounded-lg text-base flex items-center justify-center border cursor-pointer ${
                              !child.photoDataUrl && editEmoji === em
                                ? 'bg-[#FFF7E6] border-[#FFB703]'
                                : 'bg-white border-[#EFE4CA]'
                            }`}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                      {child.photoDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateChild?.(child.id, { photoDataUrl: undefined })
                          }
                          className="w-full py-1 rounded-xl bg-[#FFF7E6] border border-[#E8DFC8] text-[11px] font-extrabold text-[#526277] cursor-pointer"
                        >
                          {isTW ? '移除相片（改用動物頭像）' : '移除相片（改用动物头像）'}
                        </button>
                      )}
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingChildId(null);
                          }}
                          className="flex-1 py-1.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-extrabold text-[#526277] cursor-pointer"
                        >
                          {isTW ? '取消' : '取消'}
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-1.5 rounded-xl bg-[#2EC4B6] text-xs font-black text-white cursor-pointer"
                        >
                          {isTW ? '儲存' : '保存'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      {/* Real Child Name + Age Tier */}
                      <div>
                        <p className="text-lg sm:text-xl font-black text-[#1E293B] leading-tight">
                          {child.name}
                        </p>
                        <p className="text-xs font-extrabold text-[#526277] mt-0.5">
                          {ageLabel} · {child.city}
                        </p>
                      </div>

                      {/* Stars + Unique Friend Code Pill */}
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF7E6] border border-[#FFB703]/50 text-xs font-black text-[#9A5B00]">
                          <Star className="w-3 h-3 fill-[#FFB703] text-[#D98A00]" />
                          {child.stars}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] border border-[#CBD5E1] text-[11px] font-black text-[#475569] tracking-wide">
                          {child.friendCode}
                        </span>
                      </div>

                      {/* Clear, Touch-Friendly "📷 換相片" Button on EVERY child card */}
                      {onUpdateChild && (
                        <label
                          htmlFor={uploadInputId}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-0.5 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full bg-white hover:bg-[#EFF8FF] border-2 border-[#38BDF8]/50 text-xs font-black text-[#0284C7] shadow-2xs cursor-pointer transition-colors"
                          data-testid={`change-photo-btn-${child.id}`}
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>{isTW ? '📷 換相片' : '📷 换相片'}</span>
                        </label>
                      )}
                    </>
                  )}
                </div>
              );
            })}

            {/* "+ Add Child (up to 5)" Card */}
            <button
              type="button"
              onClick={handleStartAdd}
              className="rounded-[26px] p-4 border-2 border-dashed border-[#CBD5E1] hover:border-[#38BDF8] bg-[#F8FAFC] hover:bg-[#EFF8FF]/60 transition-all cursor-pointer flex flex-col items-center justify-center gap-2.5 min-h-[210px]"
              data-testid="add-child-btn"
            >
              <div className="w-16 h-16 rounded-full bg-[#FFF7E6] border-2 border-[#FFB703]/60 flex items-center justify-center text-[#D98A00]">
                <Plus className="w-8 h-8 stroke-[3]" />
              </div>
              <div className="text-center">
                <p className="text-base font-black text-[#1E293B]">
                  {isTW ? '＋ 新增小朋友' : '＋ 新增小朋友'}
                </p>
                <p className="text-xs font-bold text-[#526277] mt-0.5">
                  {isTW ? `最多 5 位（目前 ${childrenList.length}/5）` : `最多 5 位（目前 ${childrenList.length}/5）`}
                </p>
              </div>
              {!canAddMore && !isPro && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFB703]/25 text-[#9A5B00] text-xs font-black border border-[#FFB703]/60">
                  <Crown className="w-3.5 h-3.5" />
                  VIP / Family Pass
                </span>
              )}
            </button>
          </div>

          {formHint && (
            <p className="text-sm font-bold text-[#B45309] bg-[#FFF7E6] border border-[#FFB703]/50 rounded-2xl px-4 py-2.5">
              💡 {formHint}
            </p>
          )}

          {/* Remember Default Child Checkbox */}
          <label className="flex items-center gap-3 rounded-2xl bg-[#FFF7E6]/80 border-2 border-[#EFE4CA] px-4 py-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberDefault}
              onChange={(e) => handleToggleRemember(e.target.checked)}
              className="w-5 h-5 accent-[#2EC4B6] rounded cursor-pointer"
              data-testid="remember-default-child-checkbox"
            />
            <span className="text-sm sm:text-base font-extrabold text-[#1E293B]">
              {isTW
                ? '記住預設小朋友（下次開啟自動進入首頁，仍可隨時在頂部切換）'
                : '记住默认小朋友（下次开启自动进入首页，仍可随时在顶部切换）'}
            </span>
          </label>
        </>
      ) : (
        /* Inline Add Child Form with Local Canvas Photo Crop + Animal Avatars */
        <form onSubmit={handleCreateSubmit} className="space-y-4" data-testid="add-child-form">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-[#1E293B] flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#0284C7]" />
              <span>{isTW ? '建立新的小探險家檔案' : '建立新的小探险家档案'}</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setFormHint(null);
              }}
              className="text-sm font-extrabold text-[#526277] hover:text-[#1E293B] cursor-pointer"
            >
              {isTW ? '返回選擇' : '返回选择'}
            </button>
          </div>

          {/* Photo Preview + Upload Button */}
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl bg-[#EFF8FF]/70 border-2 border-[#38BDF8]/30 p-4">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md bg-[#FFF7E6] flex items-center justify-center text-5xl shrink-0">
              {newPhotoUrl ? (
                <img src={newPhotoUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <span>{newEmoji}</span>
              )}
            </div>

            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                  id="child-photo-upload"
                />
                <label
                  htmlFor="child-photo-upload"
                  className="btn-squishy btn-squishy-sky min-h-[46px] px-4 py-2 text-sm cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>{isTW ? '上傳個人大頭照' : '上传个人头像照'}</span>
                </label>

                {newPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => setNewPhotoUrl(undefined)}
                    className="min-h-[44px] px-3 py-1.5 rounded-2xl bg-white border border-[#CBD5E1] text-xs font-extrabold text-[#526277] cursor-pointer"
                  >
                    {isTW ? '改用可愛頭像' : '改用可爱头像'}
                  </button>
                )}
              </div>
              <p className="inline-flex items-center gap-1 text-xs font-bold text-[#169C8F]">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                {isTW
                  ? '自動裁切為 180×180 圓形頭像 · 100% 本機保存、絕不上傳雲端'
                  : '自动裁切为 180×180 圆形头像 · 100% 本机保存、绝不上传云端'}
              </p>
            </div>
          </div>

          {/* 8 Cute Animal Avatar Picker */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-[#526277]">
              {isTW ? '或選一個動物好朋友頭像' : '或选一个动物好朋友头像'}
            </label>
            <div className="flex flex-wrap gap-2">
              {ANIMAL_AVATARS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    setNewEmoji(emoji);
                    setNewPhotoUrl(undefined);
                  }}
                  className={`w-12 h-12 rounded-2xl text-2xl flex items-center justify-center border-2 transition-transform cursor-pointer ${
                    !newPhotoUrl && newEmoji === emoji
                      ? 'bg-[#FFF7E6] border-[#FFB703] scale-110 shadow-sm'
                      : 'bg-white border-[#EFE4CA] hover:bg-[#FFF7E6]'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Name + City */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-black text-[#526277]">
                {isTW ? '小朋友暱稱' : '小朋友昵称'}
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={14}
                placeholder={isTW ? '例如：小柚子、Mia' : '例如：小柚子、Mia'}
                className="w-full min-h-[52px] px-4 rounded-2xl bg-[#FFF7E6] border-2 border-[#E8DFC8] focus:border-[#38BDF8] focus:bg-white focus:outline-none text-base font-bold text-[#1E293B]"
                data-testid="new-child-name-input"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-black text-[#526277]">
                {isTW ? '所在城市（僅用於匿名同城雷達）' : '所在城市（仅用于匿名同城雷达）'}
              </label>
              <select
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                className="w-full min-h-[52px] px-4 rounded-2xl bg-[#FFF7E6] border-2 border-[#E8DFC8] focus:border-[#38BDF8] focus:bg-white focus:outline-none text-base font-bold text-[#1E293B]"
              >
                {CITY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {t(c.label, locale)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Age Tier Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-[#526277]">
              {isTW ? '分齡科普難度' : '分龄科普难度'}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {AGE_TIERS.map((tier) => {
                const info = AGE_TIER_LABELS[tier];
                const active = newAgeTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setNewAgeTier(tier)}
                    className={`min-h-[56px] p-2.5 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-[#ECFDF5] border-[#2EC4B6] text-[#169C8F] shadow-xs'
                        : 'bg-white border-[#EFE4CA] text-[#526277] hover:bg-[#FFF7E6]'
                    }`}
                  >
                    <div className="text-lg">{info.emoji}</div>
                    <div className="text-xs sm:text-sm font-black leading-tight">
                      {t(info.label, locale).split(' · ')[0]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {formHint && (
            <p className="text-sm font-bold text-[#B45309] bg-[#FFF7E6] border border-[#FFB703]/50 rounded-2xl px-4 py-2">
              💡 {formHint}
            </p>
          )}

          {/* Submit */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="btn-squishy btn-squishy-paper min-h-[56px] px-5 text-base"
            >
              {isTW ? '取消' : '取消'}
            </button>
            <button
              type="submit"
              className="btn-squishy btn-squishy-mint flex-1 min-h-[56px] px-5 text-base sm:text-lg"
              data-testid="submit-new-child-btn"
            >
              <Sparkles className="w-5 h-5" />
              <span>{isTW ? '建立檔案並領取專屬好友碼！' : '建立档案并领取专属好友码！'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto ${
        isBlockingLaunch
          ? 'bg-gradient-to-b from-[#FFFDF7] via-[#FFF7E6]/85 to-[#EFF8FF]'
          : 'bg-[#1E293B]/55 backdrop-blur-sm'
      }`}
      role="dialog"
      aria-modal="true"
      onClick={!isBlockingLaunch ? onClose : undefined}
    >
      {content}
    </div>
  );
};
