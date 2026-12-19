import React from 'react';
import {
  Users,
  Video,
  PlayCircle,
  FileText,
  ClipboardCheck,
  Headphones,
  Layers,
  GraduationCap,
  Code,
  Clock,
  Briefcase,
  ShieldCheck,
  Sparkles,
  Award,
  BookOpen,
  Compass,
} from 'lucide-react';

const ICON_MAP = {
  Users,
  Video,
  PlayCircle,
  FileText,
  ClipboardCheck,
  Headphones,
  Layers,
  GraduationCap,
  Code,
  Clock,
  Briefcase,
  ShieldCheck,
  Sparkles,
  Award,
  BookOpen,
  Compass,
} as const;

export function HomepageIcon({
  name,
  className = 'w-5 h-5',
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name as keyof typeof ICON_MAP]) || Sparkles;
  return <Icon className={className} aria-hidden="true" />;
}
