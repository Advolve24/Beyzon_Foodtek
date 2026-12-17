import { Check, Factory, Layers, Lightbulb, Package, Search, Settings, Truck, Wrench } from 'lucide-react';
const icons = { Check, Factory, Layers, Lightbulb, Package, Search, Settings, Truck, Wrench };
export default function ContentIcon({ name }: { name: unknown }) { const Icon = icons[String(name) as keyof typeof icons] || Check; return <Icon size={26} strokeWidth={1.5} aria-hidden />; }
