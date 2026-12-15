import React from 'react';
import { X, Volume2, VolumeX, Music, Zap, Bot, RefreshCcw, Settings as SettingsIcon } from 'lucide-react';
import { GameSettings } from '../types/game';
import { soundManager } from '../utils/audio';

interface SettingsModalProps {
  isOpen: boolean;
  settings: GameSettings;
  onUpdateSettings: (newSettings: GameSettings) => void;
  onClearStats: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onUpdateSettings,
  onClearStats,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-slate-800 rounded-xl border border-slate-700">
              <SettingsIcon className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">تنظیمات بازی</h2>
              <p className="text-xs text-slate-400">سفارشی‌سازی موسیقی، صدا، سرعت و هوش مصنوعی</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options */}
        <div className="mt-5 space-y-4">
          {/* Music Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-emerald-400">
                <Music className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">موسیقی بازی</div>
                <div className="text-xs text-slate-400">آهنگ شاد و ریتمیک پس‌زمینه</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !settings.musicEnabled;
                soundManager.setMusicEnabled(next);
                soundManager.playClick();
                onUpdateSettings({ ...settings, musicEnabled: next });
              }}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                settings.musicEnabled ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.musicEnabled ? '-translate-x-6' : '-translate-x-1'
                } absolute top-0.5`}
              />
            </button>
          </div>

          {/* Sound Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-400">
                {settings.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </div>
              <div>
                <div className="text-sm font-bold text-white">جلوه‌های صوتی</div>
                <div className="text-xs text-slate-400">صدای تاس، مهره‌ها و پیروزی</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !settings.soundEnabled;
                soundManager.setSoundEnabled(next);
                if (next) soundManager.playClick();
                onUpdateSettings({ ...settings, soundEnabled: next });
              }}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                settings.soundEnabled ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.soundEnabled ? '-translate-x-6' : '-translate-x-1'
                } absolute top-0.5`}
              />
            </button>
          </div>

          {/* Animation Speed */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-blue-400">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">سرعت حرکت مهره‌ها</div>
                <div className="text-xs text-slate-400">انیمیشن قدم زدن در صفحه</div>
              </div>
            </div>
            <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-700">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onUpdateSettings({ ...settings, animationSpeed: 'normal' });
                }}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  settings.animationSpeed === 'normal'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                عادی
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onUpdateSettings({ ...settings, animationSpeed: 'fast' });
                }}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  settings.animationSpeed === 'fast'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                سریع
              </button>
            </div>
          </div>

          {/* AI Auto-Roll */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-emerald-400">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">تاس خودکار کامپیوتر</div>
                <div className="text-xs text-slate-400">ریختن خودکار تاس در نوبت هوش مصنوعی</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onUpdateSettings({ ...settings, autoRollAI: !settings.autoRollAI });
              }}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                settings.autoRollAI ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.autoRollAI ? '-translate-x-6' : '-translate-x-1'
                } absolute top-0.5`}
              />
            </button>
          </div>

          {/* Auto Move Single Piece */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-purple-400">
                <RefreshCcw className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">حرکت خودکار تک‌مهره</div>
                <div className="text-xs text-slate-400">حرکت فوری اگر فقط ۱ انتخاب ممکن باشد</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onUpdateSettings({ ...settings, autoMoveSinglePiece: !settings.autoMoveSinglePiece });
              }}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                settings.autoMoveSinglePiece ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.autoMoveSinglePiece ? '-translate-x-6' : '-translate-x-1'
                } absolute top-0.5`}
              />
            </button>
          </div>
        </div>

        {/* Clear Data & Close */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
          <ClearStatsButton onClearStats={onClearStats} />
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};

const ClearStatsButton: React.FC<{ onClearStats: () => void }> = ({ onClearStats }) => {
  const [confirming, setConfirming] = React.useState(false);

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            onClearStats();
            soundManager.playClick();
            setConfirming(false);
          }}
          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
        >
          تایید پاک‌سازی
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="text-xs text-slate-400 hover:text-white cursor-pointer"
        >
          انصراف
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="text-xs text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
    >
      پاک کردن آمار بازی‌ها
    </button>
  );
};
