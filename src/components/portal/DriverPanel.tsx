import { useState, useEffect } from "react";
import { Bus, MapPin, Navigation, Compass, Clock, Phone, User, Search, Lock, Play, Square, UserPlus, Trash2, Bell } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";

export type DriverInfo = {
  name: string;
  phone: string;
  gmail: string;
  busNumber: string;
  role: "driver";
  locked: true;
};

interface AssignedStudent {
  id: string;
  name: string;
  className: string;
  stopName?: string;
}

export function DriverPanel({ driver }: { driver: DriverInfo; onLogout?: () => void }) {
  const busKey = `ssvm_bus_live_${driver.busNumber.replace(/\s+/g, "_")}`;
  const studentKey = `ssvm_bus_students_${driver.busNumber.replace(/\s+/g, "_")}`;

  const [isTracking, setIsTracking] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [speed, setSpeed] = useState<number>(0);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // ଛାତ୍ର ଆସାଇନ୍ ଷ୍ଟେଟ୍
  const [assignedStudents, setAssignedStudents] = useState<AssignedStudent[]>(() => {
    try {
      const saved = localStorage.getItem(studentKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [searchName, setSearchName] = useState("");
  const [selectedClass, setSelectedClass] = useState<string>(SCHOOL_CLASSES[0] || "ପ୍ରଥମ");
  const [stopName, setStopName] = useState("");

  // ଆଡମିନ୍ ରିସେଟ୍ କଲେ ସ୍ୱତଃ ରିଫ୍ରେସ୍
  useEffect(() => {
    const checkAdminReset = () => {
      if (localStorage.getItem("ssvm_driver_locked") !== "true") {
        toast.info("ଆଡମିନ୍ ଦ୍ୱାରା ଡିଭାଇସ୍ ଲକ୍ ରିସେଟ୍ ହୋଇଛି।");
        window.location.reload();
      }
    };
    const interval = setInterval(checkAdminReset, 5000);
    return () => clearInterval(interval);
  }, []);

  const startGps = () => {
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

        const liveData = {
          driverName: driver.name,
          driverPhone: driver.phone,
          busNumber: driver.busNumber,
          isActive: true,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          speed: curSpeed,
          lastUpdated: curTime,
        };
        try {
          localStorage.setItem(busKey, JSON.stringify(liveData));
          localStorage.setItem("ssvm_bus_live_state", JSON.stringify(liveData));
        } catch {}
      },
      (err) => toast.error(`GPS ତ୍ରୁଟି: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    setWatchId(id);
    setIsTracking(true);
    toast.success("ଲାଇଭ୍ GPS ଚାଲୁ ହେଲା! ଛାତ୍ରମାନେ ଏବେ ଟ୍ରାକ୍ କରିପାରିବେ।");
  };

  const stopGps = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
    setIsTracking(false);
    const stoppedData = {
      driverName: driver.name,
      driverPhone: driver.phone,
      busNumber: driver.busNumber,
      isActive: false,
      lastUpdated: new Date().toLocaleTimeString("or-IN", { hour: "2-digit", minute: "2-digit" }),
    };
    try {
      localStorage.setItem(busKey, JSON.stringify(stoppedData));
      localStorage.setItem("ssvm_bus_live_state", JSON.stringify(stoppedData));
    } catch {}
    toast.info("GPS ଟ୍ରାକିଂ ବନ୍ଦ କରାଗଲା।");
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchName.trim()) {
      toast.error("ଛାତ୍ରଙ୍କ ନାମ ଲେଖନ୍ତୁ।");
      return;
    }
    const newStudent: AssignedStudent = {
      id: "stu-" + Date.now(),
      name: searchName.trim(),
      className: selectedClass,
      stopName: stopName.trim() || "ସ୍କୁଲ୍ ମୁଖ୍ୟ ଫାଟକ",
    };
    const updated = [...assignedStudents, newStudent];
    setAssignedStudents(updated);
    try {
      localStorage.setItem(studentKey, JSON.stringify(updated));
    } catch {}
    setSearchName("");
    setStopName("");
    toast.success(`${newStudent.name} ଗାଡ଼ିରେ ଯୋଡ଼ାଗଲେ!`);
  };

  const handleRemoveStudent = (id: string) => {
    const updated = assignedStudents.filter((s) => s.id !== id);
    setAssignedStudents(updated);
    try {
      localStorage.setItem(studentKey, JSON.stringify(updated));
    } catch {}
    toast.info("ଛାତ୍ରଙ୍କୁ ବସ୍ ତାଲିକାରୁ ବାଦ୍ ଦିଆଗଲା।");
  };

  return (
    <div className="space-y-6">
      {/* ହେଡର୍ କାର୍ଡ - ଲଗ୍‌ଆଉଟ୍ ବ୍ଲକ୍ ଏବଂ ଡିଭାଇସ୍ ଲକ୍ */}
      <Card className="border-2 border-amber-500/40 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10 shadow-sm">
        <CardHeader className="flex flex-wrap items-center justify-between gap-4 pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500 p-2.5 text-white shadow">
              <Bus className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                ଚାଳକ କାର୍ଯ୍ୟକ୍ଷେତ୍ର (Driver Workspace)
              </CardTitle>
              <p className="text-sm font-semibold text-muted-foreground mt-0.5">
                {driver.name} · 📞 {driver.phone} · <span className="text-amber-800 font-bold">{driver.busNumber}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-amber-100 dark:bg-amber-950/60 px-3.5 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 border border-amber-300">
            <Lock className="h-3.5 w-3.5 text-amber-700" />
            <span>ଡିଭାଇସ୍ ସୁରକ୍ଷିତ ଲକ୍ (କେବଳ ଆଡମିନ୍ ରିସେଟ୍)</span>
          </div>
        </CardHeader>
      </Card>

      {/* GPS କଣ୍ଟ୍ରୋଲ୍ ସେକ୍ସନ୍ */}
      <Card className="border shadow-md">
        <CardHeader className="bg-muted/30 pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span className="flex items-center gap-2"><Navigation className="h-5 w-5 text-primary" /> ଲାଇଭ୍ GPS ଟ୍ରାକିଂ କଣ୍ଟ୍ରୋଲ୍</span>
            <Badge variant={isTracking ? "default" : "secondary"} className={isTracking ? "bg-green-600 text-white animate-pulse" : ""}>
              {isTracking ? "● GPS ଚାଲୁ ଅଛି (Live)" : "○ GPS ବନ୍ଦ ଅଛି"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border bg-muted/20 p-3 text-center">
              <span className="text-xs text-muted-foreground">ବର୍ତ୍ତମାନର ସ୍ପିଡ୍</span>
              <p className="text-xl font-black text-primary">{speed} km/h</p>
            </div>
            <div className="rounded-xl border bg-muted/20 p-3 text-center">
              <span className="text-xs text-muted-foreground">ଆସାଇନ୍ ଛାତ୍ର ସଂଖ୍ୟା</span>
              <p className="text-xl font-black text-emerald-600">{assignedStudents.length} ଜଣ</p>
            </div>
            <div className="rounded-xl border bg-muted/20 p-3 text-center">
              <span className="text-xs text-muted-foreground">ଶେଷ ଅପଡେଟ୍</span>
              <p className="text-base font-bold text-muted-foreground">{lastUpdated || "—"}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {!isTracking ? (
              <Button onClick={startGps} className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold gap-2 h-12 shadow">
                <Play className="h-5 w-5" /> ଗାଡ଼ି GPS ଅନ୍ କରନ୍ତୁ (Start GPS)
              </Button>
            ) : (
              <Button onClick={stopGps} variant="destructive" className="flex-1 font-bold gap-2 h-12 shadow">
                <Square className="h-5 w-5" /> GPS ବନ୍ଦ କରନ୍ତୁ (Stop GPS)
              </Button>
            )}
            {coords && (
              <Button
                variant="outline"
                onClick={() => window.open(`https://www.google.com/maps?q=${coords.lat},${coords.lng}`, "_blank")}
                className="gap-2 h-12"
              >
                <MapPin className="h-4 w-4 text-emerald-600" /> ମ୍ୟାପ୍‌ରେ ଦେଖନ୍ତୁ
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ଛାତ୍ର ଯୋଡ଼ିବା ଓ ତାଲିକା ସେକ୍ସନ୍ */}
      <Card className="border shadow-md">
        <CardHeader className="bg-muted/30 pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-amber-600" /> ନିଜ ବସ୍‌ରେ ଛାତ୍ର ଯୋଡ଼ନ୍ତୁ ({driver.busNumber})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <form onSubmit={handleAddStudent} className="grid gap-3 sm:grid-cols-4">
            <Input
              placeholder="ଛାତ୍ରଙ୍କ ନାମ ଲେଖନ୍ତୁ..."
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              className="sm:col-span-2"
              required
            />
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm font-semibold"
            >
              {SCHOOL_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <Input
              placeholder="ରହଣି ସ୍ଥାନ (Stop Name)..."
              value={stopName}
              onChange={(e) => setStopName(e.target.value)}
            />
            <Button type="submit" className="sm:col-span-4 bg-amber-600 hover:bg-amber-700 text-white font-bold gap-2">
              <UserPlus className="h-4 w-4" /> ବସ୍ ତାଲିକାରେ ଯୋଡ଼ନ୍ତୁ
            </Button>
          </form>

          <div className="space-y-2 mt-4">
            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
              ଏହି ଗାଡ଼ିର ଆସାଇନ୍ ଛାତ୍ରଛାତ୍ରୀ ({assignedStudents.length}):
            </h4>
            {assignedStudents.length === 0 ? (
              <p className="text-sm text-muted-foreground italic py-2 text-center">ବର୍ତ୍ତମାନ କୌଣସି ଛାତ୍ର ଯୋଡ଼ାଯାଇ ନାହାନ୍ତି।</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {assignedStudents.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border bg-muted/20 p-2.5">
                    <div>
                      <p className="text-sm font-bold">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.className} · ରହଣି: {s.stopName}</p>
                    </div>
                    <Button size="sm" variant="ghost" className="text-destructive h-8 w-8 p-0" onClick={() => handleRemoveStudent(s.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
