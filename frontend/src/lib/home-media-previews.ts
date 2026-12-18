// Presentation-only previews: never saved as published projects or categories.
export const portfolioPreviews = [
  { id: 'preview-processing', title: 'Food processing', image: '/images/project-processing-hd.jpg', href: '/product-portfolio' },
  { id: 'preview-production', title: 'Production lines', image: '/images/project-production-hd.jpg', href: '/product-portfolio' },
  { id: 'preview-equipment', title: 'Processing equipment', image: '/images/projects-plant.png', href: '/product-portfolio' },
];

export const projectPreviews = [
  { id: 'preview-production', title: 'Food manufacturing.', description: 'Preview imagery of food processing facilities and production lines.', image: '/images/project-production-hd.jpg', href: '/projects' },
  { id: 'preview-processing', title: 'Processing facilities.', description: 'Preview imagery of modern food processing operations.', image: '/images/project-processing-hd.jpg', href: '/projects' },
  { id: 'preview-equipment', title: 'Plant engineering.', description: 'Preview imagery of food manufacturing equipment.', image: '/images/projects-plant.png', href: '/projects' },
];

export function mediaWithPreviews<T>(published: T[], previews: T[], error?: string): T[] {
  return !error && published.length ? published : previews;
}
