import { homeServiceItems } from './home-service-items';
import { asset, type Content } from './content';

export type ServiceListingItem = { title: string; slug: string; image: string; position: string; category: string; summary: string; focus: string[] };
const descriptions = [
  { category: 'Planning & Design', summary: 'Food processing facilities planned around your products, people and production flow.', focus: ['Facility layout and production flow', 'Space, capacity and expansion planning', 'Coordination of processing and support areas'] },
  { category: 'Engineering & Technology', summary: 'Practical process solutions that connect product requirements with reliable plant performance.', focus: ['Process flow and equipment integration', 'Capacity and operating requirements', 'Process efficiency and improvement'] },
  { category: 'Projects & Operations', summary: 'Coordinated planning and execution to move your manufacturing project from concept to commissioning.', focus: ['Project scope and implementation planning', 'Coordination of suppliers and installation', 'Commissioning and operational readiness'] },
  { category: 'Projects & Operations', summary: 'Identify everyday improvements in productivity, efficiency and manufacturing performance.', focus: ['Manufacturing performance assessment', 'Loss reduction and workflow improvement', 'Practical improvement plans for operations'] },
  { category: 'Projects & Operations', summary: 'Upgrade existing facilities to support changing products, greater capacity and better ways of working.', focus: ['Existing plant and equipment assessment', 'Upgrade and expansion planning', 'Integration with ongoing operations'] },
  { category: 'Planning & Design', summary: 'Evaluate the technical and operational considerations behind your next manufacturing investment.', focus: ['Product and capacity requirements', 'Technical options and resource needs', 'Project feasibility and implementation considerations'] },
  { category: 'Product & Quality', summary: 'Connect product ideas with practical processing methods and manufacturing requirements.', focus: ['Product and process requirements', 'Processing options and production trials', 'Scale-up and manufacturing considerations'] },
  { category: 'Product & Quality', summary: 'Build food safety and quality considerations into your processes, facilities and daily operations.', focus: ['Hygienic design and process review', 'Quality requirements and control points', 'Operational food safety practices'] },
  { category: 'Engineering & Technology', summary: 'Select equipment that fits your products, capacity targets and process requirements.', focus: ['Equipment specifications and suitability', 'Supplier and technology evaluation', 'Integration, operation and maintenance needs'] },
  { category: 'Engineering & Technology', summary: 'Explore automation and control solutions that support consistent, efficient production.', focus: ['Automation opportunities and requirements', 'Process controls and system integration', 'Production monitoring and operating consistency'] },
  { category: 'Engineering & Technology', summary: 'Plan essential plant utilities and identify opportunities to use energy and resources more effectively.', focus: ['Utility loads and infrastructure requirements', 'Energy use and resource efficiency', 'Integration of utilities with processing systems'] },
  { category: 'Projects & Operations', summary: 'Improve material movement, storage and coordination across your manufacturing supply chain.', focus: ['Material and finished goods movement', 'Storage and warehouse workflows', 'Coordination of production and logistics'] },
  { category: 'Product & Quality', summary: 'Help your people understand equipment, processes and practical manufacturing improvement.', focus: ['Training needs and technical knowledge', 'Process and equipment understanding', 'Operational practices and improvement skills'] },
];
const slugOf = (name: string) => name.toLowerCase().replaceAll('&', 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const plainText = (value: unknown) => String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export const serviceCatalogue: ServiceListingItem[] = homeServiceItems.map((service, index) => ({ ...service, slug: slugOf(service.title), ...descriptions[index] }));

export function serviceListingItems(published: Content[]): ServiceListingItem[] {
  const records = published.filter(record => record.slug && record.serviceName && (!record.status || record.status === 'Published'));
  if (!records.length) return serviceCatalogue;
  return records.map(record => {
    const reference = serviceCatalogue.find(service => service.slug === record.slug || service.slug === slugOf(String(record.serviceName)));
    const image = record.thumbnailImage || record.bannerImage;
    return { title: String(record.serviceName), slug: String(record.slug), category: reference?.category || 'Specialist Services', image: image ? asset(image) : reference?.image || '/images/project-processing-hd.jpg', position: image ? 'center' : reference?.position || 'center', summary: plainText(record.subtitle || record.introduction || record.metaDescription), focus: [] };
  });
}

export const catalogueService = (slug: string) => serviceCatalogue.find(service => service.slug === slug);
