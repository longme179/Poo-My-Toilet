import { useCallback, useEffect, useRef, useState } from "react";
import type { BackdropType } from "@shared/catalog";
import type { AuthUser, DropPooResponse, PooPublic, ToiletPublic } from "@shared/types";
import { PooSprite } from "../components/art/PooSprite";
import {
  ToiletPhysicsStage,
  type ToiletPhysicsStageHandle,
} from "../components/art/ToiletPhysicsStage";
import { ClogMeter } from "../components/ClogMeter";
import { DropPooModal } from "../components/DropPooModal";
import { OwnerKeySheet } from "../components/OwnerKeySheet";
import { ToiletPaperModal } from "../components/ToiletPaperModal";
import { NeoBadge, NeoButton, NeoCard } from "../components/ui/NeoPrimitives";
import { useI18n } from "../i18n/useI18n";
import { api, ApiError } from "../lib/api";
import { playFlush, playPaperUnroll, playPlop, playWaterTap } from "../lib/sound";
import { forgetToilet, rememberToilet } from "../lib/storage";
import { downloadInviteStoryCard } from "../lib/storyCard";
import { NotFoundPage } from "./NotFoundPage";

interface ToiletPageProps {
  slug: string;
  authUser: AuthUser | null;
  initialOwnerToken: string | null;
  justCreated: boolean;
  sfxEnabled: boolean;
  onClearFreshToken?: () => void;
  onToiletDeleted?: () => void;
  onBackdropResolved: (backdrop: BackdropType) => void;
  onToast: (msg: string) => void;
  onNavigate: (path: string) => void;
}

