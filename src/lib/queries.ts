import { queryOptions } from "@tanstack/react-query";
import {
  getSiteConfig,
  getHomeData,
  getTodayShloka,
  getNoticesList,
  getGalleryList,
  getFeeInfo,
  getRepositoryList,
} from "./public.functions";

export const siteQuery = queryOptions({ queryKey: ["site"], queryFn: () => getSiteConfig(), staleTime: 60_000 });
export const homeQuery = queryOptions({ queryKey: ["home"], queryFn: () => getHomeData(), staleTime: 60_000 });
export const shlokaQuery = queryOptions({ queryKey: ["shloka"], queryFn: () => getTodayShloka(), staleTime: 3_600_000 });
export const noticesQuery = queryOptions({ queryKey: ["notices"], queryFn: () => getNoticesList(), staleTime: 60_000 });
export const galleryQuery = queryOptions({ queryKey: ["gallery"], queryFn: () => getGalleryList(), staleTime: 60_000 });
export const feeQuery = queryOptions({ queryKey: ["fees"], queryFn: () => getFeeInfo(), staleTime: 60_000 });
export const repoQuery = queryOptions({ queryKey: ["repository"], queryFn: () => getRepositoryList(), staleTime: 60_000 });
