export const TERMS_VERSION = "2026-11-01";
export const YOUTUBE_URL = "https://youtube.com/@randomkurdtechdude";
export const YOUTUBE_SUBSCRIBE_URL = "https://youtube.com/@randomkurdtechdude?sub_confirmation=1";

export function hasCurrentConsent(version: string | null | undefined) {
  return version === TERMS_VERSION;
}
