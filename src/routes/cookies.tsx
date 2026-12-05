import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Cookies and Privacy — PromptForge" },
      { name: "description", content: "How PromptForge uses cookies, browser storage, sign-in data, saved history and visit statistics." },
      { property: "og:title", content: "Cookies and Privacy — PromptForge" },
      { property: "og:description", content: "How PromptForge uses cookies, browser storage, sign-in data, saved history and visit statistics." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CookiesPage,
});

function CookiesPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-14 text-foreground">
      <Link to="/" className="text-sm text-primary">← Back to PromptForge</Link>
      <h1 className="font-display mt-8 text-5xl">Cookies and Privacy</h1>
      <div className="mt-10 space-y-6 text-sm leading-7 text-muted-foreground">
        <p><strong className="text-foreground">Necessary browser storage.</strong> We save your language, sound, motion and prompt-style choices, your cookie notice choice and your Terms acceptance in your browser. Sign-in also stores the session that keeps you signed in.</p>
        <p><strong className="text-foreground">Saved account data.</strong> When signed in, we save your ideas, generated prompts, display name, preferences and Terms acceptance. Your ideas are sent to an AI service to make prompts.</p>
        <p><strong className="text-foreground">Sign-in.</strong> If you choose Google or Lovable sign-in, that service receives the information needed to sign you in.</p>
        <p><strong className="text-foreground">Visit statistics.</strong> Lovable’s analytics uses no cookies, stores nothing on your device, doesn’t keep IP addresses and doesn’t identify visitors. Lovable collects this data for us. <a className="text-primary underline" href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">Lovable’s privacy policy</a> explains how it handles it. It records pages visited, where visitors came from, country, browser, operating system, device type, time on site, page speed, errors and clicks. Detailed data is kept for 90 days and daily summaries for a year.</p>
        <p>We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn’t identify you.</p>
        <p><strong className="text-foreground">Hosting cookie.</strong> Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
        <p><strong className="text-foreground">YouTube.</strong> The optional subscribe link opens YouTube in a new tab. YouTube handles your visit under its own policies.</p>
      </div>
    </main>
  );
}
