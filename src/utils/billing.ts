import type {ActiveSession, ConsoleUnit, PlayMode, SegmentSummary} from '../types/lounge';

export interface ComputedSessionBilling {
  elapsedSeconds: number;
  remainingSeconds: number | null;
  isExpired: boolean;
  expiredAtMs: number | null;
  singleSeconds: number;
  multiSeconds: number;
  singleCost: number;
  multiCost: number;
  playCost: number;
  cafeCost: number;
  totalCost: number;
  segmentsSummary: SegmentSummary[];
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Computes exact elapsed seconds, remaining seconds, expiration state, and segmented cost
 * strictly from Date.now() timestamps so browser sleep/close never drifts.
 */
export function computeSessionBilling(
  session: ActiveSession,
  singleHourlyRate: number,
  multiHourlyRate: number,
  nowMs: number = Date.now(),
): ComputedSessionBilling {
  const targetLimitMs =
    session.durationLimitMinutes !== null && session.durationLimitMinutes > 0
      ? session.durationLimitMinutes * 60 * 1000
      : null;

  let accumulatedActiveMs = 0;
  let singleMs = 0;
  let multiMs = 0;
  let isExpired = false;
  let expiredAtMs: number | null = null;

  for (const seg of session.segments) {
    if (seg.paused) {
      continue;
    }

    const segStart = seg.startMs;
    const segEnd = seg.endMs ?? nowMs;
    if (segEnd <= segStart) {
      continue;
    }

    const rawDurMs = segEnd - segStart;
    let effectiveMs = rawDurMs;

    if (targetLimitMs !== null) {
      const remainingAllowedMs = Math.max(0, targetLimitMs - accumulatedActiveMs);
      if (rawDurMs >= remainingAllowedMs) {
        effectiveMs = remainingAllowedMs;
        isExpired = true;
        if (expiredAtMs === null) {
          expiredAtMs = segStart + remainingAllowedMs;
        }
      }
    }

    accumulatedActiveMs += effectiveMs;
    if (seg.mode === 'single') {
      singleMs += effectiveMs;
    } else {
      multiMs += effectiveMs;
    }

    if (isExpired) {
      break;
    }
  }

  const elapsedSeconds =
    targetLimitMs !== null && isExpired
      ? Math.round(targetLimitMs / 1000)
      : Math.floor(accumulatedActiveMs / 1000);

  const remainingSeconds =
    targetLimitMs !== null
      ? Math.max(0, Math.ceil((targetLimitMs - accumulatedActiveMs) / 1000))
      : null;

  const singleSeconds = Math.round(singleMs / 1000);
  const multiSeconds = Math.round(multiMs / 1000);
  const singleCost = roundMoney((singleMs / 3600000) * singleHourlyRate);
  const multiCost = roundMoney((multiMs / 3600000) * multiHourlyRate);
  const playCost = roundMoney(singleCost + multiCost);

  const cafeCost = roundMoney(
    session.orders.reduce((sum, order) => sum + order.unitPrice * order.quantity, 0),
  );

  const totalCost = roundMoney(playCost + cafeCost);

  const segmentsSummary: SegmentSummary[] = [];
  if (singleMs > 0) {
    segmentsSummary.push({mode: 'single', seconds: singleSeconds, cost: singleCost});
  }
  if (multiMs > 0) {
    segmentsSummary.push({mode: 'multi', seconds: multiSeconds, cost: multiCost});
  }

  return {
    elapsedSeconds,
    remainingSeconds,
    isExpired,
    expiredAtMs,
    singleSeconds,
    multiSeconds,
    singleCost,
    multiCost,
    playCost,
    cafeCost,
    totalCost,
    segmentsSummary,
  };
}

export function createNewSession(
  consoleId: string,
  mode: PlayMode,
  durationLimitMinutes: number | null,
  nowMs: number = Date.now(),
  customerName?: string,
  loungeName?: string,
): ActiveSession {
  return {
    id: generateId('sess'),
    consoleId,
    startedAt: nowMs,
    mode,
    controllersCount: mode === 'multi' ? 4 : 2,
    durationLimitMinutes,
    segments: [
      {
        id: generateId('seg'),
        mode,
        startMs: nowMs,
        endMs: null,
        paused: false,
      },
    ],
    isPaused: false,
    pausedAt: null,
    orders: [],
    customerName: customerName?.trim() || undefined,
    lastDisplayEvent: {
      type: 'start',
      message: `مرحباً بك في ${loungeName || 'inPlay Lounge'} · تم بدء الوقت`,
      at: nowMs,
    },
  };
}

export function switchSessionMode(
  session: ActiveSession,
  newMode: PlayMode,
  controllersCount?: number,
  nowMs: number = Date.now(),
): ActiveSession {
  if (session.mode === newMode && (controllersCount === undefined || session.controllersCount === controllersCount)) {
    return session;
  }

  const nextControllers = controllersCount ?? (newMode === 'multi' ? 4 : 2);
  const updatedSegments = session.segments.map((seg, idx) =>
    idx === session.segments.length - 1 && !seg.endMs ? {...seg, endMs: nowMs} : seg,
  );

  updatedSegments.push({
    id: generateId('seg'),
    mode: newMode,
    startMs: nowMs,
    endMs: null,
    paused: session.isPaused,
  });

  return {
    ...session,
    mode: newMode,
    controllersCount: nextControllers,
    segments: updatedSegments,
    lastDisplayEvent: {
      type: 'mode_change',
      message:
        newMode === 'multi'
          ? `تم التبديل إلى مالتي (${nextControllers} دراعات)`
          : `تم التبديل إلى فردي (${nextControllers} ذراع)`,
      at: nowMs,
    },
  };
}

export function toggleSessionPause(
  session: ActiveSession,
  nowMs: number = Date.now(),
): ActiveSession {
  const nextPaused = !session.isPaused;
  const updatedSegments = session.segments.map((seg, idx) =>
    idx === session.segments.length - 1 && !seg.endMs ? {...seg, endMs: nowMs} : seg,
  );

  updatedSegments.push({
    id: generateId('seg'),
    mode: session.mode,
    startMs: nowMs,
    endMs: null,
    paused: nextPaused,
  });

  return {
    ...session,
    isPaused: nextPaused,
    pausedAt: nextPaused ? nowMs : null,
    segments: updatedSegments,
  };
}

export function extendSessionDuration(
  consoleUnit: ConsoleUnit,
  extraMinutes: number | null,
  nowMs: number = Date.now(),
): ActiveSession | null {
  const session = consoleUnit.activeSession;
  if (!session) return null;

  const billing = computeSessionBilling(
    session,
    consoleUnit.singleHourlyRate,
    consoleUnit.multiHourlyRate,
    nowMs,
  );

  let updatedSegments = [...session.segments];

  // If already expired, freeze active segment at expiredAtMs and insert a paused gap until nowMs
  if (billing.isExpired && billing.expiredAtMs !== null) {
    updatedSegments = updatedSegments.map((seg, idx) =>
      idx === updatedSegments.length - 1 && !seg.endMs
        ? {...seg, endMs: billing.expiredAtMs}
        : seg,
    );
    if (nowMs > billing.expiredAtMs) {
      updatedSegments.push({
        id: generateId('seg'),
        mode: session.mode,
        startMs: billing.expiredAtMs,
        endMs: nowMs,
        paused: true,
      });
    }
    updatedSegments.push({
      id: generateId('seg'),
      mode: session.mode,
      startMs: nowMs,
      endMs: null,
      paused: false,
    });
  }

  const nextDuration =
    extraMinutes === null
      ? null
      : (session.durationLimitMinutes ?? Math.ceil(billing.elapsedSeconds / 60)) + extraMinutes;

  return {
    ...session,
    isPaused: false,
    pausedAt: null,
    durationLimitMinutes: nextDuration,
    segments: updatedSegments,
    lastDisplayEvent: {
      type: 'extend',
      message:
        extraMinutes === null
          ? 'تم تحويل الجلسة إلى وقت مفتوح'
          : `تم تمديد الوقت +${extraMinutes} دقيقة`,
      at: nowMs,
    },
  };
}
