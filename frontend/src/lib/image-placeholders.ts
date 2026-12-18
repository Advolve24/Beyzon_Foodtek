// Local images keep empty media slots useful without depending on a photo service.
export const imagePlaceholders = {
  projects: '/images/project-production-hd.jpg',
  services: '/images/project-processing-hd.jpg',
  'product-portfolio': '/images/project-processing-hd.jpg',
  blog: '/images/project-production-hd.jpg',
  'our-team': '/images/placeholders/person.svg',
  clientele: '/images/placeholders/company.svg',
} as const;

export function imagePlaceholder(section: string) {
  return imagePlaceholders[section as keyof typeof imagePlaceholders] || imagePlaceholders.services;
}
