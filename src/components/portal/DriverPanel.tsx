import { useState, useEffect } from "react";
import { Bus, MapPin, Navigation, Compass, Clock, Phone, User, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { SchoolDriver } from "../admin/DriverManager";
import { SchoolBusTracker as StaffBusTracker } from "@/components/portal/SchoolBusTracker";

export type DriverInfo = {
  name: string;
  phone: string;
  gmail: string;
  busNumber: string;
  role: "driver";
  locked: true;
};

export function DriverPanel({ driver, onLogout }: { driver: DriverInfo; onLogout: () => void }) {
  return (
    <div className="space-y-6">
      <Card className="border-amber-500/30">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2"><Bus className="h-5 w-5 text-amber-600" /> Driver workspace</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">{driver.name} · {driver.busNumber}</p>
          </div>
          <Button type="button" variant="outline" onClick={onLogout}>Sign out</Button>
        </CardHeader>
      </Card>
      <StaffBusTracker isStaff />
    </div>
  );
}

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

export function SchoolBusTracker() {
  const [drivers, setDrivers] = useState<SchoolDriver[]>([]);
  const [selectedBus, setSelectedBus] = useState<string>("");
  const [searchGadi, setSearchGadi] = useState<string>("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ssvm_school_drivers");
      if (saved) {
        const list: SchoolDriver[] = JSON.parse(saved);
        setDrivers(list);
        if (list.length > 0 && list[0]) {
          setSelectedBus(list[0].busNumber);
        }
      }
    } catch {}
  }, []);

  const [busState, setBusState] = useState<BusRouteState | null>(null);

  useEffect(() => {
    const fetchState = () => {
      const activeBus = selectedBus || searchGadi || "OD-22-B-1234 (ବସ୍ ୧)";
      const key = `ssvm_bus_live_${activeBus.replace(/\s+/g, "_")}`;
      try {
        const data = localStorage.getItem(key) || localStorage.getItem("ssvm_bus_live_state");
        if (data) {
          setBusState(JSON.parse(data));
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
  }, [selectedBus, searchGadi, drivers]);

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
                <p className="text-sm text-muted-foreground">ଆପଣଙ୍କ ଗାଡ଼ି ନମ୍ବର ମାରି ଲାଇଭ୍ ଅବସ୍ଥିତି ଦେଖନ୍ତୁ</p>
              </div>
            </div>
            <Badge variant={busState?.isActive ? "default" : "secondary"} className={busState?.isActive ? "bg-green-600 text-white animate-pulse" : ""}>
              {busState?.isActive ? "● ଗାଡ଼ି ରାସ୍ତାରେ ଅଛି (Live)" : "○ ବର୍ତ୍ତମାନ ଗାଡ଼ି ବନ୍ଦ ଅଛି"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {/* ଗାଡ଼ି ନମ୍ବର ବାଛିବା / ଲେଖିବା */}
          <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
            <label className="text-xs font-bold flex items-center gap-1.5">
              <Search className="h-4 w-4 text-primary" /> ନିଜ ସ୍କୁଲ୍ ଗାଡ଼ି ନମ୍ବର ବାଛନ୍ତୁ କିମ୍ବା ଲେଖନ୍ତୁ:
            </label>
            <div className="flex flex-wrap gap-2">
              {drivers.map((d) => (
                <Button
                  key={d.id}
                  size="sm"
                  variant={selectedBus === d.busNumber ? "default" : "outline"}
                  onClick={() => {
                    setSelectedBus(d.busNumber);
                    setSearchGadi(d.busNumber);
                  }}
                  className="font-bold text-xs"
                >
                  <Bus className="h-3.5 w-3.5 mr-1" /> {d.busNumber}
                </Button>
              ))}
            </div>
            <Input
              placeholder="କିମ୍ବା ଅନ୍ୟ ଗାଡ଼ି ନଂ ଲେଖନ୍ତୁ (ଯଥା: OD-22-B-1234)..."
              value={searchGadi}
              onChange={(e) => {
                setSearchGadi(e.target.value);
                setSelectedBus("");
              }}
              className="max-w-md bg-background"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-semibold text-muted-foreground">ଡ୍ରାଇଭର୍ ନାମ</p>
              <div className="mt-1 flex items-center gap-2 font-bold">
                <User className="h-4 w-4 text-primary" />
                <span>{busState?.driverName || "—"}</span>
              </div>
            </div>
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-semibold text-muted-foreground">ଡ୍ରାଇଭର୍ ଫୋନ୍ ନମ୍ବର</p>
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
                <span>{busState?.busNumber || "—"}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 p-6 text-center">
            {busState?.isActive && busState?.latitude && busState?.longitude ? (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-1.5 text-sm font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">
                  <Compass className="h-4 w-4 animate-spin text-green-600" />
                  <span>ଲାଇଭ୍ ସ୍ପିଡ୍: {busState.speed ?? 0} km/h · ଶେଷ ଅପଡେଟ୍: {busState.lastUpdated}</span>
                </div>
                <Button onClick={openInGoogleMaps} className="bg-green-600 hover:bg-green-700 text-white gap-2 font-bold shadow-lg">
                  <Navigation className="h-4 w-4" /> ଗୁଗୁଲ୍ ମ୍ୟାପ୍‌ରେ ଲାଇଭ୍ ଦେଖନ୍ତୁ (Google Maps)
                </Button>
              </div>
            ) : (
              <div className="space-y-2 py-4">
                <Clock className="mx-auto h-10 w-10 text-muted-foreground/60" />
                <p className="font-semibold text-muted-foreground">
                  ଗାଡ଼ି ବର୍ତ୍ତମାନ ରାସ୍ତାରେ ନାହିଁ କିମ୍ବା ଡ୍ରାଇଭର୍ GPS ଅନ୍ କରିନାହାନ୍ତି। (ସ୍କୁଲ୍ ସମୟ: ସକାଳ ୭:୦୦ - ୯:୩୦ ଓ ଅପରାହ୍ନ ୩:୩୦ - ୫:୩୦)
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

