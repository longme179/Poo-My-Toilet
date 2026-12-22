import { useState, type FormEvent } from "react";
import type { AuthUser, ToiletPublic } from "@shared/types";
import { useI18n } from "../i18n/useI18n";
import { api, ApiError } from "../lib/api";
import { NeoButton, NeoDialog, NeoInput } from "./ui/NeoPrimitives";

interface OwnerKeySheetProps {
  open: boolean;
  toilet: ToiletPublic;
  authUser: AuthUser | null;
  shareUrl: string;
  ownerToken: string | null;
  onClose: () => void;
  onToast: (msg: string) => void;
  onToiletChanged: (updated: ToiletPublic) => void;
  onDownloadStoryCard: () => void;
  onDeleted: () => void;
  onLogout: () => void;
}

function extractTokenFromInput(raw: string): string | null {
  const trimmed = raw.trim();
  const hashMatch = trimmed.match(/#key=([A-Za-z0-9_-]{16,128})/);
  if (hashMatch) return hashMatch[1];
  if (trimmed.length >= 24 && !/\s/.test(trimmed)) return trimmed;
  return null;
}

export function OwnerKeySheet({
  open,
  toilet,
  authUser,
  shareUrl,
  ownerToken,
  onClose,
  onToast,
  onToiletChanged,
  onDownloadStoryCard,
  onDeleted,
  onLogout,
}: OwnerKeySheetProps) {
  const { lang, t } = useI18n();
  const [pinInput, setPinInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goldenLink = ownerToken ? `${shareUrl}#key=${ownerToken}` : null;
  const expiryDateText = new Date(toilet.expiresAt).toLocaleDateString(
    lang === "vi" ? "vi-VN" : "en-US",
    { year: "numeric", month: "short", day: "numeric" },
  );

  const copyText = async (value: string, isSecret = false) => {
    try {
      await navigator.clipboard.writeText(value);
      onToast(t.copiedToast);
    } catch {
      // Never render private Golden Plunger links inside a visible toast
      onToast(isSecret ? t.copyManualHint : value);
    }
  };

  const handleToggleClosed = async () => {
    setBusy(true);
    setError(null);
    try {
      const updated = await api.updateToilet(toilet.slug, { isClosed: !toilet.isClosed });
      onToiletChanged(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const handleEmergencyPlunge = async () => {
    setBusy(true);
    setError(null);
    try {
      const updated = await api.updateToilet(toilet.slug, { forceUnlocked: true });
      onToiletChanged(updated);
      onToast(t.emergencyPlungedToast);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusy(true);
    try {
      await api.deleteToilet(toilet.slug);
      onToast(t.deletedToast);
      onDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.errorGeneric);
      setBusy(false);
    }
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const maybeToken = extractTokenFromInput(pinInput);
      const res = await api.authOwner(
        toilet.slug,
        maybeToken ? { ownerToken: maybeToken } : { pin: pinInput.trim() },
      );
      setPinInput("");
      onToiletChanged(res.toilet);
      onToast(t.pinSuccessToast);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const handleAccountUnlock = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.authOwner(toilet.slug, { useAccount: true });
      onToiletChanged(res.toilet);
      onToast(t.pinSuccessToast);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const handleDeviceUnlock = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.authOwner(toilet.slug, { useDevice: true });
      onToiletChanged(res.toilet);
      onToast(t.pinSuccessToast);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.code === "DEVICE_NOT_RECOGNIZED") {
        setError(t.deviceNotRecognizedError);
      } else {
        setError(err instanceof ApiError ? err.message : t.deviceNotRecognizedError);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <NeoDialog open={open} onClose={onClose} title={toilet.isOwner ? t.ownerSheetTitle : t.pinLoginTitle}>
      <div className="mb-4 flex items-center justify-between gap-2 border-b-2 border-border pb-3">
        <h3 className="m-0 text-base sm:text-lg font-black uppercase tracking-tight">
          {toilet.isOwner ? t.ownerSheetTitle : t.pinLoginTitle}
        </h3>
        <NeoButton variant="neutral" size="icon" onClick={onClose} aria-label={t.close}>
          ✕
        </NeoButton>
      </div>

      {toilet.isOwner ? (
        <div className="flex flex-col gap-3.5">
          <div>
            <span className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground">
              {t.friendLinkLabel}
            </span>
            <div className="flex gap-2">
              <NeoInput readOnly value={shareUrl} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
              <NeoButton variant="accent" size="sm" onClick={() => copyText(shareUrl)}>
                {t.copyBtn}
              </NeoButton>
            </div>
          </div>

          <NeoButton variant="default" fullWidth onClick={onDownloadStoryCard}>
            {t.storyCardCta}
          </NeoButton>

          {goldenLink && (
            <div className="rounded-base border-2 border-dashed border-black bg-[#fff3b0] p-3 text-black">
              <span className="mb-1 block font-mono text-xs font-black uppercase text-black">
                {t.goldenLinkLabel}
              </span>
              <p className="m-0 mb-2 text-xs font-bold text-neutral-800">{t.goldenKeyWarn}</p>
              <div className="flex gap-2">
                <NeoInput
                  readOnly
                  value={goldenLink}
                  onFocus={(e) => e.currentTarget.select()}
                  className="!bg-white !text-black font-mono text-xs"
                />
                <NeoButton variant="accent" size="sm" onClick={() => copyText(goldenLink, true)}>
                  {t.copyBtn}
                </NeoButton>
              </div>
            </div>
          )}

          {/* Auto-expiry transparency notice */}
          <div className="rounded-base border-2 border-border bg-background px-3 py-2 text-xs font-bold text-muted-foreground">
            ⏳ {t.autoExpiryStatus(expiryDateText)}
          </div>

          <div className="rounded-base border-2 border-border bg-background p-3">
            <span className="mb-1.5 block font-mono text-xs font-bold uppercase text-muted-foreground">
              {t.stallDoorLabel}
            </span>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-extrabold">
                {toilet.isClosed ? t.stallClosedStatus : t.stallOpenStatus}
              </span>
              <NeoButton variant="neutral" size="sm" disabled={busy} onClick={handleToggleClosed}>
                {toilet.isClosed ? t.openStallBtn : t.lockStallBtn}
              </NeoButton>
            </div>
          </div>

          {!toilet.unlockState.isUnlocked && (
            <div className="rounded-base border-2 border-border bg-background p-3">
              <p className="m-0 mb-2 text-xs font-semibold text-muted-foreground">
                {t.emergencyPlungeHint}
              </p>
              <NeoButton variant="pink" size="sm" fullWidth disabled={busy} onClick={handleEmergencyPlunge}>
                {t.emergencyPlungeBtn}
              </NeoButton>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-base border-2 border-border bg-danger px-3 py-2 text-xs font-extrabold text-white">
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <NeoButton variant="neutral" size="sm" onClick={onLogout} disabled={busy}>
              {t.previewVisitorCta}
            </NeoButton>
            {!confirmDelete && (
              <NeoButton
                variant="danger"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
              >
                {t.deleteToiletBtn}
              </NeoButton>
            )}
          </div>

          {/* Separate 2-button confirmation panel prevents accidental double-tap deletion */}
          {confirmDelete && (
            <div className="rounded-base border-2 border-black bg-[#ffe3e3] p-3 text-black">
              <p className="m-0 mb-2.5 text-xs sm:text-sm font-black">{t.deleteToiletConfirm}</p>
              <div className="flex flex-wrap justify-end gap-2">
                <NeoButton
                  variant="neutral"
                  size="sm"
                  className="!bg-white !text-black"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                >
                  {t.cancelBtn}
                </NeoButton>
                <NeoButton variant="danger" size="sm" disabled={busy} onClick={handleDelete}>
                  {t.confirmDeleteBtn}
                </NeoButton>
              </div>
            </div>
          )}
        </div>
      ) : toilet.isAccountOwned ? (
        <div className="flex flex-col gap-3">
          <p className="m-0 text-xs sm:text-sm font-semibold text-muted-foreground">
            {t.ownerSignInGooglePrompt}
          </p>
          {authUser && (
            <NeoButton variant="accent" fullWidth disabled={busy} onClick={handleAccountUnlock}>
              {t.returnOwnerBtn}
            </NeoButton>
          )}
          <a
            href={`/api/auth/google/start?returnTo=${encodeURIComponent(`/t/${toilet.slug}`)}`}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-base border-2 border-border bg-white px-4 py-2 text-sm font-black text-black neo-snap no-underline"
          >
            <span>G</span>
            <span>{t.googleSignInCta}</span>
          </a>
          {error && (
            <div role="alert" className="rounded-base border-2 border-border bg-danger px-3 py-2 text-xs font-extrabold text-white">
              {error}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <NeoButton variant="accent" fullWidth disabled={busy} onClick={handleDeviceUnlock}>
            {t.deviceAutoUnlockBtn}
          </NeoButton>
          <p className="m-0 text-xs sm:text-sm font-semibold text-muted-foreground">{t.pinLoginPrompt}</p>
          <form onSubmit={handleSignIn} className="flex flex-col gap-2.5">
            <NeoInput
              type="password"
              placeholder={t.pinPlaceholder}
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
            />
            {error && (
              <div role="alert" className="rounded-base border-2 border-border bg-danger px-3 py-2 text-xs font-extrabold text-white">
                {error}
              </div>
            )}
            <NeoButton type="submit" variant="default" fullWidth disabled={busy}>
              {t.pinLoginBtn}
            </NeoButton>
          </form>
        </div>
      )}
    </NeoDialog>
  );
}
