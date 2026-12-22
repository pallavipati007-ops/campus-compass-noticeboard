import { useState, useEffect } from "react";
import { Bus, MapPin, Navigation, Compass, Clock, Phone, User, Search, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { SchoolDriver } from "../admin/DriverManager";

interface BusRouteState {
  driverName: string;
  driverPhone: string;
  busNumber: string;
  isActive: boolean;
  latitude: number | null;
  longitude: number | null;
  speed: number | null;
  lastUpdated: string | null;
}

const DEFAULT_DRIVERS: SchoolDriver[] = [
  { id: "drv-1", name: "ମନୋଜ କୁମାର ବେହେରା", phone: "9437000001", busNumber: "OD-22-B-1234 (ବସ୍ ୧)", route: "ଶଙ୍ଖୁଳା - ଭଦ୍ରକ ଟାଉନ୍", pin: "2026" },
  { id: "drv-2", name: "ରବୀନ୍ଦ୍ର ନାଥ ରାଉତ", phone: "9437000002", busNumber: "OD-22-A-5678 (ବସ୍ ୨)", route: "ଧିଆଭୁଇଁପୁର - ରାନ୍ଦିଆ", pin: "2026" },
];

export function SchoolBusTracker() {
  const [drivers, setDrivers] = useState<SchoolDriver[]>(() => {
    try {
      const saved = localStorage.getItem("ssvm_school_drivers");
      return saved ? JSON.parse(saved) : DEFAULT_DRIVERS;
    } catch {
      return DEFAULT_DRIVERS;
    }
  });

  const [selectedBus, setSelectedBus] = useState<string>(drivers[0]?.busNumber || "OD-22-B-1234 (ବସ୍ ୧)");
  const [busState, setBusState] = useState<BusRouteState | null>(null);

  // ସ୍କୁଲ୍ ଚଳାଚଳ ସମୟ ଯାଞ୍ଚ (ସକାଳ ୭:୦୦ - ୯:୩୦ ଓ ଅପରାହ୍ନ ୩:୩୦ - ୫:୩୦)
  const isSchoolHours = () => {
    const now = new Date();
    const min = now.getHours() * 60 + now.getMinutes();
    return (min >= 420 && min <= 570) || (min >= 930 && min <= 1050);
  };

  const inTransitTime = isSchoolHours();

  useEffect(() => {
    const fetchState = () => {
      const activeBus = selectedBus || "OD-22-B-1234 (ବସ୍ ୧)";
      const key = `ssvm_bus_live_${activeBus.replace(/\s+/g, "_")}`;
      try {
        const specific = localStorage.getItem(key);
        const general = localStorage.getItem("ssvm_bus_live_state");
        const raw = specific || general;

        if (raw) {
          setBusState(JSON.parse(raw));
        } else {
          const matched = drivers.find((d) => d.busNumber.toLowerCase().includes(activeBus.toLowerCase()));
          setBusState({
            driverName: matched?.name || "ମନୋଜ କୁମାର ବେହେରା",
            driverPhone: matched?.phone || "9437000001",
            busNumber: activeBus,
            isActive: false,
            latitude: null,
            longitude: null,
            speed: null,
            lastUpdated: null,
          });
        }
      } catch {}
    };

    fetchState();
    const interval = setInterval(fetchState, 4000);
    return () => clearInterval(interval);
  }, [selectedBus, drivers]);

  const openInGoogleMaps = () => {
    if (busState?.latitude && busState?.longitude) {
      window.open(`https://www.google.com/maps?q=${busState.latitude},${busState.longitude}`, "_blank");
    } else {
      toast.error("ବର୍ତ୍ତମାନ କୌଣସି ଲାଇଭ୍ ଲୋକେସନ୍ ଉପଲବ୍ଧ ନାହିଁ।");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-2 border-primary/20 shadow-md">
        <CardHeader className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-500 p-2.5 text-white shadow-md">
                <Bus className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">ସ୍କୁଲ୍ ବସ୍ ଲାଇଭ୍ GPS ଟ୍ରାକିଂ</CardTitle>
                <p className="text-sm text-muted-foreground">ନିଜ ଗାଡ଼ି ନମ୍ବର ବାଛି ରିଅଲ୍-ଟାଇମ୍ ଅବସ୍ଥିତି ଦେଖନ୍ତୁ</p>
              </div>
            </div>
            <Badge variant={busState?.isActive ? "default" : "secondary"} className={busState?.isActive ? "bg-green-600 text-white animate-pulse" : ""}>
              {busState?.isActive ? "● ଗାଡ଼ି ରାସ୍ତାରେ ଅଛି (Live)" : "○ ଗାଡ଼ି ବନ୍ଦ ଅଛି"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {/* ସମସ୍ତ ସ୍କୁଲ୍ ବସ୍ ବଟନ୍ */}
          <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
            <label className="text-xs font-bold flex items-center gap-1.5">
              <Search className="h-4 w-4 text-primary" /> ଆପଣଙ୍କ ସ୍କୁଲ୍ ବସ୍ ବାଛନ୍ତୁ:
            </label>
            <div className="flex flex-wrap gap-2">
              {drivers.map((d) => (
                <Button
                  key={d.id}
                  size="sm"
                  variant={selectedBus === d.busNumber ? "default" : "outline"}
                  onClick={() => setSelectedBus(d.busNumber)}
                  className="font-bold text-xs"
                >
                  <Bus className="h-3.5 w-3.5 mr-1" /> {d.busNumber}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-semibold text-muted-foreground">ଚାଳକଙ୍କ ନାମ</p>
              <div className="mt-1 flex items-center gap-2 font-bold">
                <User className="h-4 w-4 text-primary" />
                <span>{busState?.driverName || "—"}</span>
              </div>
            </div>
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-semibold text-muted-foreground">ଫୋନ୍ ନମ୍ବର</p>
              <div className="mt-1 flex items-center gap-2 font-bold">
                <Phone className="h-4 w-4 text-emerald-600" />
                <a href={`tel:${busState?.driverPhone}`} className="text-emerald-600 hover:underline">
                  {busState?.driverPhone || "—"}
                </a>
              </div>
            </div>
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-semibold text-muted-foreground">ଗାଡ଼ି ନମ୍ବର</p>
              <div className="mt-1 flex items-center gap-2 font-bold">
                <Bus className="h-4 w-4 text-primary" />
                <span>{busState?.busNumber || selectedBus}</span>
              </div>
            </div>
          </div>

          {/* ଲାଇଭ୍ ମ୍ୟାପ୍ / ଅବସ୍ଥିତି ବକ୍ସ */}
          <div className="rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 p-6 text-center">
            {busState?.isActive && busState?.latitude && busState?.longitude ? (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-1.5 text-sm font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">
                  <Compass className="h-4 w-4 animate-spin text-green-600" />
                  <span>ଲାଇଭ୍ ସ୍ପିଡ୍: {busState.speed ?? 0} km/h · ଶେଷ ଅପଡେଟ୍: {busState.lastUpdated}</span>
                </div>
                <div>
                  <Button onClick={openInGoogleMaps} className="bg-green-600 hover:bg-green-700 text-white gap-2 font-bold shadow-lg h-11">
                    <Navigation className="h-4 w-4" /> ଗୁଗୁଲ୍ ମ୍ୟାପ୍‌ରେ ଲାଇଭ୍ ଦେଖନ୍ତୁ (Google Maps)
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 py-4">
                <Clock className="mx-auto h-10 w-10 text-muted-foreground/60" />
                <p className="font-semibold text-muted-foreground">
                  {inTransitTime
                    ? "ଗାଡ଼ି ବର୍ତ୍ତମାନ ରାସ୍ତାରେ ନାହିଁ କିମ୍ବା ଚାଳକ GPS ଅନ୍ କରିନାହାନ୍ତି।"
                    : "ସ୍କୁଲ୍ ସମୟ ବାହାରେ GPS ବନ୍ଦ ରହିଥାଏ। (ସ୍କୁଲ୍ ସମୟ: ସକାଳ ୭:୦୦ - ୯:୩୦ ଓ ଅପରାହ୍ନ ୩:୩୦ - ୫:୩୦)"}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
