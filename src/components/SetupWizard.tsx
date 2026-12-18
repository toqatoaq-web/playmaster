import {useState} from 'react';
import {CheckCircle2, Gamepad2, Plus, Sparkles, Trash2} from 'lucide-react';
import {BrandLogoMark} from './ConsoleArtwork';
import {createConsoleUnitsBatch} from '../storage/localDatabase';
import type {ConsoleUnit} from '../types/lounge';

interface SetupWizardProps {
  onComplete: (params: {
    loungeName: string;
    currency: string;
    consoles: ConsoleUnit[];
  }) => void;
}

export function SetupWizard({onComplete}: SetupWizardProps) {
  const [loungeName, setLoungeName] = useState('inPlay Lounge');
  const [currency, setCurrency] = useState('ج.م');

  const [ps5Count, setPs5Count] = useState(4);
  const [ps5Single, setPs5Single] = useState(60);
  const [ps5Multi, setPs5Multi] = useState(80);

  const [ps5VipCount, setPs5VipCount] = useState(1);
  const [ps5VipSingle, setPs5VipSingle] = useState(90);
  const [ps5VipMulti, setPs5VipMulti] = useState(120);

  const [ps4Count, setPs4Count] = useState(4);
  const [ps4Single, setPs4Single] = useState(40);
  const [ps4Multi, setPs4Multi] = useState(55);

  const [billiardCount, setBilliardCount] = useState(1);
  const [billiardSingle, setBilliardSingle] = useState(50);
  const [billiardMulti, setBilliardMulti] = useState(70);

  const [customUnits, setCustomUnits] = useState<ConsoleUnit[]>([]);
  const [useCustomMode, setUseCustomMode] = useState(false);

  const previewCount = useCustomMode
    ? customUnits.length
    : ps5Count + ps5VipCount + ps4Count + billiardCount;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const generated = useCustomMode
      ? customUnits
      : createConsoleUnitsBatch({
          ps5Count,
          ps5SingleRate: ps5Single,
          ps5MultiRate: ps5Multi,
          ps5VipCount,
          ps5VipSingleRate: ps5VipSingle,
          ps5VipMultiRate: ps5VipMulti,
          ps4Count,
          ps4SingleRate: ps4Single,
          ps4MultiRate: ps4Multi,
          billiardCount,
          billiardSingleRate: billiardSingle,
          billiardMultiRate: billiardMulti,
        });

    if (generated.length === 0) return;

    onComplete({
      loungeName: loungeName.trim() || 'inPlay Lounge',
      currency: currency.trim() || 'ج.م',
      consoles: generated,
    });
  };

  const handleAddCustom = () => {
    setCustomUnits((prev) => [
      ...prev,
      {
        id: `unit-${Date.now()}-${prev.length + 1}`,
        name: `PS5-${prev.length + 1}`,
        type: 'PS5',
        singleHourlyRate: 60,
        multiHourlyRate: 80,
        hardware: {
          ipAddress: '',
          binLoaderPort: 9090,
          ftpPort: 2121,
          tvWebhookStartUrl: '',
          tvWebhookStopUrl: '',
          autoControllerSwitch: true,
        },
        activeSession: null,
      },
    ]);
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-slate-100 flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-3xl rounded-2xl bg-[#17191F] border border-[#262934] shadow-2xl overflow-hidden">
        <div className="p-6 md:p-8 border-b border-[#262934] flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogoMark size={52} />
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold text-white">
                إعداد صالتك لأول مرة
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                قاعدة البيانات نظيفة تماماً — أدخل بيانات صالتك وأجهزتك للبدء فوراً.
              </p>
            </div>
          </div>
          <Sparkles className="w-6 h-6 text-[#F5B82E] shrink-0 hidden sm:block" />
        </div>

        <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
          {/* Lounge Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-300 mb-1.5">
                اسم الصالة
              </label>
              <input
                type="text"
                required
                value={loungeName}
                onChange={(e) => setLoungeName(e.target.value)}
                placeholder="مثال: inPlay Lounge"
                className="w-full rounded-xl bg-[#0B0C10] border border-[#262934] px-4 py-2.5 text-white focus:outline-none focus:border-[#F5B82E]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1.5">
                العملة
              </label>
              <input
                type="text"
                required
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                placeholder="ج.م"
                className="w-full rounded-xl bg-[#0B0C10] border border-[#262934] px-4 py-2.5 text-white focus:outline-none focus:border-[#F5B82E]"
              />
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center justify-between gap-4 border-t border-[#262934] pt-5">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Gamepad2 className="w-4 h-4 text-[#F5B82E]" />
              <span>تكوين الأجهزة والأسعار بالساعة</span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!useCustomMode && customUnits.length === 0) {
                  setCustomUnits(
                    createConsoleUnitsBatch({
                      ps5Count,
                      ps5SingleRate: ps5Single,
                      ps5MultiRate: ps5Multi,
                      ps5VipCount,
                      ps5VipSingleRate: ps5VipSingle,
                      ps5VipMultiRate: ps5VipMulti,
                      ps4Count,
                      ps4SingleRate: ps4Single,
                      ps4MultiRate: ps4Multi,
                      billiardCount,
                      billiardSingleRate: billiardSingle,
                      billiardMultiRate: billiardMulti,
                    }),
                  );
                }
                setUseCustomMode(!useCustomMode);
              }}
              className="text-xs font-semibold text-[#F5B82E] hover:underline cursor-pointer"
            >
              {useCustomMode ? 'العودة للإعداد السريع' : 'تخصيص كل جهاز بالاسم'}
            </button>
          </div>

          {!useCustomMode ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* PS5 */}
              <div className="rounded-xl bg-[#0B0C10] border border-[#262934] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">أجهزة PS5</span>
                  <span className="text-xs text-slate-400">عادية</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">العدد</label>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={ps5Count}
                      onChange={(e) => setPs5Count(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">فردي/س</label>
                    <input
                      type="number"
                      min={1}
                      value={ps5Single}
                      onChange={(e) => setPs5Single(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">مالتي/س</label>
                    <input
                      type="number"
                      min={1}
                      value={ps5Multi}
                      onChange={(e) => setPs5Multi(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* PS5 VIP */}
              <div className="rounded-xl bg-[#0B0C10] border border-[#262934] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#F5B82E]">غرف PS5 VIP</span>
                  <span className="text-xs text-slate-400">خاصة</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">العدد</label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={ps5VipCount}
                      onChange={(e) => setPs5VipCount(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">فردي/س</label>
                    <input
                      type="number"
                      min={1}
                      value={ps5VipSingle}
                      onChange={(e) => setPs5VipSingle(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">مالتي/س</label>
                    <input
                      type="number"
                      min={1}
                      value={ps5VipMulti}
                      onChange={(e) => setPs5VipMulti(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* PS4 */}
              <div className="rounded-xl bg-[#0B0C10] border border-[#262934] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">أجهزة PS4</span>
                  <span className="text-xs text-slate-400">عادية / جولد هين</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">العدد</label>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={ps4Count}
                      onChange={(e) => setPs4Count(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">فردي/س</label>
                    <input
                      type="number"
                      min={1}
                      value={ps4Single}
                      onChange={(e) => setPs4Single(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">مالتي/س</label>
                    <input
                      type="number"
                      min={1}
                      value={ps4Multi}
                      onChange={(e) => setPs4Multi(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Billiards */}
              <div className="rounded-xl bg-[#0B0C10] border border-[#262934] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-400">طاولات بلياردو</span>
                  <span className="text-xs text-slate-400">اختياري</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">العدد</label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={billiardCount}
                      onChange={(e) => setBilliardCount(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">فردي/س</label>
                    <input
                      type="number"
                      min={1}
                      value={billiardSingle}
                      onChange={(e) => setBilliardSingle(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">زوجي/س</label>
                    <input
                      type="number"
                      min={1}
                      value={billiardMulti}
                      onChange={(e) => setBilliardMulti(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-2 text-white tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {customUnits.map((unit, idx) => (
                <div
                  key={unit.id}
                  className="grid grid-cols-12 gap-2 items-center rounded-xl bg-[#0B0C10] border border-[#262934] p-2.5"
                >
                  <input
                    type="text"
                    value={unit.name}
                    onChange={(e) =>
                      setCustomUnits((prev) =>
                        prev.map((u, i) => (i === idx ? {...u, name: e.target.value} : u)),
                      )
                    }
                    className="col-span-4 rounded-lg bg-[#17191F] border border-[#262934] px-2.5 py-1.5 text-white"
                  />
                  <select
                    value={unit.type}
                    onChange={(e) =>
                      setCustomUnits((prev) =>
                        prev.map((u, i) =>
                          i === idx ? {...u, type: e.target.value as ConsoleUnit['type']} : u,
                        ),
                      )
                    }
                    className="col-span-3 rounded-lg bg-[#17191F] border border-[#262934] px-2 py-1.5 text-white"
                  >
                    <option value="PS5">PS5</option>
                    <option value="PS5_VIP">PS5 VIP</option>
                    <option value="PS4">PS4</option>
                    <option value="BILLIARD">بلياردو</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={unit.singleHourlyRate}
                    onChange={(e) =>
                      setCustomUnits((prev) =>
                        prev.map((u, i) =>
                          i === idx ? {...u, singleHourlyRate: Number(e.target.value)} : u,
                        ),
                      )
                    }
                    className="col-span-2 rounded-lg bg-[#17191F] border border-[#262934] px-2 py-1.5 text-white tabular-nums"
                    title="سعر الفردي"
                  />
                  <input
                    type="number"
                    min={1}
                    value={unit.multiHourlyRate}
                    onChange={(e) =>
                      setCustomUnits((prev) =>
                        prev.map((u, i) =>
                          i === idx ? {...u, multiHourlyRate: Number(e.target.value)} : u,
                        ),
                      )
                    }
                    className="col-span-2 rounded-lg bg-[#17191F] border border-[#262934] px-2 py-1.5 text-white tabular-nums"
                    title="سعر المالتي"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomUnits((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 flex items-center justify-center p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={handleAddCustom}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F5B82E] hover:underline cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة جهاز جديد</span>
              </button>
            </div>
          )}

          <div className="pt-4 border-t border-[#262934] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-slate-400">
              إجمالي الأجهزة الجاهزة للإنشاء:{' '}
              <span className="font-bold text-white tabular-nums">{previewCount}</span> جهاز
            </div>
            <button
              type="submit"
              disabled={previewCount === 0}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold px-6 py-3 text-sm hover:bg-[#e5a920] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>حفظ وتشغيل النظام</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
