import React from 'react';
import {
  Utensils,
  Bus,
  BookOpen,
  PenTool,
  ShoppingBag,
  Film,
  Wifi,
  Home,
  HeartPulse,
  Sparkles,
  Plane,
  Repeat,
  Package,
  Coffee,
  Laptop,
  Music,
  Dumbbell,
  Wallet,
} from 'lucide-react';
import { CategoryIconKey } from '../../types/finance';

const ICON_MAP: Record<CategoryIconKey, React.ComponentType<{ className?: string }>> = {
  Utensils,
  Bus,
  BookOpen,
  PenTool,
  ShoppingBag,
  Film,
  Wifi,
  Home,
  HeartPulse,
  Sparkles,
  Plane,
  Repeat,
  Package,
  Coffee,
  Laptop,
  Music,
  Dumbbell,
  Wallet,
};

export const AVAILABLE_CATEGORY_ICONS: CategoryIconKey[] = Object.keys(ICON_MAP) as CategoryIconKey[];

interface CategoryIconProps {
  icon: CategoryIconKey;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ icon, className = 'w-4 h-4' }) => {
  const Comp = ICON_MAP[icon] || Package;
  return <Comp className={className} />;
};
