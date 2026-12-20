import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { siteQuery } from "@/lib/queries";
import { readContent } from "@/lib/site-content";
import { useLang } from "@/lib/i18n";
import logoAsset from "@/assets/ssvm_logo_640.webp.asset.json";

export const DEFAULT_LOGO = logoAsset.url;

export function useSite() {
  const { data } = useSuspenseQuery(siteQuery);
  const { lang } = useLang();
  const qc = useQueryClient();
  const c = useCallback((key: string) => readContent(data.content, key, lang), [data.content, lang]);
  const img = useCallback((key: string, fallback: string) => data.images[key] || fallback, [data.images]);
  const refresh = useCallback(() => void qc.invalidateQueries({ queryKey: ["site"] }), [qc]);
  return { c, img, logo: data.images["logo"] || DEFAULT_LOGO, content: data.content, images: data.images, aiSetupDone: data.aiSetupDone, refresh };
}
