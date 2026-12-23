import { Watermark } from "@/components/site/Watermark";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function WeeklyNotesList({
  notes,
}: {
  notes: { id: string; title: string; subject: string; week_label: string; content_md: string }[];
}) {
  if (notes.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        ବର୍ତ୍ତମାନ କୌଣସି ସାପ୍ତାହିକ ନୋଟ୍ସ ପ୍ରକାଶିତ ହୋଇନାହିଁ।
      </p>
    );
  }
  return (
    <div className="space-y-4">
      {notes.map((n) => (
        <Watermark key={n.id} className="rounded-xl border bg-card">
          <Card className="border-0 bg-transparent shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{n.title}</CardTitle>
              <p className="text-xs text-muted-foreground">{n.subject} · {n.week_label}</p>
            </CardHeader>
            <CardContent className="whitespace-pre-wrap text-sm leading-relaxed">
              {n.content_md}
            </CardContent>
          </Card>
        </Watermark>
      ))}
    </div>
  );
}
