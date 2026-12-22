import { useCallback, useEffect, useState } from "react";
import type { BackdropType } from "@shared/catalog";
import type { AuthUser, ToiletPublic } from "@shared/types";
import { AmbientBackdropDecor } from "./components/art/AmbientBackdropDecor";
import { LanguageSheet } from "./components/LanguageSheet";
import { Toast } from "./components/Toast";
import { NeoButton } from "./components/ui/NeoPrimitives";
import { I18nProvider, useI18n } from "./i18n/useI18n";
import { api } from "./lib/api";
import { installAutoplayUnlock, syncBgmState } from "./lib/bgm";
import { loadSfxEnabled, saveSfxEnabled } from "./lib/sound";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ToiletPage } from "./pages/ToiletPage";

function parseRoute(pathname: string): { page: "home" } | { page: "toilet"; slug: string } | { page: "404" } {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/") return { page: "home" };
  const m = clean.match(/^\/t\/([a-z0-9]{4,24})$/i);
  if (m) return { page: "toilet", slug: m[1].toLowerCase() };
  return { page: "404" };
}

function AppInner() {
  const { lang, t, setLang } = useI18n();
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [backdrop, setBackdrop] = useState<BackdropType>("subway");
  const [langOpen, setLangOpen] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(loadSfxEnabled);
  const [toast, setToast] = useState<string | null>(null);
  const [freshCreate, setFreshCreate] = useState<{ slug: string; ownerToken: string } | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [myToilet, setMyToilet] = useState<ToiletPublic | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  const refreshMe = useCallback(async () => {
    try {
      const me = await api.getMe();
      setAuthUser(me.user);
      setMyToilet(me.toilet);
    } catch {
      // Non-fatal: app stays usable as visitor
    } finally {
      setAuthLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
    const params = new URLSearchParams(window.location.search);
    if (params.has("authError")) {
      showToast(t.authErrorToast);
      params.delete("authError");
      const nextSearch = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (nextSearch ? `?${nextSearch}` : ""));
    }
  }, [refreshMe, showToast, t.authErrorToast]);

  useEffect(() => {
    return installAutoplayUnlock(() => loadSfxEnabled());
  }, []);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((path: string) => {
    window.history.pushState(null, "", path);
    setPathname(path);
    setFreshCreate((prev) => (prev && path === `/t/${prev.slug}` ? prev : null));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleSignOut = async () => {
    try {
      await api.logoutAccount();
    } catch {
      // Ignore network hiccup
    }
    setAuthUser(null);
    setMyToilet(null);
    showToast(t.signedOutToast);
    if (pathname.startsWith("/t/")) {
      window.location.reload();
    }
  };

  const toggleSfx = () => {
    const next = !sfxEnabled;
    setSfxEnabled(next);
    saveSfxEnabled(next);
    syncBgmState(next);
    showToast(next ? `🔊 ${t.sfxOn}` : `🔇 ${t.sfxOff}`);
  };

  const route = parseRoute(pathname);

  return (
    <div className={`relative min-h-[100dvh] w-full overflow-x-clip neo-grid-bg theme-${backdrop} text-foreground flex flex-col`}>
      <AmbientBackdropDecor backdrop={backdrop} />

      <div className="relative z-10 mx-auto flex w-full max-w-[580px] flex-1 flex-col gap-3.5 px-3.5 pt-4 pb-10">
        <header className="flex items-center justify-between gap-2">
          <NeoButton
            variant="neutral"
            size="sm"
            onClick={() => {
              setFreshCreate(null);
              navigate("/");
            }}
          >
            <span>🚽</span>
            <span className="uppercase">{t.appName}</span>
          </NeoButton>

          <div className="flex items-center gap-2">
            {authUser && (
              <NeoButton
                variant="neutral"
                size="sm"
                onClick={handleSignOut}
                title={`${authUser.displayName} — ${t.signOutBtn}`}
                className="max-w-[138px] !px-2"
              >
                {authUser.avatarUrl && (
                  <img
                    src={authUser.avatarUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 rounded-full border border-black shrink-0"
                  />
                )}
                <span className="truncate text-xs">{t.signOutBtn}</span>
              </NeoButton>
            )}
            <NeoButton
              variant="neutral"
              size="icon"
              onClick={toggleSfx}
              aria-label={sfxEnabled ? t.sfxOn : t.sfxOff}
            >
              {sfxEnabled ? "🔊" : "🔇"}
            </NeoButton>
            <NeoButton
              variant="default"
              size="sm"
              onClick={() => setLangOpen(true)}
              aria-label={t.chooseLang}
              className="font-mono"
            >
              🌐 {lang.toUpperCase()} ▾
            </NeoButton>
          </div>
        </header>

        <main className="flex flex-col gap-3.5">
          {route.page === "home" && (
            <HomePage
              backdrop={backdrop}
              sfxEnabled={sfxEnabled}
              authUser={authUser}
              authLoaded={authLoaded}
              myToilet={myToilet}
              onBackdropChange={setBackdrop}
              onCreated={(slug, ownerToken) => {
                setFreshCreate({ slug, ownerToken });
                void refreshMe();
                navigate(`/t/${slug}`);
              }}
              onToast={showToast}
              onNavigate={navigate}
            />
          )}

          {route.page === "toilet" && (
            <ToiletPage
              key={route.slug}
              slug={route.slug}
              authUser={authUser}
              initialOwnerToken={freshCreate?.slug === route.slug ? freshCreate.ownerToken : null}
              justCreated={freshCreate?.slug === route.slug}
              sfxEnabled={sfxEnabled}
              onClearFreshToken={() => setFreshCreate(null)}
              onToiletDeleted={() => void refreshMe()}
              onBackdropResolved={setBackdrop}
              onToast={showToast}
              onNavigate={navigate}
            />
          )}

          {route.page === "404" && <NotFoundPage onHome={() => navigate("/")} />}
        </main>

        <footer className="mt-2 text-center font-mono text-[11px] font-bold uppercase text-muted-foreground">
          🚽 {t.appName} // MADE BY{" "}
          <a
            href="https://github.com/longme179"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-2 underline-offset-2 hover:text-foreground"
          >
            LONGME (@longme179)
          </a>{" "}
          ·{" "}
          <a
            href="/privacy.html"
            className="underline decoration-2 underline-offset-2 hover:text-foreground"
          >
            PRIVACY
          </a>
        </footer>
      </div>

      <LanguageSheet
        open={langOpen}
        onClose={() => setLangOpen(false)}
        onSelect={(next, msg) => {
          setLang(next);
          showToast(msg);
        }}
      />

      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}

export function App() {
  return (
    <I18nProvider>
      <AppInner />
    </I18nProvider>
  );
}
