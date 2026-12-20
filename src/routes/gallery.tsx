import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { galleryQuery } from "@/lib/queries";
import { Image as ImageIcon, Sparkles, Filter, X, ZoomIn, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export const Route = createFileRoute("/gallery")({
  loader: ({ context }) => context.queryClient.ensureQueryData(galleryQuery),
  head: () => ({
    meta: [
      { title: "ଫଟୋ ଗ୍ୟାଲେରୀ (Photo Gallery) — SSVM Sankhula" },
      { name: "description", content: "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର ଶଙ୍ଖୁଳା (ଭଦ୍ରକ) ର ସରସ୍ୱତୀ ପୂଜା, ବାର୍ଷିକ କ୍ରୀଡ଼ା, ବିଜ୍ଞାନ ମେଳା ଏବଂ ସାଂସ୍କୃତିକ କାର୍ଯ୍ୟକ୍ରମର ଫଟୋ ଚିତ୍ର।" },
      { name: "keywords", content: "SSVM Sankhula photos, SSVM Sankhula gallery, Saraswati Shishu Vidya Mandir Bhadrak, Sankhula school functions" },
      { property: "og:title", content: "Photo Gallery — SSVM Sankhula" },
      { property: "og:description", content: "Moments of devotion, knowledge, sports, and cultural excellence at Saraswati Shishu Vidya Mandir, Sankhula." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GalleryPage,
});
type GalleryItem = { id: string; image_url: string; caption: string; category: string };

function GalleryPage() {
  const { data } = useSuspenseQuery(galleryQuery);
  const [filter, setFilter] = useState<string>("all");
  const [zoomItem, setZoomItem] = useState<GalleryItem | null>(null);

  const items = (Array.isArray(data) ? data : []) as GalleryItem[];
  const filtered = filter === "all" ? items : items.filter((x) => x.category?.toLowerCase() === filter.toLowerCase());

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 py-8">
      {/* Header Banner */}
      <div className="mb-8 rounded-3xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-900 p-6 text-white shadow-xl">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-white/20 p-3 backdrop-blur-md">
            <ImageIcon className="h-8 w-8 text-emerald-200" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold md:text-3xl">ଫଟୋ ଗ୍ୟାଲେରୀ (Photo Gallery)</h1>
            <p className="text-sm text-emerald-100">ବିଦ୍ୟାଳୟର ସ୍ମରଣୀୟ ମୁହୂର୍ତ୍ତ ଓ ଉତ୍ସବ ସମୂହ — SSVM ଶଙ୍ଖୁଳା</p>
          </div>
        </div>
      </div>

      {/* Category Filters */}
      <div className="mb-8 flex flex-wrap gap-2">
        {(
          [
            ["all", "ସମସ୍ତ (All)"],
            ["puja", "ପୂଜା ଓ ଉତ୍ସବ (Puja & Events)"],
            ["sports", "କ୍ରୀଡ଼ା (Sports & Krida)"],
            ["science", "ବିଜ୍ଞାନ ମେଳା (Science Fair)"],
            ["cultural", "ସାଂସ୍କୃତିକ (Cultural)"],
          ] as const
        ).map(([k, lbl]) => (
          <Button key={k} size="sm" variant={filter === k ? "default" : "outline"} onClick={() => setFilter(k)}>
            {lbl}
          </Button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground">
          ଏହି ବିଭାଗରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଫଟୋ ଅପଲୋଡ୍ ହୋଇନାହିଁ।
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => setZoomItem(item)}
              className="group relative cursor-pointer overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                <img src={item.image_url} alt={item.caption || "SSVM Sankhula"} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
              </div>
              <div className="p-3">
                <p className="font-display text-sm font-semibold text-foreground line-clamp-1">{item.caption || "ବିଦ୍ୟାଳୟ କାର୍ଯ୍ୟକ୍ରମ"}</p>
                {item.category && <span className="text-xs uppercase text-muted-foreground">{item.category}</span>}
              </div>
              <div className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white opacity-0 transition group-hover:opacity-100">
                <ZoomIn className="h-4 w-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      <Dialog open={!!zoomItem} onOpenChange={() => setZoomItem(null)}>
        <DialogContent className="max-w-3xl overflow-hidden p-2">
          {zoomItem && (
            <div className="space-y-3">
              <img src={zoomItem.image_url} alt={zoomItem.caption} className="max-h-[75vh] w-full rounded-lg object-contain" />
              <div className="p-2 text-center">
                <h3 className="font-display text-lg font-bold">{zoomItem.caption}</h3>
                {zoomItem.category && <p className="text-xs text-muted-foreground uppercase">{zoomItem.category}</p>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
