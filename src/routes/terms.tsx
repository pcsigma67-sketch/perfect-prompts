import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use — PromptForge" },
      { name: "description", content: "The rules for using PromptForge, saved prompt history, liability limits and copyright." },
      { property: "og:title", content: "Terms of Use — PromptForge" },
      { property: "og:description", content: "The rules for using PromptForge, saved prompt history, liability limits and copyright." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-14 text-foreground">
      <Link to="/" className="text-sm text-primary">← Back to PromptForge</Link>
      <h1 className="font-display mt-8 text-5xl">Terms of Use</h1>
      <p className="mt-3 text-sm text-muted-foreground">Effective 1 November 2026</p>
      <div className="mt-10 space-y-8 text-sm leading-7 text-muted-foreground">
        <Section title="1. Accepting these terms">You must accept these Terms before using PromptForge. If you do not agree, do not use the site.</Section>
        <Section title="2. Allowed use">Use PromptForge only for legal, safe and ethical ideas. Do not request prompts for violence, stealing, hacking, drugs, weapons, fraud, harassment or any other harmful or illegal activity. We may refuse requests or remove access when these rules are broken.</Section>
        <Section title="3. Your requests and history">When you are signed in, we save your ideas, generated prompts, display name and site preferences so you can see your history. Your ideas are sent to an AI service to create the prompt. Do not submit passwords, private documents or sensitive personal information.</Section>
        <Section title="4. AI results">AI results can be incomplete or wrong. Check them yourself before relying on them. You are responsible for how you use any prompt or result.</Section>
        <Section title="5. No warranty">PromptForge is provided “as is” and “as available”, without guarantees that it will always work, stay free of errors or meet your needs.</Section>
        <Section title="6. Limitation of liability and claims">To the fullest extent allowed by law, PromptForge and Ahmad Zaxo are not liable for indirect, incidental, special or consequential losses, lost data, lost profits, or harm caused by AI results or your use of the site. To the fullest extent allowed by law, you agree not to bring claims against PromptForge or Ahmad Zaxo arising from your use of the site. Nothing here removes rights that cannot legally be waived or limited.</Section>
        <Section title="7. YouTube support">We ask visitors to subscribe to the Random Kurd Tech Dude YouTube channel before using PromptForge. PromptForge remains free forever for visitors who subscribe.</Section>
        <Section title="8. Copyright">© 2026 Ahmad Zaxo. All rights reserved. The PromptForge name, design, site text and code may not be copied or reused without permission. You keep your own ideas.</Section>
        <Section title="9. Contact">Questions about these Terms can be sent on Instagram to @4hmadzaxo7.</Section>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section><h2 className="font-display mb-2 text-2xl text-foreground">{title}</h2><p>{children}</p></section>;
}
