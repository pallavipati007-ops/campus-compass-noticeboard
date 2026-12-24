import { useState, useEffect } from "react";
import { Bus, Plus, Trash2, Smartphone, Clock, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { adminSaveContent } from "@/lib/admin.functions";
import {
  listDriverAdminConfig,
  DEFAULT_BUS_SCHEDULE,
  type BusSchedule,
  type StoredDriver,
} from "@/lib/driver-sync.functions";

export type SchoolDriver = StoredDriver;

export function DriverManager({ t }: { t: string }) {
  const [drivers, setDrivers] = useState<SchoolDriver[]>([]);
  const [schedule, setSchedule] = useState<BusSchedule>(DEFAULT_BUS_SCHEDULE);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busNumber, setBusNumber] = useState("");
  const [route, setRoute] = useState("");
  const [pin, setPin] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    listDriverAdminConfig({ data: { token: t } })
      .then((res) => {
        if (!alive) return;
        setDrivers(res.drivers);
        setSchedule(res.schedule);
      })
      .catch(() => toast.error("ଡ୍ରାଇଭର୍ ତଥ୍ୟ ଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ।"))
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [t]);

  const saveDrivers = async (list: SchoolDriver[]) => {
    await adminSaveContent({
      data: { token: t, values: { school_drivers_json: JSON.stringify(list) } },
    });
    setDrivers(list);
  };

  const handleSaveSchedule = async () => {
    setSaving(true);
    try {
      await adminSaveContent({
        data: { token: t, values: { bus_schedule_json: JSON.stringify(schedule) } },
      });
      toast.success("ସ୍କୁଲ୍ ବସ୍ ଚଳାଚଳ ସମୟ ସେଭ୍ ହେଲା!");
    } catch {
      toast.error("ବସ୍ ସମୟ ସେଭ୍ ହୋଇପାରିଲା ନାହିଁ।");
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !busNumber.trim() || !pin.trim()) {
      toast.error("ନାମ, ଫୋନ୍, ଗାଡ଼ି ନମ୍ବର ଓ ପିନ୍ ଲେଖନ୍ତୁ।");
      return;
    }
    setSaving(true);
    try {
      const newDrv: SchoolDriver = {
        id: "drv-" + Date.now(),
        name: name.trim(),
        phone: phone.trim(),
        busNumber: busNumber.trim(),
        route: route.trim() || "ଶଙ୍ଖୁଳା ସ୍କୁଲ୍ ରୁଟ୍",
        pin: pin.trim(),
      };
      await saveDrivers([...drivers, newDrv]);
      setName("");
      setPhone("");
      setBusNumber("");
      setRoute("");
      setPin("");
      toast.success("ନୂତନ ଡ୍ରାଇଭର୍ ଡାଟାବେସ୍‌ରେ ସେଭ୍ ହେଲା!");
    } catch {
      toast.error("ଡ୍ରାଇଭର୍ ସେଭ୍ ହୋଇପାରିଲା ନାହିଁ।");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("ଏହି ଡ୍ରାଇଭର୍ ପ୍ରୋଫାଇଲ୍ କାଢ଼ିଦେବେ?")) return;
    try {
      await saveDrivers(drivers.filter((d) => d.id !== id));
      toast.info("ଡ୍ରାଇଭର୍ କଢ଼ାଗଲା।");
    } catch {
      toast.error("ଡ୍ରାଇଭର୍ କଢ଼ାଯାଇ ପାରିଲା ନାହିଁ।");
    }
  };

  const handleResetLock = () => {
    localStorage.removeItem("ssvm_driver");
    localStorage.removeItem("ssvm_driver_locked");
    toast.success("ଏହି ଡିଭାଇସ୍‌ର ଡ୍ରାଇଭର୍ ଲକ୍ ରିସେଟ୍ ହେଲା।");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Bus className="h-6 w-6 text-primary" /> ସ୍କୁଲ୍ ବସ୍ ଓ ଡ୍ରାଇଭର୍ ପରିଚାଳନା ({drivers.length})
          </h2>
          <p className="text-sm text-muted-foreground">
            ସମସ୍ତ ଗାଡ଼ି, ଡ୍ରାଇଭର୍ ଓ ଚଳାଚଳ ସମୟ ଏଠାରେ ସେଟ୍ କରନ୍ତୁ।
          </p>
        </div>
        <Button variant="outline" onClick={handleResetLock} className="gap-2">
          <Smartphone className="h-4 w-4" /> ଡ୍ରାଇଭର୍ ଡିଭାଇସ୍ ଲକ୍ ରିସେଟ୍
        </Button>
      </div>

      <Card className="border-primary/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" /> ସ୍କୁଲ୍ ବସ୍ ଚଳାଚଳ ସମୟ (Admin Set)
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-5 items-end">
          <div>
            <label className="text-xs font-bold">ସକାଳ ଆରମ୍ଭ</label>
            <Input type="time" value={schedule.morningStart} onChange={(e) => setSchedule({ ...schedule, morningStart: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-bold">ସକାଳ ଶେଷ</label>
            <Input type="time" value={schedule.morningEnd} onChange={(e) => setSchedule({ ...schedule, morningEnd: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-bold">ଅପରାହ୍ନ ଆରମ୍ଭ</label>
            <Input type="time" value={schedule.afternoonStart} onChange={(e) => setSchedule({ ...schedule, afternoonStart: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-bold">ଅପରାହ୍ନ ଶେଷ</label>
            <Input type="time" value={schedule.afternoonEnd} onChange={(e) => setSchedule({ ...schedule, afternoonEnd: e.target.value })} />
          </div>
          <Button onClick={handleSaveSchedule} disabled={saving} className="gap-2">
            <Save className="h-4 w-4" /> ସମୟ ସେଭ୍
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" /> ନୂଆ ଡ୍ରାଇଭର୍ ଯୋଡ଼ନ୍ତୁ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs font-bold">ଡ୍ରାଇଭର୍‌ଙ୍କ ନାମ</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-bold">ମୋବାଇଲ୍ ନମ୍ବର</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-bold">ଗାଡ଼ି / ବସ୍ ନମ୍ବର</label>
                <Input placeholder="OD-22-B-1234" value={busNumber} onChange={(e) => setBusNumber(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-bold">ରୁଟ୍ ବିବରଣୀ</label>
                <Input value={route} onChange={(e) => setRoute(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-bold">ଲଗ୍‌ଇନ୍ ପିନ୍</label>
                <Input type="password" value={pin} onChange={(e) => setPin(e.target.value)} required />
              </div>
              <Button type="submit" disabled={saving} className="w-full gap-2">
                <Plus className="h-4 w-4" /> ଡ୍ରାଇଭର୍ ସେଭ୍ କରନ୍ତୁ
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            <p className="text-sm text-muted-foreground p-4">ଲୋଡ୍ ହେଉଛି…</p>
          ) : drivers.length === 0 ? (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଡ୍ରାଇଭର୍ ଯୋଡ଼ାଯାଇ ନାହାନ୍ତି।
            </Card>
          ) : (
            drivers.map((drv) => (
              <Card key={drv.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base">{drv.name}</span>
                    <span className="rounded bg-muted px-2 py-0.5 text-xs font-semibold">{drv.busNumber}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {drv.phone} · ରୁଟ୍: {drv.route} · ପିନ୍: <span className="font-mono">{drv.pin}</span>
                  </div>
                </div>
                <Button size="sm" variant="ghost" className="text-destructive h-8 w-8 p-0" onClick={() => handleDelete(drv.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
