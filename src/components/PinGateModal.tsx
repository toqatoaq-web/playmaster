import {useState} from 'react';
import {Lock, ShieldCheck, UserCheck, X} from 'lucide-react';
import {hashPin} from '../utils/crypto';
import type {SecuritySettings, UserRole} from '../types/lounge';

interface PinGateModalProps {
  security: SecuritySettings;
  currentRole: UserRole;
  onSwitchRole: (role: UserRole) => void;
  onClose: () => void;
}

export function PinGateModal({
  security,
  currentRole,
  onSwitchRole,
  onClose,
}: PinGateModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [targetRole, setTargetRole] = useState<UserRole>(
    currentRole === 'admin' ? 'cashier' : 'admin',
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!security.pinEnabled) {
      onSwitchRole(targetRole);
      onClose();
      return;
    }

    const hashed = await hashPin(pin);
    if (targetRole === 'admin') {
      if (hashed && hashed === security.adminPinHash) {
        onSwitchRole('admin');
        onClose();
      } else {
        setError('رمز المدير (Admin PIN) غير صحيح');
      }
    } else {
      if (!security.cashierPinHash || hashed === security.cashierPinHash || hashed === security.adminPinHash) {
        onSwitchRole('cashier');
        onClose();
      } else {
        setError('رمز الكاشير غير صحيح');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#F5B82E]" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              تبديل الصلاحية والحساب
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262934] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setTargetRole('admin');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                targetRole === 'admin'
                  ? 'border-[#F5B82E] bg-[#F5B82E]/15 text-[#F5B82E]'
                  : 'border-slate-200 dark:border-[#262934] text-slate-600 dark:text-slate-300'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>مدير / مالك</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetRole('cashier');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                targetRole === 'cashier'
                  ? 'border-[#F5B82E] bg-[#F5B82E]/15 text-[#F5B82E]'
                  : 'border-slate-200 dark:border-[#262934] text-slate-600 dark:text-slate-300'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>كاشير</span>
            </button>
          </div>

          {security.pinEnabled ? (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                أدخل رمز PIN للوصول لصلاحية {targetRole === 'admin' ? 'المدير' : 'الكاشير'}
              </label>
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                className="w-full text-center tracking-[0.4em] font-mono-tabular rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-[#F5B82E]"
              />
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              قفل PIN غير مفعّل حالياً (يمكنك تفعيله من الإعدادات). سيتم التبديل مباشرة.
            </p>
          )}

          {error && <p className="text-xs font-semibold text-red-500">{error}</p>}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-sm hover:bg-[#e5a920] transition-colors cursor-pointer"
          >
            تأكيد الدخول
          </button>
        </form>
      </div>
    </div>
  );
}