export function ToiletPage({
  slug,
  authUser,
  initialOwnerToken,
  justCreated,
  sfxEnabled,
  onClearFreshToken,
  onToiletDeleted,
  onBackdropResolved,
  onToast,
  onNavigate,
}: ToiletPageProps) {
  const { lang, t } = useI18n();
  const stageRef = useRef<ToiletPhysicsStageHandle | null>(null);

  const [toilet, setToilet] = useState<ToiletPublic | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [poos, setPoos] = useState<PooPublic[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Ephemeral one-time in-memory display right after creation (never stored in localStorage)
  const [ownerToken, setOwnerToken] = useState<string | null>(() => initialOwnerToken);
  const [dropOpen, setDropOpen] = useState(false);
  const [ownerSheetOpen, setOwnerSheetOpen] = useState(justCreated);
  const [notesDrawerOpen, setNotesDrawerOpen] = useState(false);
  const [selectedPoo, setSelectedPoo] = useState<PooPublic | null>(null);

  const shareUrl = `${window.location.origin}/t/${slug}`;

  const loadData = useCallback(
    async (targetPage: number) => {
      try {
        // Single combined Worker request returning both toilet metadata & paged poos!
        const view = await api.getToiletView(slug, targetPage);
        setToilet(view.toilet);
        setNotFound(false);
        onBackdropResolved(view.toilet.backdrop);
        setPoos(view.poos.items);
        setPage(view.poos.page);
        setTotalPages(view.poos.totalPages);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else {
          onToast(err instanceof Error ? err.message : t.errorGeneric);
        }
      } finally {
        setLoading(false);
      }
    },
    [slug, onBackdropResolved, onToast, t.errorGeneric],
  );

  // Sync browser tab title cleanly since browser navigations serve static index.html
  useEffect(() => {
    if (!toilet) return;
    document.title = `💩 ${t.toiletTitle(toilet.ownerName)} — ${t.appName}`;
    return () => {
      document.title = `${t.appName}`;
    };
  }, [toilet, t]);

  // Claim #key= from URL hash once, exchange for HttpOnly cookie, and immediately strip hash
  useEffect(() => {
    let cancelled = false;
    async function init() {
      setLoading(true);
      const hashMatch = window.location.hash.match(/key=([A-Za-z0-9_-]{16,128})/);
      if (hashMatch) {
        const keyFromHash = hashMatch[1];
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        try {
          const authRes = await api.authOwner(slug, { ownerToken: keyFromHash });
          if (!cancelled) {
            rememberToilet({
              slug,
              ownerName: authRes.toilet.ownerName,
              bowlStyle: authRes.toilet.bowlStyle,
            });
            onToast(t.pinSuccessToast);
          }
        } catch {
          // Ignore invalid hash key and still load public toilet view
        }
      }
      if (!cancelled) {
        await loadData(1);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [slug, loadData, onToast, t.pinSuccessToast]);

  const handleDropped = (result: DropPooResponse) => {
    playPlop(sfxEnabled, result.poo.pooType);
    onToast(t.dropSuccessToast);
    const wasLocked = toilet ? !toilet.unlockState.isUnlocked : false;
    setToilet((prev) =>
      prev
        ? {
            ...prev,
            pooCount: result.pooCount,
            unlockState: result.unlockState,
          }
        : prev,
    );
    setPoos((prev) => [result.poo, ...prev]);

    // If this drop just unlocked a Clog-Goal toilet, refresh full messages in-place without re-dropping the pile!
    if (wasLocked && result.unlockState.isUnlocked) {
      void loadData(page);
    }
  };

  const handleSelectPoo = (poo: PooPublic) => {
    playPaperUnroll(sfxEnabled);
    setSelectedPoo(poo);
  };

  const handleFlushSinglePoo = async (poo: PooPublic) => {
    setSelectedPoo(null);
    try {
      const apiPromise = api.flushPoo(slug, poo.id);
      stageRef.current?.flushSinglePoo(poo.id, () => {
        // After visual drain completes, sync state cleanly
        void apiPromise
          .then((res) => {
            onToast(t.tpFlushedToast);
            setPoos((prev) => prev.filter((p) => p.id !== poo.id));
            setToilet((prev) => (prev ? { ...prev, pooCount: res.pooCount } : prev));
            void loadData(page);
          })
          .catch((err) => {
            onToast(err instanceof ApiError ? err.message : t.errorGeneric);
          });
      });
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.errorGeneric);
    }
  };

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      onToast(t.copiedToast);
    } catch {
      onToast(shareUrl);
    }
  };

  const handleStoryCard = () => {
    if (!toilet) return;
    downloadInviteStoryCard(toilet, shareUrl, lang);
    onToast(t.cardSavedToast);
  };

  const handleLogout = async () => {
    setOwnerToken(null);
    onClearFreshToken?.();
    await api.logoutOwner(slug);
    setOwnerSheetOpen(false);
    await loadData(page);
  };

  if (loading) {
    return (
      <NeoCard className="py-10 text-center font-mono text-lg font-black">
        {t.loadingToilet}
      </NeoCard>
    );
  }

  if (notFound || !toilet) {
    return <NotFoundPage onHome={() => onNavigate("/")} />;
  }

  return (
    <>
      <div className="text-center">
        <h1 className="m-0 text-2xl sm:text-3xl font-black uppercase tracking-tight">
          {t.toiletTitle(toilet.ownerName)}
        </h1>
        {toilet.isClosed && (
          <div className="mt-2 flex justify-center">
            <NeoBadge variant="danger">{t.stallClosedBanner}</NeoBadge>
          </div>
        )}
      </div>

      <ClogMeter
        pooCount={toilet.pooCount}
        unlockState={toilet.unlockState}
        onCountdownElapsed={() => void loadData(page)}
      />

      {/* 2D Side-View Cross-Section Toilet with Real Rigid-Body Physics & Water Ripples */}
      <ToiletPhysicsStage
        ref={stageRef}
        bowlStyle={toilet.bowlStyle}
        topper={toilet.topper}
        backdrop={toilet.backdrop}
        pooCount={toilet.pooCount}
        poos={poos}
        interactive
        onSelectPoo={handleSelectPoo}
        onSplashSound={(pooType) => (pooType ? playPlop(sfxEnabled, pooType) : playWaterTap(sfxEnabled))}
        onFlushSound={() => playFlush(sfxEnabled)}
      />

      {toilet.pooCount === 0 && (
        <div className="rounded-base border-2 border-dashed border-border bg-secondary-background px-3 py-2 text-center text-xs sm:text-sm font-extrabold text-muted-foreground">
          {t.emptyBowlPrompt}
        </div>
      )}

      {/* Physics & Notes Utility Strip */}
      <div className="grid grid-cols-2 gap-2.5">
        <NeoButton
          variant="neutral"
          size="sm"
          onClick={() => stageRef.current?.triggerFlush()}
        >
          {t.flushHandleCta}
        </NeoButton>
        <NeoButton
          variant={notesDrawerOpen ? "accent" : "neutral"}
          size="sm"
          onClick={() => setNotesDrawerOpen((v) => !v)}
        >
          {t.notesListCta(poos.length)}
        </NeoButton>
      </div>

      {/* Collapsible Brutalist Notes Directory (great for reading buried poos in huge piles!) */}
      {notesDrawerOpen && poos.length > 0 && (
        <NeoCard className="p-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
            {poos.map((poo) => {
              const name = poo.isAnonymous ? t.anonymousName : poo.senderName;
              return (
                <button
                  key={poo.id}
                  type="button"
                  onClick={() => handleSelectPoo(poo)}
                  className="flex items-center gap-2 rounded-base border-2 border-border bg-background px-2 py-1.5 text-left cursor-pointer neo-snap-sm"
                >
                  <PooSprite type={poo.pooType} garnish={poo.garnish} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-extrabold">{name}</div>
                    <div className="truncate font-mono text-[10px] font-bold text-muted-foreground">
                      {t.poos[poo.pooType]}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </NeoCard>
      )}

      {/* Batch pagination fallback for ultra-viral toilets (>100 poos) */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <NeoButton variant="neutral" size="sm" disabled={page <= 1} onClick={() => void loadData(page - 1)}>
            ←
          </NeoButton>
          <NeoBadge variant="neutral">{t.pageIndicator(page, totalPages)}</NeoBadge>
          <NeoButton variant="neutral" size="sm" disabled={page >= totalPages} onClick={() => void loadData(page + 1)}>
            →
          </NeoButton>
        </div>
      )}

      {/* Primary Action Stack */}
      <div className="flex flex-col gap-2.5">
        {!toilet.isClosed && (
          <NeoButton variant="accent" fullWidth onClick={() => setDropOpen(true)}>
            {t.dropPooCta}
          </NeoButton>
        )}

        {toilet.isOwner ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <NeoButton variant="default" onClick={handleCopyShare}>
                {t.shareCta}
              </NeoButton>
              <NeoButton variant="pink" onClick={handleStoryCard}>
                {t.storyCardCta}
              </NeoButton>
            </div>
            <NeoButton variant="neutral" fullWidth onClick={() => setOwnerSheetOpen(true)}>
              {t.ownerControlsCta}
            </NeoButton>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <NeoButton variant="default" onClick={() => onNavigate("/")}>
              {t.makeMyOwnCta}
            </NeoButton>
            <NeoButton variant="neutral" onClick={() => setOwnerSheetOpen(true)}>
              {t.imOwnerCta}
            </NeoButton>
          </div>
        )}
      </div>

      <DropPooModal
        open={dropOpen}
        slug={slug}
        ownerName={toilet.ownerName}
        onClose={() => setDropOpen(false)}
        onDropped={handleDropped}
      />

      <ToiletPaperModal
        poo={selectedPoo}
        toilet={toilet}
        shareUrl={shareUrl}
        onClose={() => setSelectedPoo(null)}
        onFlushPoo={handleFlushSinglePoo}
        onSavedCard={() => onToast(t.cardSavedToast)}
      />

      <OwnerKeySheet
        open={ownerSheetOpen}
        toilet={toilet}
        authUser={authUser}
        shareUrl={shareUrl}
        ownerToken={ownerToken}
        onClose={() => {
          setOwnerSheetOpen(false);
          if (ownerToken) {
            setOwnerToken(null);
            onClearFreshToken?.();
          }
        }}
        onToast={onToast}
        onToiletChanged={(updated) => {
          setToilet(updated);
          void loadData(page);
        }}
        onDownloadStoryCard={handleStoryCard}
        onDeleted={() => {
          forgetToilet(slug);
          onToiletDeleted?.();
          onNavigate("/");
        }}
        onLogout={handleLogout}
      />
    </>
  );
}
