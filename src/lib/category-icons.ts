import type { ComponentType } from "react";
import {
  Cable,
  Cog,
  Cpu,
  Factory,
  Gauge,
  Monitor,
  Radio,
  Sparkles,
  ToggleRight,
  Wrench,
  Zap,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  "microcontrollers-sbcs": Cpu,
  "power-batteries": Zap,
  "connectors-cables": Cable,
  "sensors-modules": Gauge,
  "motors-robotics": Cog,
  "components-audio-leds": Sparkles,
  "relays-switching": ToggleRight,
  "wireless-iot-rfid": Radio,
  "tools-workshop": Wrench,
  "displays-indicators": Monitor,
  "industrial-plc": Factory,
  "electronics-accessories": Cpu,
};

export function getCategoryIcon(
  slug: string
): ComponentType<{ className?: string }> {
  return CATEGORY_ICONS[slug] ?? Cpu;
}
