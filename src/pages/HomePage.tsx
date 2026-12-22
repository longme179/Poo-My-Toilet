import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BACKDROPS,
  BOWL_STYLES,
  MAX_CLOG_GOAL,
  MAX_NAME_LEN,
  MAX_PIN_LEN,
  MIN_CLOG_GOAL,
  MIN_PIN_LEN,
  TOPPERS,
  UNLOCK_MODES,
  type BackdropType,
  type BowlStyle,
  type TopperType,
  type UnlockMode,
} from "@shared/catalog";
import type { PooPublic, ToiletPublic } from "@shared/types";
import { ToiletPhysicsStage } from "../components/art/ToiletPhysicsStage";
import { NeoBadge, NeoButton, NeoCard, NeoInput } from "../components/ui/NeoPrimitives";
import { useI18n } from "../i18n/useI18n";
import { api, ApiError } from "../lib/api";
import { playFlush, playPlop, playWaterTap } from "../lib/sound";
import { loadSavedToilets, rememberToilet } from "../lib/storage";

interface HomePageProps {
  backdrop: BackdropType;
  sfxEnabled: boolean;
  onBackdropChange: (next: BackdropType) => void;
  onCreated: (slug: string, ownerToken: string) => void;
  onToast: (msg: string) => void;
  onNavigate: (path: string) => void;
}

