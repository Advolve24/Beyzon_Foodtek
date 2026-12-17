import ScrollReveal from '@/components/scroll-reveal';

export default function NotFound() {
  return <main data-scroll-reveal className="flex min-h-screen items-center justify-center px-6">
    <ScrollReveal />
    <h1 className="heading-page mr-5 border-r border-current/30 pr-[23px]">404</h1>
    <h2 className="heading-section">This page could not be found.</h2>
  </main>;
}

