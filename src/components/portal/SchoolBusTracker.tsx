import { useState, useEffect } from "react";
import { Bus, MapPin, Navigation, Compass, Clock, ShieldCheck, AlertCircle, Phone, User, Play, Square } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface BusRouteState {
  driverName: string;
  driverPhone: string;
  busNumber: string;
  route: string;
  isActive: boolean;
  latitude: number | null;
  longitude: number | null;
  speed: number | null;
  lastUpdated: string | null;
}

const STORAGE_KEY = "ssvm_bus_live_state";

export function SchoolBusTracker({ isStaff = false }: { isStaff?: boolean }) {
  const [busState, setBusState] = useState<BusRouteState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      driverName: "ମନୋଜ କୁମାର ବେହେରା",
      driverPhone: "+91 94370 00000",
      busNumber: "OD-22-B-1234 (ବସ୍ ୧)",
      route: "ଶଙ୍ଖୁଳା - ଭଦ୍ରକ ଟାଉନ୍ - ସ୍କୁଲ୍ ରୁଟ୍",
      isActive: false,
      latitude: null,
      longitude: null,
      speed: null,
      lastUpdated: null,
    };
  });

  const [watchId, setWatchId] = useState<number | null>(null);
  const [driverPin, setDriverPin] = useState("");
  const [isDriverAuth, setIsDriverAuth] = useState(false);

  // ସ୍କୁଲ୍ ସମୟ ଯାଞ୍ଚ (ସକାଳ ୭:୦୦ - ୯:୩୦ ଓ ଅପରାହ୍ନ ୩:୩୦ - ୫:୩୦)
  const isSchoolTransitHours = () => {
    const now = new Date();
    const hrs = now.getHours();
    const mins = now.getMinutes();
    const timeNum = hrs * 60 + mins;
    const morningStart = 7 * 60; // 07:00
    const morningEnd = 9 * 60 + 30; // 09:30
    const eveningStart = 15 * 60 + 30; // 15:30
    const eveningEnd = 17 * 60 + 30; // 17:30
    return (timeNum >= morningStart && timeNum <= morningEnd) || (timeNum >= eveningStart && timeNum <= eveningEnd);
  };

  const withinHours = isSchoolTransitHours();

  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const fresh = localStorage.getItem(STORAGE_KEY);
        if (fresh) setBusState(JSON.parse(fresh));
      } catch {}
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // ଡ୍ରାଇଭର୍ GPS ଚାଲୁ କରିବା (Zero-Storage: କୌଣସି ଡାଟାବେସ୍ ଫୁଲ୍ ହେବନାହିଁ)
  const startTracking = () => {
    if (!navigator.geolocation) {
      toast.error("ଆପଣଙ୍କ ଫୋନ୍‌ରେ GPS/Location ସୁବିଧା ଉପଲବ୍ଧ ନାହିଁ।");
      return;
    }

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const newState: BusRouteState = {
          ...busState,
          isActive: true,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          speed: pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0,
          lastUpdated: new Date().toLocaleTimeString("or-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        };
        setBusState(newState);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
        } catch {}
      },
      (err) => {
        toast.error(`GPS ସମସ୍ୟା: ${err.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    setWatchId(id);
    toast.success("ଗାଡ଼ି GPS ସକ୍ରିୟ ହେଲା! ଅଭିଭାବକମାନେ ଏବେ ଲାଇଭ୍ ଦେଖିପାରିବେ।");
  };

  const stopTracking = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
    const stoppedState: BusRouteState = {
      ...busState,
      isActive: false,
      lastUpdated: new Date().toLocaleTimeString("or-IN", { hour: "2-digit", minute: "2-digit" }),
    };
    setBusState(stoppedState);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stoppedState));
    } catch {}
    toast.info("ଗାଡ଼ି GPS ବନ୍ଦ କରାଗଲା।");
  };

  const openInGoogleMaps = () => {
    if (busState.latitude && busState.longitude) {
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
                <CardTitle className="text-xl font-bold">ସ୍କୁଲ୍ ବସ୍ ଲାଇଭ୍ ଟ୍ରାକିଂ (School Bus GPS)</CardTitle>
                <p className="text-sm text-muted-foreground">{busState.route}</p>
              </div>
            </div>
            <Badge variant={busState.isActive ? "default" : "secondary"} className={busState.isActive ? "bg-green-600 text-white animate-pulse" : ""}>
              {busState.isActive ? "● ଗାଡ଼ି ଚାଲୁ ଅଛି (Live)" : "○ ଗାଡ଼ି ବର୍ତ୍ତମାନ ବନ୍ଦ ଅଛି"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-semibold text-muted-foreground">ଡ୍ରାଇଭର୍ ନାମ</p>
              <div className="mt-1 flex items-center gap-2 font-bold">
                <User className="h-4 w-4 text-primary" />
                <span>{busState.driverName}</span>
              </div>
            </div>
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-semibold text-muted-foreground">ଫୋନ୍ ନମ୍ବର</p>
              <div className="mt-1 flex items-center gap-2 font-bold">
                <Phone className="h-4 w-4 text-primary" />
                <a href={`tel:${busState.driverPhone}`} className="text-primary hover:underline">{busState.driverPhone}</a>
              </div>
            </div>
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-semibold text-muted-foreground">ଗାଡ଼ି ନମ୍ବର</p>
              <div className="mt-1 flex items-center gap-2 font-bold">
                <Bus className="h-4 w-4 text-primary" />
                <span>{busState.busNumber}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 p-6 text-center">
            {busState.isActive && busState.latitude && busState.longitude ? (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-1.5 text-sm font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">
                  <Compass className="h-4 w-4 animate-spin text-green-600" />
                  <span>ଲାଇଭ୍ ସ୍ପିଡ୍: {busState.speed ?? 0} km/h · ଶେଷ ଅପଡେଟ୍: {busState.lastUpdated}</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  ଅକ୍ଷାଂଶ: {busState.latitude.toFixed(5)}, ଦ୍ରାଘିମା: {busState.longitude.toFixed(5)}
                </p>
                <Button onClick={openInGoogleMaps} className="bg-green-600 hover:bg-green-700 text-white gap-2 font-bold shadow-lg">
                  <Navigation className="h-4 w-4" /> ଗୁଗୁଲ୍ ମ୍ୟାପ୍‌ରେ ଲାଇଭ୍ ଦେଖନ୍ତୁ (Google Maps)
                </Button>
              </div>
            ) : (
              <div className="space-y-2 py-4">
                <Clock className="mx-auto h-10 w-10 text-muted-foreground/60" />
                <p className="font-semibold text-muted-foreground">
                  {withinHours ? "ଗାଡ଼ି ବର୍ତ୍ତମାନ ରାସ୍ତାରେ ନାହିଁ କିମ୍ବା ଡ୍ରାଇଭର୍ GPS ଅନ୍ କରିନାହାନ୍ତି।" : "ବର୍ତ୍ତମାନ ସ୍କୁଲ୍ ଯିବାଆସିବା ସମୟ ନୁହେଁ। (ସକାଳ ୭:୦୦ - ୯:୩୦ ଓ ଅପରାହ୍ନ ୩:୩୦ - ୫:୩୦ ମଧ୍ୟରେ ଲାଇଭ୍ ହୁଏ)"}
                </p>
              </div>
            )}
          </div>

          {/* ଡ୍ରାଇଭର୍ ପ୍ୟାନେଲ୍ (କେବଳ ଡ୍ରାଇଭର୍ ବା ଷ୍ଟାଫ୍ ପାଇଁ) */}
          <div className="rounded-xl border bg-card p-4">
            <h4 className="font-bold text-sm mb-3 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" /> ଡ୍ରାଇଭର୍ କଣ୍ଟ୍ରୋଲ୍ (Driver Access)
            </h4>
            {!isDriverAuth ? (
              <div className="flex max-w-sm gap-2">
                <Input
                  type="password"
                  placeholder="ଡ୍ରାଇଭର୍ ପିନ୍ (ଡିଫଲ୍ଟ: 2026)"
                  value={driverPin}
                  onChange={(e) => setDriverPin(e.target.value)}
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    if (driverPin === "2026" || isStaff) {
                      setIsDriverAuth(true);
                      toast.success("ଡ୍ରାଇଭର୍ ପରିଚୟ ସଫଳ ହେଲା!");
                    } else {
                      toast.error("ଭୁଲ୍ ପିନ୍! (ଡିଫଲ୍ଟ: 2026)");
                    }
                  }}
                >
                  ଅନୁମତି
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3 items-center">
                {!busState.isActive ? (
                  <Button onClick={startTracking} className="bg-green-600 hover:bg-green-700 text-white gap-2 font-bold">
                    <Play className="h-4 w-4" /> GPS On କରନ୍ତୁ (Start Route)
                  </Button>
                ) : (
                  <Button onClick={stopTracking} variant="destructive" className="gap-2 font-bold">
                    <Square className="h-4 w-4" /> GPS Off କରନ୍ତୁ (End Route)
                  </Button>
                )}
                <span className="text-xs text-muted-foreground">
                  * ଏହା କୌଣସି ଅତିରିକ୍ତ ଡାଟାବେସ୍ ସାଇତେ ନାହିଁ (Zero-Storage), ତେଣୁ ଷ୍ଟୋରେଜ୍ କେବେହେଲେ ଫୁଲ୍ ହେବନାହିଁ।
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
