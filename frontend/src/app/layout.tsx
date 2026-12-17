import type { Metadata } from "next";
import { Roboto, Montserrat } from "next/font/google";
import "./globals.css";
import "./theme.css";
import "./surfaces.css";
import "./typography.css";
import "./spacing.css";

const roboto = Roboto({
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
  variable: "--font-roboto",
});
const montserrat = Montserrat({
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  title: "Beyzon Foodtek | Food Processing Solutions",
  description: "Explore Beyzon Foodtek services, projects and food processing expertise.",
  icons: { icon: { url: '/brand/favicon.svg', type: 'image/svg+xml' }, shortcut: '/brand/favicon.svg', apple: '/brand/apple-touch-icon.png' },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${roboto.variable} ${montserrat.variable} h-full antialiased`}
    >
      <head><script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('beyzon-theme')==='dark'?'dark':'light'}catch{document.documentElement.dataset.theme='light'}" }} /></head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
