import React from 'react';
import { X, Shield, Swords, Sparkles, Trophy, ArrowRight, Dices } from 'lucide-react';
import { soundManager } from '../utils/audio';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const rulesList = [
    {
      icon: <Dices className="w-5 h-5 text-amber-400" />,
      title: 'خروج از پایگاه با عدد ۶',
      desc: 'در آغاز بازی، مهره‌ها در پایگاه قرار دارند. برای خارج کردن هر مهره و قرار دادن آن در خانه شروع، باید تاس عدد ۶ بیاورید.',
    },
    {
      icon: <Sparkles className="w-5 h-5 text-emerald-400" />,
      title: 'جایزه ۶ و قانون سه شیش متوالی',
      desc: 'با آوردن ۶ یک نوبت اضافه می‌گیرید، اما فقط تا دو بار پشت سر هم مجاز است؛ اگر بار سوم ۶ بیاورید، ۶ سوم قبول نیست و نوبت به نفر بعدی می‌رود. در مار و پله با عدد ۱ از قفل خارج می‌شوید و با ۶ نوبت اضافه ندارید.',
    },
    {
      icon: <Swords className="w-5 h-5 text-rose-400" />,
      title: 'زدن مهره حریف',
      desc: 'اگر با شماره تاس روی خانه‌ای فرود بیایید که مهره حریف در آن قرار دارد، مهره حریف زده شده و به پایگاه خود بازمی‌گردد.',
    },
    {
      icon: <Shield className="w-5 h-5 text-blue-400" />,
      title: 'خانه‌های امن (ستاره‌دار و شروع)',
      desc: 'خانه‌های شروع هر رنگ و خانه‌های ستاره‌دار (★) امن هستند. مهره‌هایی که در این خانه‌ها قرار دارند هرگز توسط حریفان زده نمی‌شوند.',
    },
    {
      icon: <ArrowRight className="w-5 h-5 text-purple-400" />,
      title: 'مسیر اختصاصی و ورود به مقصد',
      desc: 'پس از یک دور کامل در زمین، مهره وارد ستون رنگی اختصاصی خود می‌شود. برای ورود نهایی به خانه مرکزی (مقصد)، باید شماره تاس دقیقاً برابر با فاصله تا خانه پایانی باشد.',
    },
    {
      icon: <Trophy className="w-5 h-5 text-yellow-400" />,
      title: 'پایان بازی و تعیین برنده',
      desc: 'اولین بازیکنی که هر چهار مهره خود را به مرکز صفحه برساند برنده مسابقه است. سایر بازیکنان می‌توانند برای کسب رتبه‌های دوم و سوم رقابت را ادامه دهند.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg max-h-[90vh] bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl">
              <Trophy className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">راهنما و قوانین بازی منچ</h2>
              <p className="text-xs text-slate-400">قوانین استاندارد و رسمی منچ کلاسیک</p>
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

        {/* Rules Grid */}
        <div className="mt-4 space-y-3">
          {rulesList.map((item, idx) => (
            <div
              key={`rule-${idx}`}
              className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 flex items-start gap-3.5 transition-colors hover:bg-slate-800"
            >
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 shrink-0 mt-0.5">
                {item.icon}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-200">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Close Button */}
        <div className="mt-6">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
          >
            متوجه شدم، بزن بریم بازی!
          </button>
        </div>
      </div>
    </div>
  );
};
