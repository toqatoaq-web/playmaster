import {useEffect, useRef, useState} from 'react';
import {Clock, Gamepad2, Lock} from 'lucide-react';
import {BrandLogoMark, ControllerLeds} from '../components/ConsoleArtwork';
import type {ConsoleUnit, LoungeDatabase} from '../types/lounge';
import {playSessionExpiredAlert, playSessionStartChime} from '../utils/audio';
import {computeSessionBilling} from '../utils/billing';
import {formatMoney, formatTimerHMS} from '../utils/format';

interface TvDisplayViewProps {
  consoleId: string;
  database: LoungeDatabase;
  nowMs: number;
}

export function TvDisplayView({consoleId, database, nowMs}: TvDisplayViewProps) {
  const {consoles, settings} = database;
  const consoleUnit: ConsoleUnit | undefined = consoles.find(
    (c) => c.id.toLowerCase() === consoleId.toLowerCase(),
  );

  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const lastEventAtRef = useRef<number>(0);
  const lastExpiredSessionRef = useRef<string | null>(null);

  const session = consoleUnit?.activeSession || null;
  const billing =
    consoleUnit && session
      ? computeSessionBilling(
          session,
          consoleUnit.singleHourlyRate,
          consoleUnit.multiHourlyRate,
          nowMs,
        )
      : null;

  // Show top notification banner when a new DisplayEvent arrives
  useEffect(() => {
    const ev = session?.lastDisplayEvent;
    if (ev && ev.at > lastEventAtRef.current) {
      lastEventAtRef.current = ev.at;
      setBannerMessage(ev.message);
      if (ev.type === 'start') {
        playSessionStartChime(settings.soundEnabled);
      }
      const timer = window.setTimeout(() => {
        setBannerMessage(null);
      }, 6500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [session?.lastDisplayEvent, settings.soundEnabled]);

  // Trigger pleasant expiration chime once per expired session
  useEffect(() => {
    if (session && billing?.isExpired && lastExpiredSessionRef.current !== session.id) {
      lastExpiredSessionRef.current = session.id;
      playSessionExpiredAlert(settings.soundEnabled);
    }
    if (!session) {
      lastExpiredSessionRef.current = null;
    }
  }, [session, billing?.isExpired, settings.soundEnabled]);

  if (!consoleUnit) {
    return (
      <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col items-center justify-center p-8 text-center gap-4">
        <BrandLogoMark size={64} />
        <h1 className="text-2xl font-extrabold">{settings.loungeName}</h1>
        <p className="text-slate-400 text-sm">
          لم يتم العثور على شاشة الجهاز المطلوب (<span className="font-mono-tabular">{consoleId}</span>).
        </p>
      </div>
    );
  }

  // Expired Lock Overlay
  if (session && billing?.isExpired) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1F090D] via-[#0B0C10] to-[#17191F] text-white flex flex-col items-center justify-center p-8 text-center">
        <div className="max-w-2xl w-full rounded-3xl bg-[#17191F]/90 border-2 border-red-500 p-10 space-y-6 shadow-[0_0_60px_rgba(239,68,68,0.3)]">
          <div className="w-20 h-20 rounded-full bg-[#F5B82E] text-[#0B0C10] flex items-center justify-center mx-auto">
            <Lock className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <div className="text-sm font-bold text-[#F5B82E]">
              {settings.loungeName} · {consoleUnit.name}
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight">
              انتهى الوقت
            </h1>
            <p className="text-lg sm:text-2xl font-semibold text-slate-200">
              برجاء التوجه للكاشير وتسليم الدراعات
            </p>
          </div>

          <div className="pt-4 border-t border-[#262934] flex flex-wrap items-center justify-center gap-8 text-base">
            <div>
              <span className="text-slate-400">وقت اللعب: </span>
              <strong className="font-mono-tabular text-white">
                {formatTimerHMS(billing.elapsedSeconds)}
              </strong>
            </div>
            <div>
              <span className="text-slate-400">إجمالي الحساب: </span>
              <strong className="font-mono-tabular text-[#F5B82E]">
                {formatMoney(billing.totalCost, settings.currency)}
              </strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col justify-between p-6 sm:p-10 relative overflow-hidden">
      {/* Top Event Notification Toast */}
      {bannerMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-40 max-w-xl w-[92%] rounded-2xl bg-[#17191F]/95 border border-[#F5B82E] px-6 py-4 shadow-2xl flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#F5B82E] text-[#0B0C10] flex items-center justify-center shrink-0">
            <Gamepad2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#F5B82E]">{consoleUnit.name}</div>
            <div className="text-base sm:text-lg font-extrabold text-white">{bannerMessage}</div>
          </div>
        </div>
      )}

      {/* Top Lounge Branding */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <BrandLogoMark size={48} />
          <div>
            <div className="text-xl font-extrabold">{settings.loungeName}</div>
            <div className="text-xs text-slate-400">{consoleUnit.name}</div>
          </div>
        </div>

        {session ? (
          <div className="flex items-center gap-3">
            <ControllerLeds count={session.controllersCount} />
            <span className="text-xs font-extrabold text-[#F5B82E]">
              {session.mode === 'multi' ? 'مالتي' : 'فردي'}
            </span>
          </div>
        ) : (
          <span className="text-sm font-bold text-emerald-400">الجهاز متاح للعب</span>
        )}
      </div>

      {/* Center Display */}
      <div className="my-auto text-center space-y-4">
        {session && billing ? (
          <>
            <div className="text-sm font-semibold text-slate-400">
              {session.isPaused ? 'الجلسة متوقفة مؤقتاً' : 'الجلسة قيد التشغيل'}
            </div>
            <div className="font-mono-tabular text-6xl sm:text-8xl font-bold tracking-tight text-white">
              {formatTimerHMS(billing.elapsedSeconds)}
            </div>
            {billing.remainingSeconds !== null && (
              <div className="inline-flex items-center gap-2 text-lg font-bold text-[#F5B82E] font-mono-tabular">
                <Clock className="w-5 h-5" />
                <span>المتبقي: {formatTimerHMS(billing.remainingSeconds)}</span>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-2">
            <h1 className="text-4xl sm:text-6xl font-extrabold text-white">
              مرحباً بكم في {settings.loungeName}
            </h1>
            <p className="text-lg text-slate-400">
              شاشة {consoleUnit.name} جاهزة لبدء الجلسة
            </p>
          </div>
        )}
      </div>

      {/* Optional Translucent Bottom Timer Bar */}
      {settings.showTvTimerBar && session && billing ? (
        <div className="rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-4">
            <span className="font-bold text-white">{consoleUnit.name}</span>
            <span className="text-slate-400">·</span>
            <ControllerLeds count={session.controllersCount} />
          </div>
          <div className="flex items-center gap-6 font-mono-tabular">
            <span>
              الوقت: <strong className="text-white">{formatTimerHMS(billing.elapsedSeconds)}</strong>
            </span>
            <span>
              الحساب:{' '}
              <strong className="text-[#F5B82E]">
                {formatMoney(billing.totalCost, settings.currency)}
              </strong>
            </span>
          </div>
        </div>
      ) : (
        <div />
      )}
    </div>
  );
}
