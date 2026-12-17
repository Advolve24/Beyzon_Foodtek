import type { Metadata } from "next";
import Notifications from '@/components/notifications';
import "@fontsource-variable/montserrat";
import "./globals.css";
import "./login.css";
import "./sidebar.css";
import "./editor.css";
import "./theme.css";
export const metadata: Metadata = { title: "Beyzon Foodtek | Admin Portal", description: "Manage Beyzon Foodtek enquiries, projects, services, careers, and articles.", robots: { index: false, follow: false }, icons: { icon: { url: '/brand/favicon.svg', type: 'image/svg+xml' }, shortcut: '/brand/favicon.svg', apple: '/brand/apple-touch-icon.png' } };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('beyzon-admin-theme')==='light'?'light':'dark'}catch{}" }} /></head><body>{children}<Notifications /></body></html>; }
