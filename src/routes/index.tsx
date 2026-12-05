import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import type { Session } from "@supabase/supabase-js";
import { ArrowDown, ArrowRight, Check, Copy, History, Instagram, Settings2, Square, UserRound, Youtube } from "lucide-react";
import "@lovable.dev/cloud-auth-js/styles.css";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { acceptTerms, getAccount, saveProfile } from "@/lib/account.functions";
import { TERMS_VERSION, hasCurrentConsent, YOUTUBE_SUBSCRIBE_URL, YOUTUBE_URL } from "@/lib/legal";
import { useEffect, useRef, useState } from "react";
import { CooldownButton } from "@/components/cooldown-button";
import { T, type Lang, RTL_LANGS, LANG_OPTIONS } from "@/lib/i18n";
import { playAmbient, setVolume, type AmbientKind } from "@/lib/ambient";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PromptForge — Turn rough ideas into perfect AI prompts" },
      {
        name: "description",
        content: "Describe what you want an AI to do in your own words, and PromptForge rewrites it into a clear, complete, ready-to-use prompt.",
      },
      { property: "og:title", content: "PromptForge — Turn rough ideas into perfect AI prompts" },
      {
        property: "og:description",
        content: "Describe what you want an AI to do in your own words, and PromptForge rewrites it into a clear, complete, ready-to-use prompt.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type PromptStyle = "professional" | "creative" | "simple" | "detailed";
type Settings = { lang: Lang; sound: AmbientKind; volume: number; motion: boolean; style: PromptStyle };
const DEFAULTS: Settings = { lang: "en", sound: "off", volume: 0.5, motion: true, style: "professional" };

function loadSettings(): Settings | null {
  try {
    const raw = localStorage.getItem("pf-settings");
    if (!raw) return null;
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

function Index() {
  const [idea, setIdea] = useState("");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [account, setAccount] = useState<Awaited<ReturnType<typeof getAccount>> | null>(null);
  const [termsChecked, setTermsChecked] = useState(false);
  const [cookieOk, setCookieOk] = useState(true);
  const [guestTerms, setGuestTerms] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const loadAccount = useServerFn(getAccount);
  const acceptTermsFn = useServerFn(acceptTerms);
  const saveProfileFn = useServerFn(saveProfile);

  async function refreshAccount() {
    try {
      const data = await loadAccount();
      setAccount(data);
      setDisplayName(data.displayName);
      const prefs = JSON.parse(data.preferences) as Partial<Settings>;
      if (typeof prefs.lang === "string") setSettings((prev) => ({ ...prev, ...prefs }));
    } catch {
      setError("Could not load your saved history.");
    }
  }

  useEffect(() => {
    setCookieOk(localStorage.getItem("pf-cookie-notice") === "ok");
    setGuestTerms(localStorage.getItem("pf-terms-version"));
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED" || event === "INITIAL_SESSION") setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) void refreshAccount();
    else setAccount(null);
  }, [session?.user.id]);

  useEffect(() => {
    const saved = loadSettings();
    if (saved) setSettings(saved);
    else setWelcomeOpen(true);
    setHydrated(true);
  }, []);

  const { lang, sound, volume, motion, style } = settings;
  const t = T[lang];

  function update(patch: Partial<Settings>) {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem("pf-settings", JSON.stringify(next));
      } catch {
        // storage unavailable
      }
      if (session) void saveProfileFn({ data: { displayName, preferences: next } }).catch(() => undefined);
      return next;
    });
  }

  async function signIn(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) setError("Sign-in did not finish. Please try again.");
  }

  async function confirmTerms() {
    if (!termsChecked) return;
    localStorage.setItem("pf-terms-version", TERMS_VERSION);
    setGuestTerms(TERMS_VERSION);
    if (!session) return;
    try {
      const data = await acceptTermsFn();
      setAccount((prev) => (prev ? { ...prev, termsVersion: data.termsVersion } : prev));
    } catch {
      setError("Could not save your Terms acceptance.");
    }
  }

  const consented = session ? hasCurrentConsent(account?.termsVersion) : hasCurrentConsent(guestTerms);
  const canUse = consented;

  useEffect(() => {
    if (!hydrated) return;
    playAmbient(sound, volume);
    return () => playAmbient("off", 0);
  }, [sound, hydrated]);

  useEffect(() => {
    if (hydrated) setVolume(volume);
  }, [volume, hydrated]);

  useEffect(() => {
    const onVisibility = () => {
      document.documentElement.classList.toggle("page-hidden", document.hidden);
      if (document.hidden) playAmbient("off", 0);
      else if (sound !== "off") playAmbient(sound, volume);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [sound, volume]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dir = RTL_LANGS.includes(lang) ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang, hydrated]);

  function chooseSound(kind: AmbientKind) {
    update({ sound: kind });
  }

  async function generate() {
    if (!idea.trim() || loading || !canUse) return;
    setLoading(true);
    setError("");
    setPrompt("");
    setCopied(false);

    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = "";
    let renderTimer: ReturnType<typeof setTimeout> | null = null;
    const flush = () => {
      renderTimer = null;
      setPrompt(accumulated);
    };

    try {
      const res = await fetch("/api/generate-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ idea: idea.trim(), lang, style, termsVersion: TERMS_VERSION }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        let message = "Something went wrong. Please try again.";
        try {
          const data = await res.json();
          if (typeof data?.error === "string") message = data.error;
        } catch {
          // keep default
        }
        setError(message);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          for (const line of event.split("\n")) {
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (!payload || payload === "[DONE]") continue;
            try {
              const json = JSON.parse(payload);
              if (json.type === "response.output_text.delta" && typeof json.delta === "string") {
                accumulated += json.delta;
                if (accumulated.trim().startsWith("REFUSED")) {
                  accumulated = "";
                  setError("Sorry, I can't help with that. PromptForge only creates prompts for legal and ethical ideas.");
                  controller.abort();
                }
                if (renderTimer === null) renderTimer = setTimeout(flush, 80);
              } else if (json.type === "response.failed" || json.type === "error") {
                setError(json?.response?.error?.message ?? json?.message ?? "Generation failed. Please try again.");
              }
            } catch {
              // ignore malformed chunk
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      if (renderTimer !== null) clearTimeout(renderTimer);
      flush();
      setLoading(false);
      abortRef.current = null;
      if (session) void refreshAccount();
    }
  }

  function stop() {
    abortRef.current?.abort();
    setLoading(false);
  }

  async function copyPrompt() {
    if (!prompt) return;
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy — select the text and copy it manually.");
    }
  }

  const ready = !!prompt && !loading;

  return (
    <div className={`relative min-h-screen overflow-hidden ${RTL_LANGS.includes(lang) ? "font-arabic" : ""}`}>
      <div aria-hidden className={`bg-scene ${motion ? "" : "paused"}`}>
        <div className="bg-lines" />
      </div>

      <header className="relative z-10 border-b border-foreground bg-background">
        <div className="mx-auto flex min-h-20 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-7">
          <a href="#top" className="flex items-center gap-3" aria-label="PromptForge home">
            <span className="flex h-9 w-9 items-center justify-center border border-foreground bg-primary font-label text-lg font-semibold text-primary-foreground hard-shadow-small" dir="ltr">P/</span>
            <span className="font-label text-sm font-semibold tracking-[-0.04em] sm:text-base" dir="ltr">PROMPTFORGE<span className="text-primary">.</span></span>
          </a>
          <div className="flex items-center gap-2 sm:gap-5">
            <a href="#about" className="link-underline hidden text-sm font-medium sm:inline">{t.about}</a>
            <a href="#extras" className="link-underline hidden text-sm font-medium text-muted-foreground sm:inline">Sign in / YouTube</a>
            <CooldownButton onClick={() => setSettingsOpen(true)} className="outline-button inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold">
              <Settings2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">{t.settings}</span>
            </CooldownButton>
          </div>
        </div>
      </header>

      {hydrated && !cookieOk && (
        <aside className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-xl border border-foreground bg-card p-4 text-sm hard-shadow" aria-label="Cookie notice">
          <p className="leading-relaxed text-muted-foreground">We use necessary browser storage for sign-in, preferences and your choices. Visit statistics use no cookies and don’t identify you. <Link to="/cookies" className="font-semibold text-foreground underline">Learn more</Link></p>
          <CooldownButton onClick={() => { localStorage.setItem("pf-cookie-notice", "ok"); setCookieOk(true); }} className="primary-button mt-4 px-5 py-2 text-sm font-semibold">Got it</CooldownButton>
        </aside>
      )}

      {welcomeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 animate-in fade-in">
          <section className="w-full max-w-lg border border-foreground bg-card hard-shadow" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
            <div className="flex items-center justify-between border-b border-foreground bg-accent px-5 py-3">
              <span className="font-label text-xs font-semibold uppercase">First visit / 001</span>
              <span className="h-3 w-3 rounded-full border border-foreground bg-primary" aria-hidden="true" />
            </div>
            <div className="p-6 sm:p-8">
              <h2 id="welcome-title" className="font-display text-3xl leading-tight sm:text-4xl">{t.welcomeTitle}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.welcomeSub}</p>

              <p className="font-label mb-3 mt-7 text-[11px] font-semibold uppercase">{t.language}</p>
              <div className="grid grid-cols-2 gap-2">
                {LANG_OPTIONS.map(([v, label]) => (
                  <CooldownButton key={v} onClick={() => update({ lang: v })} className={`border px-3 py-2.5 text-sm font-semibold ${lang === v ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground"}`}>
                    {label}
                  </CooldownButton>
                ))}
              </div>

              <p className="font-label mb-3 mt-6 text-[11px] font-semibold uppercase">{t.sound}</p>
              <div className="grid grid-cols-3 gap-2">
                {([["rain", t.rain], ["fire", t.fire], ["off", t.off]] as [AmbientKind, string][]).map(([v, label]) => (
                  <CooldownButton key={v} onClick={() => chooseSound(v)} className={`border px-3 py-2.5 text-sm font-semibold ${sound === v ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground"}`}>
                    {label}
                  </CooldownButton>
                ))}
              </div>

              <CooldownButton onClick={() => setWelcomeOpen(false)} className="primary-button mt-7 inline-flex w-full items-center justify-center gap-2 px-6 py-3 text-sm font-bold">
                {t.welcomeStart}<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </CooldownButton>
            </div>
          </section>
        </div>
      )}

      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-foreground/45 p-4 pt-16 animate-in fade-in" onClick={() => setSettingsOpen(false)}>
          <section className="w-full max-w-md border border-foreground bg-card hard-shadow" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-foreground px-5 py-4">
              <h2 id="settings-title" className="font-display text-2xl">{t.settings}</h2>
              <CooldownButton onClick={() => setSettingsOpen(false)} className="outline-button px-3 py-1.5 text-sm font-semibold">{t.close}</CooldownButton>
            </div>
            <div className="p-5">
              <SettingRow label={t.language}><Segmented value={lang} onChange={(v) => update({ lang: v as Lang })} options={LANG_OPTIONS} /></SettingRow>
              <SettingRow label={t.sound}><Segmented value={sound} onChange={(v) => chooseSound(v as AmbientKind)} options={[["off", t.off], ["rain", t.rain], ["fire", t.fire]]} /></SettingRow>
              <SettingRow label={`${t.volume} · ${Math.round(volume * 100)}%`}><input type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => { update({ volume: Number(e.target.value) }); setVolume(Number(e.target.value)); }} className="w-full accent-primary" /></SettingRow>
              <SettingRow label={t.motion}><Segmented value={motion ? "on" : "off"} onChange={(v) => update({ motion: v === "on" })} options={[["on", t.on], ["off", t.off]]} /></SettingRow>
            </div>
          </section>
        </div>
      )}

      <main id="top" className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-7">
        <section className="grid border-x border-b border-foreground lg:grid-cols-[0.82fr_1.18fr]">
          <div className="relative flex flex-col justify-between border-b border-foreground bg-background p-6 sm:p-10 lg:border-b-0 lg:border-e lg:p-12">
            <div>
              <p className="font-label text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">A small tool for better questions</p>
              <h1 className="font-display mt-6 max-w-xl text-[clamp(2.9rem,6vw,5.8rem)] leading-[0.94]">
                {t.h1a}<br /><span className="bg-accent box-decoration-clone px-2">{t.h1b}</span>
              </h1>
              <p className="mt-7 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">{t.sub}</p>
            </div>
            <div className="mt-10 flex items-end justify-between gap-4">
              <div className="font-label text-[10px] leading-5 text-muted-foreground uppercase">No account needed<br />4 languages · free to use</div>
              <a href="#workspace" aria-label="Go to the prompt workspace" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-foreground bg-card hard-shadow-small"><ArrowDown className="h-5 w-5" /></a>
            </div>
            <span aria-hidden="true" className="font-label absolute end-5 top-5 hidden -rotate-6 text-[10px] text-muted-foreground lg:block">MADE BY A HUMAN ↙</span>
          </div>

          <div id="workspace" className="bg-card p-4 sm:p-7 lg:p-9">
            <div className="mb-5 flex items-center justify-between border-b border-foreground pb-3">
              <h2 className="font-label text-xs font-semibold uppercase">Prompt worksheet</h2>
              <span className="font-label text-[10px] text-muted-foreground">01 — 04</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label me-1 text-[10px] font-semibold uppercase text-muted-foreground">{t.style}</span>
              {([
                ["professional", t.styleProfessional],
                ["creative", t.styleCreative],
                ["simple", t.styleSimple],
                ["detailed", t.styleDetailed],
              ] as [PromptStyle, string][]).map(([v, label]) => (
                <CooldownButton key={v} onClick={() => update({ style: v })} className={`border px-3 py-1.5 text-xs font-semibold ${style === v ? "border-foreground bg-accent text-accent-foreground" : "border-border bg-background text-muted-foreground hover:border-foreground"}`}>
                  {label}
                </CooldownButton>
              ))}
            </div>

            <label htmlFor="idea" className="font-label mt-7 mb-2 flex items-center justify-between text-[11px] font-semibold uppercase">
              <span>{t.yourIdea}</span><span className="font-normal text-muted-foreground">{idea.length}/4000</span>
            </label>
            <textarea
              id="idea"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder={t.placeholder}
              rows={8}
              maxLength={4000}
              className="paper-dots w-full resize-none border border-foreground bg-background p-4 text-base leading-7 text-foreground placeholder:text-muted-foreground/70 focus:outline-2 focus:outline-offset-2 focus:outline-primary"
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) generate(); }}
            />

            {!canUse && (
              <div className="mt-4 border-s-4 border-primary bg-secondary p-4 text-sm">
                <label className="flex items-start gap-3 leading-relaxed text-muted-foreground">
                  <input type="checkbox" checked={termsChecked} onChange={(e) => setTermsChecked(e.target.checked)} className="mt-1 h-4 w-4 accent-primary" />
                  <span>I have read and accept the <Link to="/terms" className="font-semibold text-foreground underline">Terms of Use</Link> and <Link to="/cookies" className="font-semibold text-foreground underline">Cookies and Privacy</Link>.</span>
                </label>
                <CooldownButton onClick={confirmTerms} disabled={!termsChecked} className="primary-button mt-4 px-5 py-2 text-sm font-bold">Accept and continue</CooldownButton>
              </div>
            )}

            {error && <div role="alert" className="mt-4 border border-destructive bg-card px-4 py-3 text-sm text-destructive">{error}</div>}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="font-label text-[10px] text-muted-foreground">{t.shortcut}</span>
              {loading ? (
                <CooldownButton key="stop" onClick={stop} className="outline-button inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold"><Square className="h-4 w-4" />{t.stop}</CooldownButton>
              ) : (
                <CooldownButton key="generate" onClick={generate} disabled={!idea.trim() || !canUse} className="primary-button inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold disabled:cursor-not-allowed">
                  {t.forge}<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </CooldownButton>
              )}
            </div>
          </div>
        </section>

        <section className="border-x border-b border-foreground bg-secondary" aria-labelledby="examples-title">
          <div className="flex items-center justify-between border-b border-border px-5 py-3 sm:px-7">
            <h2 id="examples-title" className="font-label text-[11px] font-semibold uppercase">{t.tryEx}</h2>
            <span className="font-label text-[10px] text-muted-foreground">Click one to begin</span>
          </div>
          <div className="grid md:grid-cols-3">
            {t.examples.map((example, index) => (
              <CooldownButton key={example} onClick={() => setIdea(example)} className="group flex min-h-28 items-start gap-4 border-b border-border p-5 text-start text-sm leading-relaxed last:border-b-0 hover:bg-accent md:border-b-0 md:border-e md:last:border-e-0 sm:px-7">
                <span className="font-label mt-1 text-[10px] font-semibold text-primary">0{index + 1}</span>
                <span className="flex-1">{example}</span>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" aria-hidden="true" />
              </CooldownButton>
            ))}
          </div>
        </section>

        {(prompt || loading) && (
          <section className="border-x border-b border-foreground bg-card" aria-live="polite">
            <div className="flex items-center justify-between border-b border-foreground bg-accent px-5 py-3 sm:px-7">
              <h2 className="font-label flex items-center gap-2 text-[11px] font-semibold uppercase">
                <span className={`inline-block h-2 w-2 rounded-full border border-foreground ${loading ? "animate-pulse bg-card" : "bg-primary"}`} />
                {loading ? t.writing : t.ready}
              </h2>
              <span className="font-label text-[10px]">OUTPUT / 02</span>
            </div>
            <div className="p-5 sm:p-8">
              <div className="min-h-48 border border-border bg-background p-5 sm:p-7" dir="auto">
                <p className="font-mono-output text-sm leading-7 whitespace-pre-wrap text-card-foreground">
                  {prompt}{loading && <span className="animate-blink text-primary">▍</span>}
                </p>
              </div>
              {ready && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">{t.pasteHint}</p>
                  <CooldownButton onClick={copyPrompt} className="primary-button inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? t.copied : t.copy}
                  </CooldownButton>
                </div>
              )}
            </div>
          </section>
        )}

        {session && account && (
          <section className="border-x border-b border-foreground bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-foreground px-5 py-4 sm:px-7">
              <h2 className="font-label flex items-center gap-2 text-xs font-semibold uppercase"><History className="h-4 w-4" />Your saved history</h2>
              <CooldownButton onClick={() => supabase.auth.signOut()} className="outline-button px-3 py-1.5 text-xs font-semibold">Sign out</CooldownButton>
            </div>
            <div className="p-5 sm:p-7">
              <p className="text-sm text-muted-foreground">Your requests, prompts, name and preferences are saved privately to your account.</p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input aria-label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} placeholder="Display name" className="min-w-0 flex-1 border border-input bg-background px-3 py-2.5 text-sm focus:outline-2 focus:outline-primary" />
                <CooldownButton onClick={() => saveProfileFn({ data: { displayName, preferences: settings } }).catch(() => setError("Could not save your profile."))} className="outline-button px-4 py-2 text-sm font-semibold">Save name</CooldownButton>
              </div>
              <div className="mt-5 divide-y divide-border border-y border-border">
                {account.history.length === 0 && <p className="py-5 text-sm text-muted-foreground">No saved requests yet.</p>}
                {account.history.map((item) => (
                  <details key={item.id} className="group py-4">
                    <summary className="cursor-pointer list-none text-sm font-semibold text-foreground" dir="auto">{item.idea}</summary>
                    <p className="font-label mt-2 text-[10px] uppercase text-muted-foreground">{new Date(item.created_at).toLocaleString()} · {item.status}</p>
                    {item.prompt && <p className="font-mono-output mt-3 whitespace-pre-wrap border-s-2 border-accent ps-4 text-xs leading-6 text-muted-foreground" dir="auto">{item.prompt}</p>}
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="about" className="grid border-x border-b border-foreground md:grid-cols-[1fr_1.5fr]">
          <div className="paper-dots flex min-h-52 items-center justify-center border-b border-foreground bg-accent p-8 md:border-b-0 md:border-e">
            <p className="font-display max-w-xs text-center text-3xl leading-tight sm:text-4xl">Built by a student,<br />not a startup.</p>
          </div>
          <div className="bg-background p-6 sm:p-9">
            <p className="font-label text-[11px] font-semibold uppercase text-primary">{t.about}</p>
            <h2 className="font-display mt-3 text-3xl">{t.aboutTitle}</h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">{t.aboutBody}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="https://instagram.com/4hmadzaxo7" target="_blank" rel="noopener noreferrer" dir="ltr" className="outline-button inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold"><Instagram className="h-4 w-4" />@4hmadzaxo7</a>
              <a href="https://instagram.com/4hmadzaxo7" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold link-underline">{t.contactInsta}<ArrowRight className="h-4 w-4 rtl:rotate-180" /></a>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{t.forAdsBody}</p>
          </div>
        </section>

        <section id="extras" className="grid border-x border-b border-foreground lg:grid-cols-2" aria-label="Optional account and YouTube extras">
          <div className="border-b border-foreground bg-card p-6 sm:p-8 lg:border-b-0 lg:border-e">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-label text-[10px] font-semibold uppercase text-primary">Optional / your account</p>
                <h2 className="font-display mt-3 text-2xl sm:text-3xl">Keep your prompts.</h2>
              </div>
              <UserRound className="h-7 w-7" aria-hidden="true" />
            </div>
            {session ? (
              <div className="mt-5">
                <p className="text-sm leading-relaxed text-muted-foreground">You’re signed in. Your saved history and settings are attached to this account.</p>
                <a href="#workspace" className="mt-4 inline-flex items-center gap-2 text-sm font-bold link-underline">Back to your workspace<ArrowRight className="h-4 w-4 rtl:rotate-180" /></a>
              </div>
            ) : (
              <div className="mt-5">
                <p className="text-sm leading-relaxed text-muted-foreground">Sign in only if you want to save requests, prompts, your name and preferences. You never need an account to make a prompt.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <CooldownButton onClick={() => signIn("google")} className="google-signin outline-button inline-flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold">
                    <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                    Continue with Google
                  </CooldownButton>
                  <button type="button" className="lovable-auth-button" onClick={() => signIn("lovable")}>Continue with Lovable</button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-background p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-label text-[10px] font-semibold uppercase text-primary">Optional / support the maker</p>
                <h2 className="font-display mt-3 text-2xl sm:text-3xl">Watch. Subscribe. Or don’t.</h2>
              </div>
              <Youtube className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">PromptForge is free whether you subscribe or not. If you enjoy it, Random Kurd Tech Dude makes more things on YouTube.</p>
            <a href={YOUTUBE_SUBSCRIBE_URL} target="_blank" rel="noopener noreferrer" className="primary-button mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold"><Youtube className="h-4 w-4" />Visit the YouTube channel</a>
          </div>
        </section>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-8 sm:px-7">
        <div className="border-x border-b border-foreground bg-foreground px-5 py-8 text-background sm:px-7">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="font-label text-xs font-semibold" dir="ltr">PROMPTFORGE.</p>
              <p className="mt-2 text-sm opacity-70">{t.footer}</p>
            </div>
            <p className="max-w-md text-sm leading-relaxed opacity-80">Made by <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Random Kurd Tech Dude</a> on YouTube.</p>
          </div>
          <div className="mt-8 flex flex-col gap-4 border-t border-background/25 pt-5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <nav className="flex flex-wrap gap-5" aria-label="Legal"><Link to="/terms" className="underline">Terms of Use</Link><Link to="/cookies" className="underline">Cookies and Privacy</Link></nav>
            <p className="opacity-70">© 2026 Ahmad Zaxo · PromptForge. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-border py-4 first:border-t-0 first:pt-0">
      <p className="font-label mb-3 text-[10px] font-semibold uppercase text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function Segmented({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([v, label]) => (
        <CooldownButton key={v} onClick={() => onChange(v)} className={`flex-1 border px-3 py-2 text-sm font-semibold ${value === v ? "border-foreground bg-foreground text-background" : "border-border bg-background text-muted-foreground hover:border-foreground"}`}>
          {label}
        </CooldownButton>
      ))}
    </div>
  );
}
