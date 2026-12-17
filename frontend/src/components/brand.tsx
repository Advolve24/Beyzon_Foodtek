import Image from 'next/image';
export default function Brand() {
  return <span className="brand"><span className="brand-artwork">
    <Image unoptimized className="brand-logo-light" src="/brand/Beyzon-Logo-01.png" width={7500} height={7500} alt="Beyzon Foodtek Pvt. Ltd." />
    <Image unoptimized className="brand-logo-dark" src="/brand/Beyzon-Logo-white-02.png" width={6489} height={1323} alt="Beyzon Foodtek Pvt. Ltd." />
  </span></span>;
}
