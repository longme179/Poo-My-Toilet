import { useState, type FormEvent } from "react";
import {
  CHAOTIC_POO_TYPES,
  GARNISHES,
  MAX_MESSAGE_LEN,
  MAX_SENDER_NAME_LEN,
  WHOLESOME_DROP_TYPES,
  isWholesomeDrop,
  type GarnishType,
  type PooType,
} from "@shared/catalog";
import type { DropPooResponse } from "@shared/types";
import { useI18n } from "../i18n/useI18n";
import { api, ApiError } from "../lib/api";
import { PooSprite } from "./art/PooSprite";
import { NeoButton, NeoDialog, NeoInput, NeoTextarea } from "./ui/NeoPrimitives";

interface DropPooModalProps {
  open: boolean;
  slug: string;
  ownerName: string;
  onClose: () => void;
  onDropped: (result: DropPooResponse) => void;
}

export function DropPooModal({ open, slug, ownerName, onClose, onDropped }: DropPooModalProps) {
  const { t } = useI18n();
  const [dropTab, setDropTab] = useState<"poos" | "wholesome">("poos");
  const [pooType, setPooType] = useState<PooType>("classic");
  const [garnish, setGarnish] = useState<GarnishType>("none");
  const [senderName, setSenderName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await api.dropPoo(slug, {
        pooType,
        garnish,
        senderName: isAnonymous ? "" : senderName,
        isAnonymous,
        message,
        website,
      });
      setMessage("");
      setSenderName("");
      setIsAnonymous(false);
      setGarnish("none");
      onDropped(result);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to drop poo");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <NeoDialog open={open} onClose={onClose} title={t.dropModalTitle(ownerName)}>
      <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-border pb-2.5">
        <h3 className="m-0 text-base sm:text-lg font-black uppercase tracking-tight">
          {t.dropModalTitle(ownerName)}
        </h3>
        <NeoButton variant="neutral" size="icon" onClick={onClose} aria-label={t.close}>
          ✕
        </NeoButton>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="text"
          name="website"
          className="honeypot"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          aria-hidden="true"
        />

        {/* Step 1: Pick Poo or Wholesome Drop */}
        <div>
          <span className="mb-2 block font-mono text-xs font-bold uppercase text-muted-foreground">
            {t.pickPooStep}
          </span>
          <div className="mb-2.5 grid grid-cols-2 gap-2">
            <NeoButton
              size="sm"
              variant={dropTab === "poos" ? "accent" : "neutral"}
              onClick={() => {
                setDropTab("poos");
                if (isWholesomeDrop(pooType)) setPooType("classic");
              }}
            >
              {t.dropTabPoos} ({CHAOTIC_POO_TYPES.length})
            </NeoButton>
            <NeoButton
              size="sm"
              variant={dropTab === "wholesome" ? "pink" : "neutral"}
              onClick={() => {
                setDropTab("wholesome");
                if (!isWholesomeDrop(pooType)) setPooType("rose");
              }}
            >
              {t.dropTabWholesome} ({WHOLESOME_DROP_TYPES.length})
            </NeoButton>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-2">
            {(dropTab === "poos" ? CHAOTIC_POO_TYPES : WHOLESOME_DROP_TYPES).map((type) => {
              const selected = pooType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setPooType(type)}
                  className={`flex flex-col items-center gap-1 rounded-base border-2 border-border p-1.5 cursor-pointer transition-transform ${
                    selected
                      ? "bg-accent-alt text-black shadow-[2px_2px_0_0_#000]"
                      : "bg-background text-foreground hover:bg-main/30"
                  }`}
                >
                  <PooSprite type={type} garnish={selected ? garnish : "none"} size={38} />
                  <span className="text-[10px] font-extrabold leading-tight text-center">
                    {t.poos[type]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Optional Garnish */}
        <div>
          <span className="mb-2 block font-mono text-xs font-bold uppercase text-muted-foreground">
            {t.garnishStep}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {GARNISHES.map((g) => (
              <NeoButton
                key={g}
                size="sm"
                variant={garnish === g ? "accent" : "neutral"}
                onClick={() => setGarnish(g)}
              >
                {t.garnishes[g]}
              </NeoButton>
            ))}
          </div>
        </div>

        {/* Nickname + Anonymous */}
        <div>
          <label className="mb-2 flex items-center gap-2.5 text-sm font-extrabold cursor-pointer">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="h-4 w-4 accent-black"
            />
            {t.anonymousToggle}
          </label>
          {!isAnonymous && (
            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <label
                  className="font-mono text-xs font-bold uppercase text-muted-foreground"
                  htmlFor="drop-nickname"
                >
                  {t.nicknameLabel}
                </label>
                <span className="font-mono text-xs font-bold text-muted-foreground">
                  {senderName.length} / {MAX_SENDER_NAME_LEN}
                </span>
              </div>
              <NeoInput
                id="drop-nickname"
                maxLength={MAX_SENDER_NAME_LEN}
                required
                placeholder={t.nicknamePlaceholder}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* Message */}
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label
              className="font-mono text-xs font-bold uppercase text-muted-foreground"
              htmlFor="drop-message"
            >
              {t.messageLabel}
            </label>
            <span className="font-mono text-xs font-bold text-muted-foreground">
              {message.length} / {MAX_MESSAGE_LEN}
            </span>
          </div>
          <NeoTextarea
            id="drop-message"
            className="min-h-[78px]"
            maxLength={MAX_MESSAGE_LEN}
            required
            placeholder={t.messagePlaceholder}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        {/* Owner-only privacy notice */}
        <div className="rounded-base border-2 border-border bg-background px-3 py-2 text-xs font-extrabold text-muted-foreground">
          🔒 {t.secretNotice}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-base border-2 border-border bg-danger px-3 py-2 text-xs sm:text-sm font-extrabold text-white"
          >
            {error}
          </div>
        )}

        <NeoButton type="submit" variant="accent" fullWidth disabled={submitting}>
          {submitting ? t.dropping : t.dropSubmitCta}
        </NeoButton>
      </form>
    </NeoDialog>
  );
}