function defaultUnlockDateLocal(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function HomePage({
  backdrop,
  sfxEnabled,
  onBackdropChange,
  onCreated,
  onToast,
  onNavigate,
}: HomePageProps) {
  const { t } = useI18n();
  const [ownerName, setOwnerName] = useState("");
  const [bowlStyle, setBowlStyle] = useState<BowlStyle>("classic");
  const [topper, setTopper] = useState<TopperType>("duck");
  const [unlockMode, setUnlockMode] = useState<UnlockMode>("instant");
  const [unlockDateStr, setUnlockDateStr] = useState(defaultUnlockDateLocal);
  const [unlockCount, setUnlockCount] = useState(5);
  const [pin, setPin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existingSlugError, setExistingSlugError] = useState<string | null>(null);
  const [myToilet, setMyToilet] = useState<ToiletPublic | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api
      .getMyToilet()
      .then((res) => {
        if (!cancelled) setMyToilet(res.toilet);
      })
      .catch(() => {
        // Non-fatal: home page still works without device auto-discovery
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const savedToilets = loadSavedToilets().filter((item) => item.slug !== myToilet?.slug);

  // Live side-view physics demo poos on the home customizer
  const previewPoos = useMemo<PooPublic[]>(
    () => [
      {
        id: "demo-1",
        pooType: "classic",
        garnish: "crown",
        senderName: "Demo",
        isAnonymous: false,
        isSecret: false,
        visibility: "readable",
        message: "Splash!",
        slotSeed: 1,
        createdAt: 0,
      },
      {
        id: "demo-2",
        pooType: "golden",
        garnish: "sparkles",
        senderName: "VIP",
        isAnonymous: false,
        isSecret: false,
        visibility: "readable",
        message: "Shiny!",
        slotSeed: 2,
        createdAt: 0,
      },
      {
        id: "demo-3",
        pooType: "unicorn",
        garnish: "none",
        senderName: "Pal",
        isAnonymous: false,
        isSecret: false,
        visibility: "readable",
        message: "Wheee!",
        slotSeed: 3,
        createdAt: 0,
      },
    ],
    [],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setExistingSlugError(null);
    setSubmitting(true);
    try {
      const unlockAt = unlockMode === "date" ? new Date(unlockDateStr).getTime() : null;
      const res = await api.createToilet({
        ownerName,
        bowlStyle,
        topper,
        backdrop,
        unlockMode,
        unlockAt,
        unlockCount: unlockMode === "clog" ? unlockCount : null,
        pin: pin.trim() || undefined,
      });
      rememberToilet({
        slug: res.slug,
        ownerName: res.toilet.ownerName,
        bowlStyle: res.toilet.bowlStyle,
      });
      onCreated(res.slug, res.ownerToken);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "TOILET_LIMIT_REACHED" && err.existingSlug) {
          setExistingSlugError(err.existingSlug);
        }
        setError(err.code === "IP_TOILET_LIMIT" ? t.ipLimitError : err.message);
      } else {
        setError(t.errorGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="pt-1 text-center">
        <h1 className="m-0 mb-1.5 text-3xl sm:text-4xl font-black uppercase tracking-tight">
          {t.appName}
        </h1>
        <p className="m-0 text-sm font-bold text-muted-foreground">{t.tagline}</p>
      </div>

      {/* Passwordless Device Auto-Login Banner for Returning Owners */}
      {myToilet && (
        <NeoCard className="!bg-accent-alt !text-black">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-mono text-[11px] font-black uppercase tracking-wide opacity-80">
                👑 {t.activeToiletBannerTitle}
              </div>
              <div className="truncate text-base sm:text-lg font-black">
                {t.toiletTitle(myToilet.ownerName)} · {t.pooCountLabel(myToilet.pooCount)}
              </div>
            </div>
            <NeoButton
              variant="neutral"
              size="sm"
              className="!bg-white !text-black shrink-0"
              onClick={() => onNavigate(`/t/${myToilet.slug}`)}
            >
              {t.activeToiletOpenCta}
            </NeoButton>
          </div>
        </NeoCard>
      )}

      {/* Live interactive 2D cutaway toilet preview */}
      <ToiletPhysicsStage
        bowlStyle={bowlStyle}
        topper={topper}
        backdrop={backdrop}
        pooCount={3}
        poos={previewPoos}
        onSelectPoo={() => onToast(t.demoPooToast)}
        onSplashSound={(pooType) => (pooType ? playPlop(sfxEnabled, pooType) : playWaterTap(sfxEnabled))}
        onFlushSound={() => playFlush(sfxEnabled)}
      />

      {/* Neobrutalist Customizer Card */}
      <NeoCard>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex items-center justify-between border-b-2 border-border pb-2.5">
            <h2 className="m-0 text-lg font-black uppercase tracking-tight">{t.createTitle}</h2>
            <NeoBadge variant="accent">{t.freeBadge}</NeoBadge>
          </div>

          <div>
            <label
              className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground"
              htmlFor="owner-name"
            >
              {t.ownerNameLabel}
            </label>
            <NeoInput
              id="owner-name"
              maxLength={MAX_NAME_LEN}
              required
              placeholder={t.ownerNamePlaceholder}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
            />
          </div>

          <div>
            <span className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground">
              {t.bowlLabel}
            </span>
            <div className="flex flex-wrap gap-2">
              {BOWL_STYLES.map((b) => (
                <NeoButton
                  key={b}
                  size="sm"
                  variant={bowlStyle === b ? "accent" : "neutral"}
                  onClick={() => setBowlStyle(b)}
                >
                  {t.bowls[b]}
                </NeoButton>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground">
              {t.topperLabel}
            </span>
            <div className="flex flex-wrap gap-2">
              {TOPPERS.map((tp) => (
                <NeoButton
                  key={tp}
                  size="sm"
                  variant={topper === tp ? "accent" : "neutral"}
                  onClick={() => setTopper(tp)}
                >
                  {t.toppers[tp]}
                </NeoButton>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground">
              {t.backdropLabel}
            </span>
            <div className="flex flex-wrap gap-2">
              {BACKDROPS.map((bg) => (
                <NeoButton
                  key={bg}
                  size="sm"
                  variant={backdrop === bg ? "accent" : "neutral"}
                  onClick={() => onBackdropChange(bg)}
                >
                  {t.backdrops[bg]}
                </NeoButton>
              ))}
            </div>
          </div>

          {/* Unlock Mode */}
          <div>
            <span className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground">
              {t.unlockModeLabel}
            </span>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
              {UNLOCK_MODES.map((m) => {
                const active = unlockMode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setUnlockMode(m)}
                    className={`rounded-base border-2 border-border p-2.5 text-center cursor-pointer transition-transform ${
                      active
                        ? "bg-accent-alt text-black shadow-[3px_3px_0_0_#000]"
                        : "bg-background text-foreground hover:bg-main/25"
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-black">{t.unlockModes[m].title}</div>
                    <div className="mt-0.5 text-[10px] font-bold opacity-80">{t.unlockModes[m].desc}</div>
                  </button>
                );
              })}
            </div>

            {unlockMode === "clog" && (
              <div className="mt-3">
                <span className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground">
                  {t.clogGoalLabel}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {[3, 5, 10, 20].map((n) => (
                    <NeoButton
                      key={n}
                      size="sm"
                      variant={unlockCount === n ? "accent" : "neutral"}
                      onClick={() => setUnlockCount(n)}
                    >
                      💩 {n}
                    </NeoButton>
                  ))}
                  <NeoInput
                    type="number"
                    min={MIN_CLOG_GOAL}
                    max={MAX_CLOG_GOAL}
                    value={unlockCount}
                    onChange={(e) =>
                      setUnlockCount(
                        Math.max(MIN_CLOG_GOAL, Math.min(MAX_CLOG_GOAL, Number(e.target.value) || MIN_CLOG_GOAL)),
                      )
                    }
                    className="!w-20 !py-1.5 font-mono text-center"
                    aria-label={t.clogGoalLabel}
                  />
                </div>
              </div>
            )}

            {unlockMode === "date" && (
              <div className="mt-3">
                <label
                  className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground"
                  htmlFor="unlock-date"
                >
                  {t.unlockDateLabel}
                </label>
                <NeoInput
                  id="unlock-date"
                  type="datetime-local"
                  required
                  value={unlockDateStr}
                  onChange={(e) => setUnlockDateStr(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Optional Recovery PIN */}
          <div>
            <label
              className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground"
              htmlFor="recovery-pin"
            >
              {t.pinLabel}
            </label>
            <NeoInput
              id="recovery-pin"
              type="password"
              minLength={MIN_PIN_LEN}
              maxLength={MAX_PIN_LEN}
              placeholder={t.pinPlaceholder}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
            <p className="m-0 mt-1 text-xs font-semibold text-muted-foreground">{t.pinHint}</p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-base border-2 border-border bg-danger px-3 py-2 text-xs sm:text-sm font-extrabold text-white"
            >
              <div>{error}</div>
              {existingSlugError && (
                <NeoButton
                  variant="neutral"
                  size="sm"
                  className="mt-2 !bg-white !text-black"
                  onClick={() => onNavigate(`/t/${existingSlugError}`)}
                >
                  {t.existingToiletCta}
                </NeoButton>
              )}
            </div>
          )}

          <NeoButton type="submit" variant="accent" fullWidth disabled={submitting}>
            {submitting ? t.installing : t.installToiletCta}
          </NeoButton>
          <div className="flex flex-col gap-0.5 text-center font-mono text-[11px] font-bold text-muted-foreground">
            <p className="m-0">⏳ {t.autoExpiryHint}</p>
            <p className="m-0">🔒 {t.onePerIpHint}</p>
          </div>
        </form>
      </NeoCard>

      {/* Returning Owner Recent Toilets */}
      {savedToilets.length > 0 && (
        <NeoCard>
          <span className="mb-2.5 block font-mono text-xs font-bold uppercase text-muted-foreground">
            {t.myToiletsTitle}
          </span>
          <div className="flex flex-col gap-2">
            {savedToilets.map((item) => (
              <NeoButton
                key={item.slug}
                variant="neutral"
                size="sm"
                fullWidth
                className="justify-between"
                onClick={() => onNavigate(`/t/${item.slug}`)}
              >
                <span>🚽 {t.toiletTitle(item.ownerName)}</span>
                <span className="font-mono text-xs opacity-75">/{item.slug} →</span>
              </NeoButton>
            ))}
          </div>
        </NeoCard>
      )}
    </>
  );
}
