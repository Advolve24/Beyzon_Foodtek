import Image from 'next/image';
export function Brand({ large = false }: { large?: boolean }) {
  return <span className={large ? "brand brand-large" : "brand"}><Image unoptimized width={2172} height={724} src="/brand/Beyzon_logo.png" alt="Beyzon Foodtek Pvt. Ltd." priority={large} /></span>;
}
