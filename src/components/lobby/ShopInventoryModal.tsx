import React, { useState } from 'react';
import { X, ShoppingCart, Package, Check, Coins, Gem, Sparkles, Crown } from 'lucide-react';
import { BoardTheme, PinStyle, PlayerProfile } from '../../types/game';
import { soundManager } from '../../utils/audio';
import { toPersianDigits } from '../../utils/boardLogic';

interface ShopInventoryModalProps {
  isOpen: boolean;
  initialTab?: 'shop' | 'inventory';
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onClose: () => void;
}

export const ShopInventoryModal: React.FC<ShopInventoryModalProps> = ({
  isOpen,
  initialTab = 'shop',
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const [tab, setTab] = useState<'shop' | 'inventory'>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);

  React.useEffect(() => {
    setTab(initialTab);
    setNotice(null);
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  const pinItems: {
    id: PinStyle;
    name: string;
    desc: string;
    priceDiamonds: number;
    vip?: boolean;
  }[] = [
    { id: 'pin', name: 'مهره کلاسیک پین', desc: 'طراحی اصلی استاندارد منچ', priceDiamonds: 0 },
    {
      id: 'pawn3d',
      name: 'مهره سه‌بعدی سلطنتی',
      desc: 'مهره ایستاده براق با سایه عمیق',
      priceDiamonds: 60,
    },
    {
      id: 'crown_vip',
      name: 'مهره تاج الماس امپراتوری (VIP)',
      desc: 'شاهکار افسانه‌ای با تاج طلایی و هاله الماس روی صفحه بازی',
      priceDiamonds: 320,
      vip: true,
    },
  ];

  const boardItems: {
    id: BoardTheme;
    name: string;
    desc: string;
    priceCoins?: number;
    priceDiamonds?: number;
    vip?: boolean;
  }[] = [
    { id: 'classic', name: 'تخته کلاسیک', desc: 'حاشیه مشکی استاندارد', priceCoins: 0 },
    { id: 'royal', name: 'تخته طلایی رویال', desc: 'قاب طلایی درخشان پادشاهی', priceCoins: 1200 },
    { id: 'emerald', name: 'تخته زمردی', desc: 'قاب زمردی ویژه مسابقات', priceCoins: 1800 },
    {
      id: 'diamond_vip',
      name: 'تخته الماس امپراتوری (افسانه‌ای)',
      desc: 'قاب الماسی درخشان با هاله آبی‌ـ‌طلایی ویژه قهرمانان',
      priceDiamonds: 320,
      vip: true,
    },
  ];

  const handleSelectOrBuyPin = (item: (typeof pinItems)[number]) => {
    const owned = profile.ownedPinStyles.includes(item.id);
    if (owned) {
      soundManager.playClick();
      onUpdateProfile({ ...profile, selectedPinStyle: item.id });
      setNotice(`مهره «${item.name}» فعال شد.`);
      return;
    }
    if (profile.diamonds < item.priceDiamonds) {
      setNotice(`الماس کافی نیست (${toPersianDigits(item.priceDiamonds)} الماس لازم است).`);
      return;
    }
    soundManager.playWinFanfare();
    onUpdateProfile({
      ...profile,
      diamonds: profile.diamonds - item.priceDiamonds,
      ownedPinStyles: [...profile.ownedPinStyles, item.id],
      selectedPinStyle: item.id,
    });
    setNotice(`مهره «${item.name}» خریداری و فعال شد!`);
  };

  const handleSelectOrBuyTheme = (item: (typeof boardItems)[number]) => {
    const owned = profile.ownedBoardThemes.includes(item.id);
    if (owned) {
      soundManager.playClick();
      onUpdateProfile({ ...profile, selectedBoardTheme: item.id });
      setNotice(`قالب «${item.name}» فعال شد.`);
      return;
    }
    if (item.priceDiamonds && item.priceDiamonds > 0) {
      if (profile.diamonds < item.priceDiamonds) {
        setNotice(`الماس کافی نیست (${toPersianDigits(item.priceDiamonds)} الماس لازم است).`);
        return;
      }
      soundManager.playWinFanfare();
      onUpdateProfile({
        ...profile,
        diamonds: profile.diamonds - item.priceDiamonds,
        ownedBoardThemes: [...profile.ownedBoardThemes, item.id],
        selectedBoardTheme: item.id,
      });
      setNotice(`قالب افسانه‌ای «${item.name}» خریداری و فعال شد!`);
      return;
    }

    const coinPrice = item.priceCoins || 0;
    if (profile.coins < coinPrice) {
      setNotice(`سکه کافی نیست (${toPersianDigits(coinPrice)} سکه لازم است).`);
      return;
    }
    soundManager.playSix();
    onUpdateProfile({
      ...profile,
      coins: profile.coins - coinPrice,
      ownedBoardThemes: [...profile.ownedBoardThemes, item.id],
      selectedBoardTheme: item.id,
    });
    setNotice(`قالب «${item.name}» خریداری و فعال شد!`);
  };

  const handleExchangeDiamondsForCoins = (diamondCost: number, coinsGain: number) => {
    if (profile.diamonds < diamondCost) {
      setNotice('الماس کافی برای تبدیل ندارید.');
      return;
    }
    soundManager.playSafe();
    onUpdateProfile({
      ...profile,
      diamonds: profile.diamonds - diamondCost,
      coins: profile.coins + coinsGain,
    });
    setNotice(`${toPersianDigits(coinsGain)} سکه به کیف پول اضافه شد!`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md max-h-[88vh] bg-gradient-to-b from-[#164a9c] to-[#0a275c] border-[3px] border-[#FFD200] rounded-3xl p-5 shadow-2xl text-white flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/15">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-slate-950/50 border border-white/15 text-[#FFD200]">
              {tab === 'shop' ? <ShoppingCart className="w-5 h-5" /> : <Package className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-black">{tab === 'shop' ? 'فروشگاه منچ' : 'انبار و تجهیزات'}</h2>
              <div className="flex items-center gap-3 text-[11px] text-sky-200 font-bold mt-0.5">
                <span className="flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-[#FFD200]" />
                  {toPersianDigits(profile.coins)}
                </span>
                <span className="flex items-center gap-1">
                  <Gem className="w-3.5 h-3.5 text-sky-300" />
                  {toPersianDigits(profile.diamonds)}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1.5 rounded-full bg-slate-950/50 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 mt-3 p-1 bg-slate-950/45 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setTab('shop');
            }}
            className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              tab === 'shop' ? 'bg-[#FFD200] text-slate-950' : 'text-sky-200 hover:text-white'
            }`}
          >
            فروشگاه سکه و الماس
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setTab('inventory');
            }}
            className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              tab === 'inventory' ? 'bg-[#FFD200] text-slate-950' : 'text-sky-200 hover:text-white'
            }`}
          >
            تجهیزات من (Inventory)
          </button>
        </div>

        {notice && (
          <div className="mt-3 p-2 rounded-xl bg-emerald-950/80 border border-emerald-400/50 text-emerald-200 text-xs font-bold text-center">
            {notice}
          </div>
        )}

        <div className="mt-3 space-y-4 overflow-y-auto pr-1">
          {tab === 'shop' && (
            <div>
              <div className="text-xs font-black text-[#FFD200] mb-2">تبدیل الماس به سکه:</div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleExchangeDiamondsForCoins(10, 400)}
                  className="p-3 rounded-2xl bg-slate-950/50 hover:bg-slate-900/80 border border-sky-400/40 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <div className="flex items-center gap-1 text-sm font-black text-[#FFD200]">
                    <Coins className="w-4 h-4" />
                    <span>{toPersianDigits(400)} سکه</span>
                  </div>
                  <div className="text-[11px] text-sky-300 font-bold">۱۰ الماس</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleExchangeDiamondsForCoins(25, 1200)}
                  className="p-3 rounded-2xl bg-slate-950/50 hover:bg-slate-900/80 border border-sky-400/40 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <div className="flex items-center gap-1 text-sm font-black text-[#FFD200]">
                    <Sparkles className="w-4 h-4" />
                    <span>{toPersianDigits(1200)} سکه</span>
                  </div>
                  <div className="text-[11px] text-sky-300 font-bold">۲۵ الماس</div>
                </button>
              </div>
            </div>
          )}

          {/* Pin Styles */}
          <div>
            <div className="text-xs font-black text-sky-200 mb-2">سبک مهره‌ها:</div>
            <div className="space-y-2">
              {pinItems.map((item) => {
                const owned = profile.ownedPinStyles.includes(item.id);
                const selected = profile.selectedPinStyle === item.id;
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                      item.vip
                        ? 'bg-gradient-to-r from-sky-950/80 via-indigo-950/80 to-amber-950/60 border-[#FFD200]/70 shadow-lg'
                        : 'bg-slate-950/50 border-white/15'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-black text-white flex items-center gap-1.5">
                        {item.vip && <Crown className="w-3.5 h-3.5 text-[#FFD200] shrink-0" />}
                        <span>{item.name}</span>
                      </div>
                      <div className="text-[10px] text-sky-200/80 mt-0.5">{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectOrBuyPin(item)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-emerald-500 text-slate-950'
                          : owned
                          ? 'bg-sky-500 text-white'
                          : item.vip
                          ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950'
                          : 'bg-[#FFD200] text-slate-950'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>فعال</span>
                        </>
                      ) : owned ? (
                        <span>انتخاب</span>
                      ) : (
                        <>
                          <Gem className="w-3.5 h-3.5" />
                          <span>{toPersianDigits(item.priceDiamonds)}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Board Themes */}
          <div>
            <div className="text-xs font-black text-sky-200 mb-2">قاب صفحه بازی:</div>
            <div className="space-y-2">
              {boardItems.map((item) => {
                const owned = profile.ownedBoardThemes.includes(item.id);
                const selected = profile.selectedBoardTheme === item.id;
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                      item.vip
                        ? 'bg-gradient-to-r from-sky-950/80 via-cyan-950/80 to-indigo-950/80 border-sky-400/70 shadow-lg'
                        : 'bg-slate-950/50 border-white/15'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-black text-white flex items-center gap-1.5">
                        {item.vip && <Gem className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
                        <span>{item.name}</span>
                      </div>
                      <div className="text-[10px] text-sky-200/80 mt-0.5">{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectOrBuyTheme(item)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-emerald-500 text-slate-950'
                          : owned
                          ? 'bg-sky-500 text-white'
                          : item.priceDiamonds
                          ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950'
                          : 'bg-[#FFD200] text-slate-950'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>فعال</span>
                        </>
                      ) : owned ? (
                        <span>انتخاب</span>
                      ) : item.priceDiamonds ? (
                        <>
                          <Gem className="w-3.5 h-3.5" />
                          <span>{toPersianDigits(item.priceDiamonds)}</span>
                        </>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span>{toPersianDigits(item.priceCoins || 0)}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
