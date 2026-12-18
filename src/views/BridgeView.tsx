import {useState} from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Monitor,
  Network,
  Radio,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  generateBridgeNodeScript,
  generateBridgeSetupMarkdown,
} from '../bridgeGenerator/bridgeTemplate';
import type {ConsoleUnit, UserRole} from '../types/lounge';
import {downloadTextFile} from '../utils/export';

interface BridgeViewProps {
  loungeName: string;
  consoles: ConsoleUnit[];
  bridgeWsUrl: string;
  bridgeStatus: 'disconnected' | 'connecting' | 'connected';
  userRole: UserRole;
  onUpdateBridgeUrl: (url: string) => void;
  onUpdateConsoleHardware: (
    consoleId: string,
    hardware: ConsoleUnit['hardware'],
  ) => void;
  onTestGoldHen: (consoleUnit: ConsoleUnit) => void;
  onTestWebhook: (consoleId: string, url: string) => void;
  onOpenTvDisplay: (consoleId: string) => void;
}

export function BridgeView({
  loungeName,
  consoles,
  bridgeWsUrl,
  bridgeStatus,
  userRole,
  onUpdateBridgeUrl,
  onUpdateConsoleHardware,
  onTestGoldHen,
  onTestWebhook,
  onOpenTvDisplay,
}: BridgeViewProps) {
  const [wsInput, setWsInput] = useState(bridgeWsUrl);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const getDisplayUrl = (consoleId: string) => {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}#/display/${encodeURIComponent(consoleId)}`;
  };

  const handleCopyDisplayUrl = async (consoleId: string) => {
    try {
      await navigator.clipboard.writeText(getDisplayUrl(consoleId));
      setCopiedId(consoleId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadBridgeScript = () => {
    const script = generateBridgeNodeScript(consoles, loungeName);
    downloadTextFile('inplay-bridge.js', script, 'application/javascript;charset=utf-8');
  };

  const handleDownloadBridgeGuide = () => {
    const md = generateBridgeSetupMarkdown();
    downloadTextFile('BRIDGE-SETUP.md', md, 'text/markdown;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      {/* Safety Warning Banner */}
      <div className="rounded-2xl bg-amber-50 dark:bg-[#241E0E] border border-amber-300 dark:border-[#F5B82E]/50 p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#F5B82E] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
          <strong className="text-amber-700 dark:text-[#F5B82E]">تنبيه سلامة الأجهزة:</strong>{' '}
          استخدم روابط Webhook للمفاتيح الذكية (Tasmota / Shelly / ESP32) للتحكم في{' '}
          <strong>كهرباء شاشات التلفزيون فقط</strong>. لا تقم أبداً بفصل كهرباء جهاز
          البلايستيشن (PS4 / PS5) مباشرة أثناء التشغيل لتجنب تلف النظام أو وحدة التخزين.
        </div>
      </div>

      {/* Bridge Status + Download Generator Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Network className="w-5 h-5 text-[#F5B82E]" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                اتصال الجسر المحلي (LAN WebSocket Bridge)
              </h2>
            </div>

            <div className="inline-flex items-center gap-2 text-xs font-extrabold">
              {bridgeStatus === 'connected' ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-500">
                  <Wifi className="w-4 h-4" />
                  <span>متصل بالجسر المحلي</span>
                </span>
              ) : bridgeStatus === 'connecting' ? (
                <span className="inline-flex items-center gap-1.5 text-amber-500">
                  <Radio className="w-4 h-4" />
                  <span>جاري المحاولة...</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <WifiOff className="w-4 h-4" />
                  <span>غير متصل</span>
                </span>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            يعمل خادم الجسر المحلي (<code className="font-mono-tabular">inplay-bridge.js</code>) على
            كمبيوتر الكاشير داخل نفس شبكة الراوتر، ليستقبل أوامر المتصفح وينفذ أوامر الشبكة المحلية
            (Tasmota/Shelly + PS4 GoldHEN TCP) ويستقبل أحداث حساسات الأذرع عبر{' '}
            <code className="font-mono-tabular">POST /api/controller-event</code>.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              dir="ltr"
              value={wsInput}
              onChange={(e) => setWsInput(e.target.value)}
              placeholder="ws://localhost:8765"
              className="flex-1 rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3.5 py-2 text-slate-900 dark:text-white font-mono-tabular"
            />
            <button
              type="button"
              onClick={() => onUpdateBridgeUrl(wsInput.trim())}
              className="px-4 py-2 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-xs hover:bg-[#e5a920] cursor-pointer shrink-0"
            >
              حفظ والاتصال
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              توليد وتحميل ملف الجسر الحقيقي
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              يُنشأ السكربت تلقائياً متضمناً عناوين IP ومنافذ الأجهزة وروابط الشاشات المسجلة أدناه.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadBridgeScript}
              className="py-2.5 px-3 rounded-xl bg-[#F5B82E] text-[#0B0C10] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-[#e5a920] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تحميل inplay-bridge.js</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadBridgeGuide}
              className="py-2.5 px-3 rounded-xl border border-slate-300 dark:border-[#262934] text-slate-700 dark:text-slate-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:border-[#F5B82E] cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#F5B82E]" />
              <span>دليل الإعداد (MD)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Per-Console Hardware & TV Display Config */}
      <div className="space-y-3">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
          إعدادات الربط وشاشات Android TV لكل جهاز
        </h3>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {consoles.map((unit) => (
            <div
              key={unit.id}
              className="rounded-2xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-[#262934] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-[#262934] pb-3">
                <div>
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                    {unit.name}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono-tabular" dir="ltr">
                    #/display/{unit.id}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyDisplayUrl(unit.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-[#262934] px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] cursor-pointer"
                  >
                    {copiedId === unit.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === unit.id ? 'تم النسخ' : 'نسخ رابط الشاشة'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTvDisplay(unit.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#F5B82E] text-[#0B0C10] px-2.5 py-1.5 text-xs font-extrabold cursor-pointer"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>فتح الشاشة</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                    IP البلايستيشن
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    disabled={userRole !== 'admin'}
                    value={unit.hardware.ipAddress}
                    onChange={(e) =>
                      onUpdateConsoleHardware(unit.id, {
                        ...unit.hardware,
                        ipAddress: e.target.value,
                      })
                    }
                    placeholder="192.168.1.101"
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                    منفذ BinLoader
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    disabled={userRole !== 'admin'}
                    value={unit.hardware.binLoaderPort}
                    onChange={(e) =>
                      onUpdateConsoleHardware(unit.id, {
                        ...unit.hardware,
                        binLoaderPort: Number(e.target.value) || 9090,
                      })
                    }
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                    منفذ FTP
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    disabled={userRole !== 'admin'}
                    value={unit.hardware.ftpPort}
                    onChange={(e) =>
                      onUpdateConsoleHardware(unit.id, {
                        ...unit.hardware,
                        ftpPort: Number(e.target.value) || 2121,
                      })
                    }
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                    Webhook تشغيل الشاشة (Tasmota/Shelly)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    disabled={userRole !== 'admin'}
                    value={unit.hardware.tvWebhookStartUrl}
                    onChange={(e) =>
                      onUpdateConsoleHardware(unit.id, {
                        ...unit.hardware,
                        tvWebhookStartUrl: e.target.value,
                      })
                    }
                    placeholder="http://192.168.1.201/cm?cmnd=Power%20On"
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                    Webhook إيقاف الشاشة (عند الانتهاء)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    disabled={userRole !== 'admin'}
                    value={unit.hardware.tvWebhookStopUrl}
                    onChange={(e) =>
                      onUpdateConsoleHardware(unit.id, {
                        ...unit.hardware,
                        tvWebhookStopUrl: e.target.value,
                      })
                    }
                    placeholder="http://192.168.1.201/cm?cmnd=Power%20Off"
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0C10] border border-slate-300 dark:border-[#262934] px-3 py-2 text-slate-900 dark:text-white font-mono-tabular disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#262934]">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={userRole !== 'admin'}
                    checked={unit.hardware.autoControllerSwitch}
                    onChange={(e) =>
                      onUpdateConsoleHardware(unit.id, {
                        ...unit.hardware,
                        autoControllerSwitch: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#F5B82E]"
                  />
                  <span>تبديل فردي ⇄ مالتي تلقائياً من حساس الأذرع</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={bridgeStatus !== 'connected' || !unit.hardware.ipAddress}
                    onClick={() => onTestGoldHen(unit)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#262934] text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] disabled:opacity-40 cursor-pointer"
                  >
                    فحص منفذ GoldHEN
                  </button>
                  <button
                    type="button"
                    disabled={bridgeStatus !== 'connected' || !unit.hardware.tvWebhookStartUrl}
                    onClick={() => onTestWebhook(unit.id, unit.hardware.tvWebhookStartUrl)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#262934] text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#F5B82E] disabled:opacity-40 cursor-pointer"
                  >
                    تجربة الشاشة
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
