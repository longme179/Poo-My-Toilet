import { useEffect, useState } from "react";
import { getClogTier } from "@shared/catalog";
import type { UnlockState } from "@shared/types";
import { useI18n } from "../i18n/useI18n";
import { NeoBadge, NeoCard, NeoProgress } from "./ui/NeoPrimitives";

interface ClogMeterProps {
  pooCount: number;
  unlockState: UnlockState;
  onCountdownElapsed?: () => void;
}

function splitRemaining(ms: number) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    mins: String(mins).padStart(2, "0"),
    secs: String(secs).padStart(2, "0"),
  };
}

export function ClogMeter({ pooCount, unlockState, onCountdownElapsed }: ClogMeterProps) {
  const { t } = useI18n();
  const clog = getClogTier(pooCount);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const showClock = unlockState.reason === "date_locked" && unlockState.unlocksAt !== null;

  useEffect(() => {
    if (!showClock || !unlockState.unlocksAt) return;
    const interval = window.setInterval(() => {
      const next = Date.now();
      setNowMs(next);
      if (next >= (unlockState.unlocksAt ?? 0)) {
        window.clearInterval(interval);
        onCountdownElapsed?.();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [showClock, unlockState.unlocksAt, onCountdownElapsed]);

  const timeParts = showClock && unlockState.unlocksAt ? splitRemaining(unlockState.unlocksAt - nowMs) : null;

  const progressColor =
    clog.level >= 4
      ? "bg-danger"
      : clog.level >= 3
        ? "bg-accent-pink"
        : clog.level >= 2
          ? "bg-accent-alt"
          : "bg-main";

  return (
    <NeoCard className="p-3.5 sm:p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <NeoBadge variant={clog.level >= 4 ? "danger" : clog.level >= 2 ? "accent" : "default"}>
          {t.clogTiers[clog.key]}
        </NeoBadge>
        <span className="font-mono text-xs font-bold uppercase text-muted-foreground">
          {t.pooCountLabel(pooCount)}
        </span>
      </div>

      <NeoProgress value={clog.progress} colorClass={progressColor} />

      {showClock && timeParts && (
        <div className="mt-3 text-center">
          <div className="mb-2 font-mono text-xs font-bold uppercase text-muted-foreground">
            {t.dateCountdownTitle}
          </div>
          <div className="flex items-center justify-center gap-2">
            {[
              { val: timeParts.days, label: t.days },
              { val: timeParts.hours, label: t.hours },
              { val: timeParts.mins, label: t.mins },
              { val: timeParts.secs, label: t.secs },
            ].map((u) => (
              <div key={u.label} className="flex flex-col items-center gap-1">
                <div className="neo-flip-tile">{u.val}</div>
                <span className="font-mono text-[10px] font-bold uppercase text-muted-foreground">
                  {u.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {unlockState.reason === "clog_locked" && unlockState.remainingCount !== null && (
        <div className="mt-3 rounded-base border-2 border-dashed border-border bg-accent-alt px-3 py-2 text-center text-xs sm:text-sm font-extrabold text-black">
          {t.clogCountdown(unlockState.remainingCount)}
        </div>
      )}

      {unlockState.isUnlocked && pooCount > 0 && (
        <div className="mt-2.5 text-center font-mono text-xs font-bold text-muted-foreground">
          {t.clogCtaUnlocked}
        </div>
      )}
    </NeoCard>
  );
}
