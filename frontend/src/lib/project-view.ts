import type { Content } from './content';

export const projectNavigation = [
  { href: '/about', label: 'About' },
  { href: '/services', label: 'Expertise' },
  { href: '/product-portfolio', label: 'Industries' },
  { href: '/projects', label: 'Projects' },
  { href: '/blog', label: 'Insights' },
  { href: '/career', label: 'Careers' },
  { href: '/contact', label: 'Contact' },
];

export function projectCategories(project: Content): Content[] {
  const rows = project.categoryDetails || project.productCategories;
  return Array.isArray(rows) ? rows.filter((row): row is Content => typeof row === 'object' && row !== null) : [];
}

export function projectCategoryTitle(project: Content) {
  return String(project.productCategoryTitle || projectCategories(project).map(category => category.name || category.categoryName).filter(Boolean).join(' · ') || 'Food processing');
}

export function projectProducts(project: Content): { name: string; image: string }[] {
  const directory = projectCategories(project).flatMap(category => (category.products || []) as Content[]);
  return ((project.productsHandled || []) as (string | Content)[]).map(item => {
    const name = typeof item === 'string' ? item : String(item.productName || item.name || '');
    const match = directory.find(product => String(product.name || '').trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase());
    const uploadedImage = typeof item === 'string' ? '' : item.image || item.productImage;
    return { name, image: String(uploadedImage || match?.image || '') };
  }).filter(item => item.name);
}
