import { useState, useEffect, useCallback } from "react";
import { Bus, Navigation, Compass, Clock, Phone, User, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  listBusConfig,
  DEFAULT_BUS_SCHEDULE,
  type BusLiveState,
  type BusSchedule,
} from "@/lib/driver-sync.functions";

interface PublicDriver {
  id: string;
  name: string;
  phone: string;
  busNumber: string;
  route: string;
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map((n) => Number(n) || 0);
  return (h ?? 0) * 60 + (m ?? 0);
}

function isSchoolHours(s: BusSchedule) {
  const now = new Date();
  const min = now.getHours() * 60 + now.getMinutes();
  return (
    (min >= toMinutes(s.morningStart) && min <= toMinutes(s.morningEnd)) ||
    (min >= toMinutes(s.afternoonStart) && min <= toMinutes(s.afternoonEnd))
  );
}

export function SchoolBusTracker() {
  const [drivers, setDrivers] = useState<PublicDriver[]>([]);
  const [schedule, setSchedule] = useState<BusSchedule>(DEFAULT_BUS_SCHEDULE);
  const [liveByDriver, setLiveByDriver] = useState<Record<string, BusLiveState>>({});
  const [selectedId, setSelectedId] = useState("");
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await listBusConfig();
      setDrivers(res.drivers);
      setSchedule(res.schedule);
      setLiveByDriver(res.liveByDriver);
      setSelectedId((prev) => prev || res.drivers[0]?.id || "");
    } catch {
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  const activeDriver = drivers.find((d) => d.id === selectedId) ?? drivers[0] ?? null;
  const live = activeDriver ? liveByDriver[activeDriver.id] : undefined;
  const inTransitTime = isSchoolHours(schedule);

  const openInGoogleMaps = () => {
    if (live?.latitude && live?.longitude) {
      window.open(`https://www.google.com/maps?q=${live.latitude},${live.longitude}`, "_blank");
    } else {
      toast.error("ବର୍ତ୍ତମାନ କୌଣସି ଲାଇଭ୍ ଲୋକେସନ୍ ଉପଲବ୍ଧ ନାହିଁ।");
    }
  };

  if (loaded && drivers.length === 0) {
    return (
      <Card className="p-8 text-center">
        <Bus className="mx-auto h-10 w-10 text-muted-foreground/60" />
        <p className="mt-3 font-semibold text-muted-foreground">
          ବର୍ତ୍ତମାନ କୌଣସି ସ୍କୁଲ୍ ବସ୍ / ଡ୍ରାଇଭର୍ ଆସାଇନ୍ ହୋଇନାହାନ୍ତି।
        </p>
      </Card>
    );
  }

  return (
    <Card className="border-2 border-primary/20 shadow-md">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary p-2.5 text-primary-foreground shadow">
              <Bus className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">ସ୍କୁଲ୍ ବସ୍ ଲାଇଭ୍ GPS ଟ୍ରାକିଂ</CardTitle>
              <p className="text-sm text-muted-foreground">ନିଜ ଗାଡ଼ି ବାଛି ରିଅଲ୍-ଟାଇମ୍ ଅବସ୍ଥିତି ଦେଖନ୍ତୁ</p>
            </div>
          </div>
          <Badge variant={live?.isActive ? "default" : "secondary"}>
            {live?.isActive ? "● ଗାଡ଼ି ରାସ୍ତାରେ ଅଛି" : "○ ଗାଡ଼ି ବନ୍ଦ ଅଛି"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="rounded-xl border p-4 space-y-3">
          <label className="text-xs font-bold flex items-center gap-1.5">
            <Search className="h-4 w-4 text-primary" /> ଆପଣଙ୍କ ସ୍କୁଲ୍ ବସ୍ ବାଛନ୍ତୁ:
          </label>
          <div className="flex flex-wrap gap-2">
            {drivers.map((d) => (
              <Button
                key={d.id}
                size="sm"
                variant={activeDriver?.id === d.id ? "default" : "outline"}
                onClick={() => setSelectedId(d.id)}
                className="font-bold text-xs"
              >
                <Bus className="h-3.5 w-3.5 mr-1" /> {d.busNumber}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border p-4">
            <p className="text-xs font-semibold text-muted-foreground">ଚାଳକଙ୍କ ନାମ</p>
            <div className="mt-1 flex items-center gap-2 font-bold"><User className="h-4 w-4 text-primary" />{activeDriver?.name || "—"}</div>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-xs font-semibold text-muted-foreground">ଫୋନ୍ ନମ୍ବର</p>
            <div className="mt-1 flex items-center gap-2 font-bold">
              <Phone className="h-4 w-4 text-primary" />
              {activeDriver?.phone ? <a href={`tel:${activeDriver.phone}`} className="hover:underline">{activeDriver.phone}</a> : "—"}
            </div>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-xs font-semibold text-muted-foreground">ଗାଡ଼ି ନମ୍ବର</p>
            <div className="mt-1 flex items-center gap-2 font-bold"><Bus className="h-4 w-4 text-primary" />{activeDriver?.busNumber || "—"}</div>
          </div>
        </div>

        <div className="rounded-2xl border-2 border-dashed border-primary/30 p-6 text-center">
          {live?.isActive && live.latitude && live.longitude ? (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-muted px-4 py-1.5 text-sm font-semibold">
                <Compass className="h-4 w-4 animate-spin text-primary" />
                <span>ଲାଇଭ୍ ସ୍ପିଡ୍: {live.speed ?? 0} km/h · ଶେଷ ଅପଡେଟ୍: {live.lastUpdated}</span>
              </div>
              <div>
                <Button onClick={openInGoogleMaps} className="gap-2 font-bold h-11">
                  <Navigation className="h-4 w-4" /> Google Maps ରେ ଲାଇଭ୍ ଦେଖନ୍ତୁ
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2 py-3">
              <Clock className="mx-auto h-9 w-9 text-muted-foreground/60" />
              <p className="font-semibold text-muted-foreground text-sm">
                {inTransitTime
                  ? "ଗାଡ଼ି ବର୍ତ୍ତମାନ ରାସ୍ତାରେ ନାହିଁ କିମ୍ବା ଚାଳକ GPS ଅନ୍ କରିନାହାନ୍ତି।"
                  : `ସ୍କୁଲ୍ ସମୟ ବାହାରେ GPS ବନ୍ଦ ରହିଥାଏ (${schedule.morningStart}–${schedule.morningEnd} ଓ ${schedule.afternoonStart}–${schedule.afternoonEnd})।`}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
