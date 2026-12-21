import { NeoButton, NeoCard } from "../components/ui/NeoPrimitives";
import { useI18n } from "../i18n/useI18n";

interface NotFoundPageProps {
  onHome: () => void;
}

export function NotFoundPage({ onHome }: NotFoundPageProps) {
  const { t } = useI18n();
  return (
    <NeoCard className="py-8 text-center">
      <div className="mb-3 text-6xl">🌀🚽</div>
      <h1 className="m-0 mb-2 text-xl sm:text-2xl font-black uppercase">{t.notFoundTitle}</h1>
      <p className="m-0 mb-5 text-sm font-bold text-muted-foreground">{t.notFoundSub}</p>
      <NeoButton variant="accent" onClick={onHome}>
        {t.backHomeCta}
      </NeoButton>
    </NeoCard>
  );
}
