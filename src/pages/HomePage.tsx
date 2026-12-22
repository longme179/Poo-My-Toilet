import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BACKDROPS,
  BOWL_STYLES,
  MAX_CLOG_GOAL,
  MAX_NAME_LEN,
  MIN_CLOG_GOAL,
  TOPPERS,
  UNLOCK_MODES,
  type BackdropType,
  type BowlStyle,
  type TopperType,
  type UnlockMode,
} from "@shared/catalog";
import type { AuthUser, PooPublic, ToiletPublic } from "@shared/types";
import { ToiletPhysicsStage } from "../components/art/ToiletPhysicsStage";
import { NeoBadge, NeoButton, NeoCard, NeoInput } from "../components/ui/NeoPrimitives";
import { useI18n } from "../i18n/useI18n";
import { api, ApiError } from "../lib/api";
import { playFlush, playPlop, playWaterTap } from "../lib/sound";
import { loadSavedToilets, rememberToilet } from "../lib/storage";

interface HomePageProps {
  backdrop: BackdropType;
  sfxEnabled: boolean;
  authUser: AuthUser | null;
  authLoaded: boolean;
  myToilet: ToiletPublic | null;
  onBackdropChange: (next: BackdropType) => void;
  onCreated: (slug: string, ownerToken: string) => void;
  onToast: (msg: string) => void;
  onNavigate: (path: string) => void;
}

function isInAppWebView(): boolean {
  if (typeof navigator === "undefined") return false;
  return /FBAN|FBAV|Instagram|Zalo|Line\/|TikTok|; wv\)/i.test(navigator.userAgent);
}

function defaultUnlockDateLocal(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function HomePage({
  backdrop,
  sfxEnabled,
  authUser,
  authLoaded,
  myToilet,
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existingSlugError, setExistingSlugError] = useState<string | null>(null);

  // Pre-fill owner name from Google display name once signed in (still editable!)
  useEffect(() => {
    if (authUser && !ownerName) {
      setOwnerName(authUser.displayName.slice(0, MAX_NAME_LEN));
    }
  }, [authUser, ownerName]);

  const inWebView = useMemo(() => isInAppWebView(), []);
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
        pooType: "bathbomb",
        garnish: "sprout",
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

      {/* Neobrutalist Customizer Card (Google Sign-In required to install a personal toilet) */}
      <NeoCard>
        {!authUser ? (
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between border-b-2 border-border pb-2.5">
              <h2 className="m-0 text-lg font-black uppercase tracking-tight">{t.signInToBuildTitle}</h2>
              <NeoBadge variant="accent">{t.freeBadge}</NeoBadge>
            </div>
            <p className="m-0 text-xs sm:text-sm font-semibold text-muted-foreground">
              {t.signInToBuildDesc}
            </p>
            {inWebView && (
              <div className="rounded-base border-2 border-black bg-[#fff3b0] p-3 text-xs font-bold text-black">
                <p className="m-0 mb-2">⚠️ {t.webViewWarn}</p>
                <NeoButton
                  variant="neutral"
                  size="sm"
                  className="!bg-white !text-black"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(window.location.href);
                      onToast(t.copiedToast);
                    } catch {
                      onToast(window.location.href);
                    }
                  }}
                >
                  📋 {t.copyBtn}
                </NeoButton>
              </div>
            )}
            <a
              href="/api/auth/google/start?returnTo=/"
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-base border-2 border-border bg-white px-4 py-2.5 text-sm sm:text-base font-black text-black neo-snap no-underline"
              aria-disabled={!authLoaded}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
                <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
              <span>{t.googleSignInCta}</span>
            </a>
            <div className="flex flex-col gap-0.5 text-center font-mono text-[11px] font-bold text-muted-foreground">
              <p className="m-0">⏳ {t.autoExpiryHint}</p>
              <p className="m-0">🔒 {t.onePerIpHint}</p>
            </div>
          </div>
        ) : (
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
                  className="gap-1.5"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-3.5 w-3.5 shrink-0 rounded-[3px] border border-black bg-cover bg-center"
                    style={{ backgroundImage: `url(/assets/textures/${b}.webp)` }}
                  />
                  <span>{t.bowls[b]}</span>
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
        )}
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
