import type { PooPublic, ToiletPublic } from "@shared/types";
import { useI18n } from "../i18n/useI18n";
import { downloadTpRoastCard } from "../lib/storyCard";
import { PooSprite } from "./art/PooSprite";
import { NeoButton, NeoDialog } from "./ui/NeoPrimitives";

interface ToiletPaperModalProps {
  poo: PooPublic | null;
  toilet: ToiletPublic;
  shareUrl: string;
  onClose: () => void;
  onFlushPoo: (poo: PooPublic) => void;
  onSavedCard: () => void;
}

export function ToiletPaperModal({
  poo,
  toilet,
  shareUrl,
  onClose,
  onFlushPoo,
  onSavedCard,
}: ToiletPaperModalProps) {
  const { lang, t } = useI18n();
  if (!poo) return null;

  const sender = poo.isAnonymous ? t.anonymousName : poo.senderName;
  const dateText = new Date(poo.createdAt).toLocaleString(lang === "vi" ? "vi-VN" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <NeoDialog open={Boolean(poo)} onClose={onClose} title={t.poos[poo.pooType]} maxWidthClass="max-w-[440px]">
      <div className="neo-tp-sheet anim-tp-unroll p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="shrink-0">
              <PooSprite type={poo.pooType} garnish={poo.garnish} size={50} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-black uppercase text-black">{t.poos[poo.pooType]}</div>
              <div className="font-mono text-[11px] font-bold text-neutral-600 break-words">
                <span>
                  {t.tpFromLabel}: {sender}
                </span>{" "}
                · <span className="whitespace-nowrap">{dateText}</span>
              </div>
            </div>
          </div>
          <NeoButton
            variant="neutral"
            size="icon"
            onClick={onClose}
            aria-label={t.close}
            className="!bg-white !text-black shrink-0"
          >
            ✕
          </NeoButton>
        </div>

        <hr className="neo-tp-tear" />

        {poo.visibility === "time_locked" && (
          <div className="py-5 text-center">
            <div className="mb-2 text-4xl">🧻🔒</div>
            <p className="m-0 text-sm sm:text-base font-black text-black">
              {toilet.unlockState.reason === "clog_locked" && toilet.unlockState.remainingCount !== null
                ? t.tpLockedClogTitle(toilet.unlockState.remainingCount)
                : t.tpLockedDateTitle}
            </p>
          </div>
        )}

        {poo.visibility === "owner_only" && (
          <div className="py-5 text-center">
            <div className="mb-2 text-4xl">🦨🔒</div>
            <p className="m-0 text-sm sm:text-base font-black text-black">
              {t.tpSecretTitle(toilet.ownerName)}
            </p>
          </div>
        )}

        {poo.visibility === "readable" && <div className="neo-tp-hand my-2">{poo.message}</div>}

        <hr className="neo-tp-tear" />

        <div className="flex flex-wrap items-center justify-between gap-2">
          {poo.visibility === "readable" && (
            <NeoButton
              variant="default"
              size="sm"
              onClick={() => {
                downloadTpRoastCard(toilet, poo, shareUrl, lang);
                onSavedCard();
              }}
            >
              {t.tpSaveCardCta}
            </NeoButton>
          )}

          {toilet.isOwner && (
            <NeoButton variant="danger" size="sm" onClick={() => onFlushPoo(poo)}>
              {t.tpFlushCta}
            </NeoButton>
          )}
        </div>
      </div>
    </NeoDialog>
  );
}
