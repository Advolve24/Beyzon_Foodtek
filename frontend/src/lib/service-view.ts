import sectionTypes from '../../../shared/service-sections.json';

export type ServiceItem = { title: string; description?: string; image?: string; bulletPoints?: string[]; icon?: string };
export type ServiceReference = { _id: string; serviceName?: string; name?: string; slug: string; thumbnailImage?: string; bannerImage?: string; description?: string; subtitle?: string };
export type ServiceSection = {
  id: string; type: keyof typeof sectionTypes; layout: string; visible?: boolean;
  heading?: string; description?: string; image?: string; backgroundImage?: string; buttonText?: string; scopeHeading?: string;
  items?: ServiceItem[]; categories?: ServiceItem[]; bulletPoints?: string[]; steps?: ServiceItem[];
  services?: ServiceReference[]; portfolios?: ServiceReference[];
};
export type Service = { _id: string; serviceName: string; slug: string; bannerHeading?: string; subtitle?: string; bannerImage?: string; introduction?: string; ctaButtonText?: string; sections?: ServiceSection[] };
export const hasText = (value: unknown) => typeof value === 'string' && Boolean(value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim());
export const validItems = (items: ServiceItem[] = []) => items.filter(item => hasText(item.title));
export const validBullets = (items: string[] = []) => items.filter(hasText);
export function visibleServiceSections(sections: ServiceSection[] = []) {
  return sections.filter(section => {
    if (section.visible === false || !sectionTypes[section.type]?.layouts.includes(section.layout)) return false;
    switch (section.type) {
      case 'serviceScope': return validItems(section.items).length > 0;
      case 'contentList': return validBullets(section.bulletPoints).length > 0;
      case 'categorisedContent': return validItems(section.categories).length > 0;
      case 'processJourney': return validItems(section.steps).length > 0;
      case 'supportingServices': return (section.services || []).some(item => item.slug && item.serviceName);
      case 'productPortfolio': return (section.portfolios || []).some(item => item.slug && item.name);
      case 'integratedApproach': return hasText(section.description);
      case 'bottomCTA': return hasText(section.heading) || hasText(section.description);
      default: return false;
    }
  });
}
