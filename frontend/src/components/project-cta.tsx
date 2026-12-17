import GlassButton from './glass-button';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';

export default function ProjectCTA({ detail = false }: { detail?: boolean }) {
  return <section className={`project-cta ${detail ? 'project-cta-detail' : ''}`}>
    <Image unoptimized src="/images/projects-plant.png" width={1600} height={600} alt="" />
    <div><h2 className="heading-cta">{detail ? 'Create your next manufacturing success.' : 'Bring your next project to life.'}</h2>
      <p className="project-cta-description">{detail ? <>Build on proven food manufacturing expertise<br className="project-desktop-break" /> to plan your next facility or process upgrade.</> : <>From initial planning to successful commissioning,<br className="project-desktop-break" /> let’s shape your next food processing project.</>}</p>
      <div className="project-cta-actions flex flex-wrap gap-6 max-[600px]:gap-[13px]">
        <GlassButton tone="light" href={detail ? '/services' : '/contact'} className="project-pill project-pill-filled">{detail ? 'Explore solutions' : 'Discuss your project'}{detail ? <ArrowRight size={21} /> : <ArrowRight size={21} />}</GlassButton>
        {!detail && <GlassButton tone="light" href="/services" className="project-pill">Explore services<ArrowRight size={21} /></GlassButton>}
      </div>
    </div>
  </section>;
}
