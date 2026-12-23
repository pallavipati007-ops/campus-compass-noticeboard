import { Watermark } from "@/components/site/Watermark";
import { Button } from "@/components/ui/button";

export function MarksheetCard({
  studentName,
  className,
  examTitle,
  rollNo,
  rows,
}: {
  studentName: string;
  className: string;
  examTitle: string;
  rollNo: string;
  rows: { subject: string; full: number; obtained: number }[];
}) {
  const totalFull = rows.reduce((s, r) => s + r.full, 0);
  const totalObt = rows.reduce((s, r) => s + r.obtained, 0);
  const pct = totalFull > 0 ? ((totalObt / totalFull) * 100).toFixed(1) : "0";

  return (
    <div className="space-y-4">
      <Watermark className="rounded-xl border-2 border-primary/30 bg-card p-6">
        <div className="text-center border-b pb-3 mb-4">
          <h2 className="text-xl font-bold">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</h2>
          <p className="text-sm font-semibold text-primary mt-1">{examTitle} — ମାର୍କସିଟ୍</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-sm mb-4">
          <p><strong>ନାମ:</strong> {studentName}</p>
          <p><strong>ଶ୍ରେଣୀ:</strong> {className}</p>
          <p><strong>ରୋଲ୍ ନଂ:</strong> {rollNo}</p>
        </div>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-y bg-muted/40">
              <th className="p-2 text-left">ବିଷୟ</th>
              <th className="p-2 text-right">ଫୁଲ୍ ମାର୍କ</th>
              <th className="p-2 text-right">ପ୍ରାପ୍ତ ମାର୍କ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.subject} className="border-b">
                <td className="p-2">{r.subject}</td>
                <td className="p-2 text-right">{r.full}</td>
                <td className="p-2 text-right font-semibold">{r.obtained}</td>
              </tr>
            ))}
            <tr className="font-bold bg-muted/30">
              <td className="p-2">ମୋଟ (Total)</td>
              <td className="p-2 text-right">{totalFull}</td>
              <td className="p-2 text-right">{totalObt} ({pct}%)</td>
            </tr>
          </tbody>
        </table>
      </Watermark>
      <Button className="no-print" onClick={() => window.print()}>ମାର୍କସିଟ୍ ପ୍ରିଣ୍ଟ୍ / PDF ସେଭ୍ କରନ୍ତୁ</Button>
    </div>
  );
}
