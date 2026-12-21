import { useI18n } from "../i18n/useI18n";
import { TRANSLATIONS, type Lang } from "../i18n/translations";
import { NeoButton, NeoDialog } from "./ui/NeoPrimitives";

interface LanguageSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (lang: Lang, toastMsg: string) => void;
}

export function LanguageSheet({ open, onClose, onSelect }: LanguageSheetProps) {
  const { lang, t } = useI18n();

  const choose = (next: Lang) => {
    onSelect(next, TRANSLATIONS[next].langChanged);
    onClose();
  };

  return (
    <NeoDialog open={open} onClose={onClose} title={t.chooseLang} maxWidthClass="max-w-[360px]">
      <h3 className="mb-4 text-center text-lg font-black uppercase tracking-tight">{t.chooseLang}</h3>
      <div className="flex flex-col gap-2.5">
        <NeoButton variant={lang === "en" ? "accent" : "neutral"} fullWidth onClick={() => choose("en")}>
          🇬🇧 English
        </NeoButton>
        <NeoButton variant={lang === "vi" ? "accent" : "neutral"} fullWidth onClick={() => choose("vi")}>
          🇻🇳 Tiếng Việt
        </NeoButton>
        <NeoButton variant="neutral" size="sm" fullWidth onClick={onClose}>
          {t.close}
        </NeoButton>
      </div>
    </NeoDialog>
  );
}
