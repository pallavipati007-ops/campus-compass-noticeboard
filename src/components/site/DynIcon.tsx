import {
  Award,
  BookOpen,
  Building2,
  GraduationCap,
  Heart,
  Monitor,
  Music,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Users,
  Flower2,
  Bus,
  Medal,
  Lightbulb,
  type LucideIcon,
} from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  users: Users,
  "graduation-cap": GraduationCap,
  "book-open": BookOpen,
  trophy: Trophy,
  star: Star,
  sparkles: Sparkles,
  monitor: Monitor,
  award: Award,
  heart: Heart,
  music: Music,
  sun: Sun,
  building: Building2,
  flower: Flower2,
  bus: Bus,
  medal: Medal,
  idea: Lightbulb,
};
export const ICON_NAMES = Object.keys(ICONS);

export function DynIcon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? Star;
  return <I className={className} />;
}
