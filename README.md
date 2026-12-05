# PromptForge

A small, multilingual prompt-writing workspace by Ahmad Zaxo. Describe an idea in everyday language and receive a clear prompt you can paste into an AI assistant.

## Run locally

Use Node.js 22 or newer and Bun:

```sh
bun install
bun run dev
```

Checks:

```sh
bun run test
bun run build
```

## Put this site on your own GitHub and Vercel

1. In Lovable, open **Project Settings → Git → Connect GitHub**. Connecting creates a fresh private repository containing this site; it cannot attach a repository that already exists.
2. Open [vercel.com/new](https://vercel.com/new), choose **Import Git Repository**, and select the new PromptForge repository. Vercel detects **TanStack Start** automatically. Keep its detected install command, `vite build` build command, and output settings; `vercel.json` makes the framework choice explicit.
3. In Vercel, open **Project Settings → Environment Variables** and add the values below for Production and Preview. Never commit secret values to GitHub.

| Name | Where the value comes from |
| --- | --- |
| `VITE_SUPABASE_URL` | Your existing backend URL (the public backend address). |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Your existing backend publishable key. This is public, not a secret. |
| `SUPABASE_URL` | The same backend URL, for server routes. |
| `SUPABASE_PUBLISHABLE_KEY` | The same publishable key, for server routes. |
| `LOVABLE_API_KEY` | Your own AI Gateway key. Keep this secret and never use a `VITE_` prefix. |
| `AI_BASE_URL` | Optional. Defaults to `https://ai.gateway.lovable.dev/v1`. |
| `AI_MODEL` | Optional. Defaults to `openai/gpt-6-astra`. |

4. In the backend's **Authentication → URL Configuration**, add your Vercel production domain and preview URL pattern to the allowed redirect URLs. Add the production domain to Site URL. This is required for optional Google/Lovable sign-in; guest prompt generation does not need it.
5. Deploy, open the Vercel URL, accept the Terms and generate a test prompt. Then test sign-in and saved history if you enabled it.

Every later push to the GitHub branch connected to Vercel creates a new deployment. A Vercel-hosted copy does not show the Lovable badge.

## Project notes

- Prompt history, display names and preferences are saved only for signed-in users.
- Guests and signed-in users must accept the current Terms before generating.
- YouTube subscribing and signing in are optional.
- Keep the security headers in `src/server.ts`, same-origin checks and rate limiting in the prompt API, and the per-button cooldown behavior.
