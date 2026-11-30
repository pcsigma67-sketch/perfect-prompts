import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { TERMS_VERSION } from "@/lib/legal";

export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [profile, consent, history] = await Promise.all([
      supabase.from("profiles").select("display_name, preferences").eq("id", userId).maybeSingle(),
      supabase.from("consents").select("terms_version").eq("user_id", userId).maybeSingle(),
      supabase.from("prompt_requests").select("id, idea, prompt, status, created_at").order("created_at", { ascending: false }).limit(20),
    ]);
    if (profile.error || consent.error || history.error) throw new Error("Could not load your account.");
    return {
      displayName: profile.data?.display_name ?? "",
      preferences: JSON.stringify(profile.data?.preferences ?? {}),
      termsVersion: consent.data?.terms_version ?? null,
      history: history.data ?? [],
    };
  });

export const acceptTerms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("consents")
      .upsert({ user_id: context.userId, terms_version: TERMS_VERSION, accepted_at: new Date().toISOString() });
    if (error) throw new Error("Could not save your acceptance.");
    return { termsVersion: TERMS_VERSION };
  });

const profileSchema = z.object({
  displayName: z.string().trim().max(80),
  preferences: z.object({
    lang: z.enum(["en", "ar", "ckb", "kmr"]),
    sound: z.enum(["off", "rain", "fire"]),
    volume: z.number().min(0).max(1),
    motion: z.boolean(),
    style: z.enum(["professional", "creative", "simple", "detailed"]),
  }),
});

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => profileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ display_name: data.displayName, preferences: data.preferences })
      .eq("id", context.userId);
    if (error) throw new Error("Could not save your profile.");
    return { ok: true };
  });
