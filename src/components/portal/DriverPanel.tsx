import { useState, useEffect, useRef, useCallback } from "react";
import { Bus, MapPin, Navigation, Lock, Play, Square, UserPlus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  listAvailableStudentsForDriver,
  listMyBusStudents,
  assignStudentToBus,
  removeStudentFromBus,
  updateBusLiveLocation,
} from "@/lib/driver-sync.functions";

export type DriverInfo = {
  id?: string;
  name: string;
  phone: string;
  gmail: string;
  busNumber: string;
  pin?: string;
  role: "driver";
  locked: true;
};

interface AvailableStudent {
  id: string;
  name: string;
  class_name: string;
  roll_no: string | null;
}

interface AssignedStudent {
  studentId: string;
  name: string;
  className: string;
  rollNo: string;
  stopName: string;
}

export function DriverPanel({ driver }: { driver: DriverInfo; onLogout?: () => void }) {
  const [isTracking, setIsTracking] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [speed, setSpeed] = useState(0);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState(driver.pin || "");
  const [pinReady, setPinReady] = useState(Boolean(driver.pin));
  const [available, setAvailable] = useState<AvailableStudent[]>([]);
  const [assigned, setAssigned] = useState<AssignedStudent[]>([]);
  const [pickedStudent, setPickedStudent] = useState("");
  const [stopName, setStopName] = useState("");
  const [busy, setBusy] = useState(false);
  const lastPushRef = useRef(0);

  const auth = useCallback(
    () => ({ driverPhone: driver.phone, busNumber: driver.busNumber, driverPin: pinInput }),
    [driver.phone, driver.busNumber, pinInput]
  );

  const loadStudents = useCallback(async () => {
    if (!pinReady || !pinInput.trim()) return;
    try {
      const [avail, mine] = await Promise.all([
        listAvailableStudentsForDriver({ data: auth() }),
        listMyBusStudents({ data: auth() }),
      ]);
      setAvailable(avail);
      setAssigned(mine);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ଛାତ୍ର ତାଲିକା ଲୋଡ୍ ବିଫଳ।");
      setPinReady(false);
    }
  }, [auth, pinReady, pinInput]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const startGps = () => {
    if (!pinReady) {
      toast.error("ପ୍ରଥମେ ଆପଣଙ୍କ ଡ୍ରାଇଭର୍ ପିନ୍ ଯାଞ୍ଚ କରନ୍ତୁ।");
      return;
    }
    if (!navigator.geolocation) {
      toast.error("ଆପଣଙ୍କ ମୋବାଇଲ୍‌ରେ GPS ସୁବିଧା ନାହିଁ।");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const curSpeed = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0;
        const curTime = new Date().toLocaleTimeString("or-IN", { hour: "2-digit", minute: "2-digit" });
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSpeed(curSpeed);
        setLastUpdated(curTime);

        const now = Date.now();
        if (now - lastPushRef.current < 5000) return;
        lastPushRef.current = now;
        void updateBusLiveLocation({
          data: {
            ...auth(),
            isActive: true,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            speed: curSpeed,
          },
        }).catch(() => {});
      },
      (err) => toast.error(`GPS ତ୍ରୁଟି: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    setWatchId(id);
    setIsTracking(true);
    toast.success("ଲାଇଭ୍ GPS ଚାଲୁ ହେଲା!");
  };

  const stopGps = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
    setIsTracking(false);
    if (pinReady) {
      void updateBusLiveLocation({
        data: { ...auth(), isActive: false, latitude: null, longitude: null, speed: null },
      }).catch(() => {});
    }
    toast.info("GPS ଟ୍ରାକିଂ ବନ୍ଦ କରାଗଲା।");
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickedStudent) {
      toast.error("ଛାତ୍ର ବାଛନ୍ତୁ।");
      return;
    }
    setBusy(true);
    try {
      await assignStudentToBus({
        data: { ...auth(), studentId: pickedStudent, stopName: stopName.trim() },
      });
      setPickedStudent("");
      setStopName("");
      toast.success("ଛାତ୍ର ବସ୍ ରୁଟ୍‌ରେ ଯୋଡ଼ାଗଲେ!");
      await loadStudents();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ଆସାଇନ୍ ବିଫଳ।");
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (studentId: string) => {
    setBusy(true);
    try {
      await removeStudentFromBus({ data: { ...auth(), studentId } });
      toast.info("ଛାତ୍ରଙ୍କୁ ବସ୍ ତାଲିକାରୁ ବାଦ୍ ଦିଆଗଲା।");
      await loadStudents();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "କଢ଼ାଯାଇ ପାରିଲା ନାହିଁ।");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-2 border-primary/30 shadow-sm">
        <CardHeader className="flex flex-wrap items-center justify-between gap-4 pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary p-2.5 text-primary-foreground shadow">
              <Bus className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">ଚାଳକ କାର୍ଯ୍ୟକ୍ଷେତ୍ର</CardTitle>
              <p className="text-sm text-muted-foreground">
                {driver.name} · {driver.phone} · <span className="font-bold">{driver.busNumber}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold">
            <Lock className="h-3.5 w-3.5" /> ଡିଭାଇସ୍ ସୁରକ୍ଷିତ ଲକ୍
          </div>
        </CardHeader>
      </Card>

      {!pinReady && (
        <Card className="p-4 flex flex-wrap items-center gap-3">
          <Input
            type="password"
            placeholder="ଆଡମିନ୍ ଦେଇଥିବା ଡ୍ରାଇଭର୍ ପିନ୍ ଲେଖନ୍ତୁ"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            className="max-w-xs"
          />
          <Button onClick={() => setPinReady(true)} disabled={!pinInput.trim()}>
            ଯାଞ୍ଚ କରନ୍ତୁ
          </Button>
        </Card>
      )}

      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span className="flex items-center gap-2"><Navigation className="h-5 w-5 text-primary" /> ଲାଇଭ୍ GPS କଣ୍ଟ୍ରୋଲ୍</span>
            <Badge variant={isTracking ? "default" : "secondary"}>
              {isTracking ? "● GPS ଚାଲୁ ଅଛି" : "○ GPS ବନ୍ଦ ଅଛି"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3 text-center">
            <div className="rounded-xl border p-3"><span className="text-xs text-muted-foreground">ସ୍ପିଡ୍</span><p className="text-xl font-bold">{speed} km/h</p></div>
            <div className="rounded-xl border p-3"><span className="text-xs text-muted-foreground">ଆସାଇନ୍ ଛାତ୍ର</span><p className="text-xl font-bold">{assigned.length} ଜଣ</p></div>
            <div className="rounded-xl border p-3"><span className="text-xs text-muted-foreground">ଶେଷ ଅପଡେଟ୍</span><p className="text-base font-bold">{lastUpdated || "—"}</p></div>
          </div>
          <div className="flex flex-wrap gap-3">
            {!isTracking ? (
              <Button onClick={startGps} disabled={!pinReady} className="flex-1 gap-2 h-11">
                <Play className="h-4 w-4" /> GPS ଅନ୍ କରନ୍ତୁ
              </Button>
            ) : (
              <Button onClick={stopGps} variant="destructive" className="flex-1 gap-2 h-11">
                <Square className="h-4 w-4" /> GPS ବନ୍ଦ କରନ୍ତୁ
              </Button>
            )}
            {coords && (
              <Button variant="outline" onClick={() => window.open(`https://www.google.com/maps?q=${coords.lat},${coords.lng}`, "_blank")} className="gap-2 h-11">
                <MapPin className="h-4 w-4" /> ମ୍ୟାପ୍
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" /> ନିଜ ବସ୍‌ରେ ଛାତ୍ର ଯୋଡ଼ନ୍ତୁ ({driver.busNumber})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAssign} className="grid gap-3 sm:grid-cols-4">
            <select value={pickedStudent} onChange={(e) => setPickedStudent(e.target.value)} className="sm:col-span-2 h-10 rounded-md border bg-background px-3 text-sm" required>
              <option value="">— ଛାତ୍ର ବାଛନ୍ତୁ ({available.length} ଉପଲବ୍ଧ) —</option>
              {available.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.class_name}{s.roll_no ? ` · ରୋଲ୍ ${s.roll_no}` : ""})
                </option>
              ))}
            </select>
            <Input placeholder="ରହଣି ସ୍ଥାନ (Stop)" value={stopName} onChange={(e) => setStopName(e.target.value)} />
            <Button type="submit" disabled={busy || !pinReady} className="gap-2">
              <UserPlus className="h-4 w-4" /> ଯୋଡ଼ନ୍ତୁ
            </Button>
          </form>

          {assigned.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-2">ବର୍ତ୍ତମାନ କୌଣସି ଛାତ୍ର ଯୋଡ଼ାଯାଇ ନାହାନ୍ତି।</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {assigned.map((s) => (
                <div key={s.studentId} className="flex items-center justify-between rounded-lg border p-2.5">
                  <div>
                    <p className="text-sm font-bold">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.className} · ରହଣି: {s.stopName}</p>
                  </div>
                  <Button size="sm" variant="ghost" disabled={busy} className="text-destructive h-8 w-8 p-0" onClick={() => handleRemove(s.studentId)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
