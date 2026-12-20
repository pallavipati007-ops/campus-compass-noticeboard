
import { useState, useEffect } from "react";
import { Bus, Plus, Trash2, ShieldCheck, Smartphone, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { adminSaveContent } from "@/lib/admin.functions";

export interface SchoolDriver {
  id: string;
  name: string;
  phone: string;
  busNumber: string;
  route: string;
  pin: string;
}

const DEFAULT_DRIVERS: SchoolDriver[] = [
  {
    id: "drv-1",
    name: "ମନୋଜ କୁମାର ବେହେରା",
    phone: "9437000001",
    busNumber: "OD-22-B-1234 (ବସ୍ ୧)",
    route: "ଶଙ୍ଖୁଳା - ଭଦ୍ରକ ଟାଉନ୍ ରୁଟ୍",
    pin: "2026",
  },
  {
    id: "drv-2",
    name: "ରବୀନ୍ଦ୍ର ନାଥ ରାଉତ",
    phone: "9437000002",
    busNumber: "OD-22-A-5678 (ବସ୍ ୨)",
    route: "ଧିଆଭୁଇଁପୁର - ରାନ୍ଦିଆ - ସ୍କୁଲ୍",
    pin: "2026",
  },
];

export function DriverManager({ t }: { t: string }) {
  const [drivers, setDrivers] = useState<SchoolDriver[]>(() => {
    try {
      const saved = localStorage.getItem("ssvm_school_drivers");
      return saved ? JSON.parse(saved) : DEFAULT_DRIVERS;
    } catch {
      return DEFAULT_DRIVERS;
    }
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busNumber, setBusNumber] = useState("");
  const [route, setRoute] = useState("");
  const [pin, setPin] = useState("2026");
  const [saving, setSaving] = useState(false);

  const saveDrivers = async (list: SchoolDriver[]) => {
    setDrivers(list);
    try {
      localStorage.setItem("ssvm_school_drivers", JSON.stringify(list));
      await adminSaveContent({
        data: {
          token: t,
          values: { school_drivers_json: JSON.stringify(list) },
        },
      });
    } catch {}
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !busNumber.trim()) {
      toast.error("ନାମ, ଫୋନ୍ ଓ ଗାଡ଼ି ନମ୍ବର ଲେଖନ୍ତୁ।");
      return;
    }
    setSaving(true);
    const newDrv: SchoolDriver = {
      id: "drv-" + Date.now(),
      name: name.trim(),
      phone: phone.trim(),
      busNumber: busNumber.trim(),
      route: route.trim() || "ଶଙ୍ଖୁଳା ସ୍କୁଲ୍ ରୁଟ୍",
      pin: pin.trim() || "2026",
    };
    const updated = [...drivers, newDrv];
    await saveDrivers(updated);
    setName("");
    setPhone("");
    setBusNumber("");
    setRoute("");
    setPin("2026");
    setSaving(false);
    toast.success("ନୂତନ ଡ୍ରାଇଭର୍ ପ୍ରୋଫାଇଲ୍ ସେଭ୍ ହେଲା!");
  };

  const handleDelete = async (id: string) => {
    if (confirm("ଏହି ଡ୍ରାଇଭର୍ ପ୍ରୋଫାଇଲ୍ କାଢ଼ିଦେବେ?")) {
      const updated = drivers.filter((d) => d.id !== id);
      await saveDrivers(updated);
      toast.info("ଡ୍ରାଇଭର୍ କଢ଼ାଗଲା।");
    }
  };

  const handleResetLock = () => {
    localStorage.removeItem("ssvm_driver");
    localStorage.removeItem("ssvm_driver_locked");
    toast.success("ସମସ୍ତ ଡ୍ରାଇଭର୍ ଫୋନ୍ ଲକ୍ ରିସେଟ୍ କରାଗଲା!");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Bus className="h-6 w-6 text-amber-500" /> ସ୍କୁଲ୍ ବସ୍ ଓ ଡ୍ରାଇଭର୍ ପରିଚାଳନା ({drivers.length})
          </h2>
          <p className="text-sm text-muted-foreground">
            ସ୍କୁଲ୍‌ର ସମସ୍ତ ଗାଡ଼ି ଓ ଡ୍ରାଇଭର୍ ସେଟ୍ କରନ୍ତୁ। ଛାତ୍ରମାନେ ଗାଡ଼ି ନମ୍ବର ମାରି ଲାଇଭ୍ ଟ୍ରାକ୍ କରିବେ।
          </p>
        </div>
        <Button variant="outline" onClick={handleResetLock} className="border-amber-500 text-amber-800 gap-2">
          <Smartphone className="h-4 w-4" /> ଡ୍ରାଇଭର୍ ଡିଭାଇସ୍ ଲକ୍ ରିସେଟ୍
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1 border-amber-500/30">
          <CardHeader className="bg-amber-50 dark:bg-amber-950/20">
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="h-4 w-4 text-amber-600" /> ନୂଆ ଡ୍ରାଇଭର୍ ଯୋଡ଼ନ୍ତୁ
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs font-bold">ଡ୍ରାଇଭର୍‌ଙ୍କ ନାମ</label>
                <Input placeholder="ଯଥା: ମନୋଜ କୁମାର ବେହେରା" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-bold">ମୋବାଇଲ୍ ନମ୍ବର</label>
                <Input placeholder="ଯଥା: 9437000000" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-bold">ଗାଡ଼ି / ବସ୍ ନମ୍ବର</label>
                <Input placeholder="ଯଥା: OD-22-B-1234 (ବସ୍ ୧)" value={busNumber} onChange={(e) => setBusNumber(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-bold">ରୁଟ୍ ବିବରଣୀ</label>
                <Input placeholder="ଯଥା: ଶଙ୍ଖୁଳା - ଭଦ୍ରକ ଟାଉନ୍" value={route} onChange={(e) => setRoute(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-bold">ଲଗ୍‌ଇନ୍ ପିନ୍ / ପାସୱାର୍ଡ</label>
                <Input placeholder="ଡିଫଲ୍ଟ: 2026" value={pin} onChange={(e) => setPin(e.target.value)} />
              </div>
              <Button type="submit" disabled={saving} className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold gap-2">
                <Plus className="h-4 w-4" /> ଡ୍ରାଇଭର୍ ସେଭ୍ କରନ୍ତୁ
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-3">
          {drivers.map((drv) => (
            <Card key={drv.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-base">{drv.name}</span>
                  <span className="rounded bg-amber-100 text-amber-900 px-2 py-0.5 text-xs font-semibold">{drv.busNumber}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  📞 {drv.phone} · ରୁଟ୍: {drv.route} · ପିନ୍: <span className="font-mono">{drv.pin}</span>
                </div>
              </div>
              <Button size="sm" variant="ghost" className="text-destructive h-8 w-8 p-0" onClick={() => handleDelete(drv.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
