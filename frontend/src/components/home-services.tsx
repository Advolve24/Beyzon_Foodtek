import { publishedServices } from '@/lib/published-services';
import { serviceListingItems } from '@/lib/service-catalogue';
import HomeServicesSlider from './home-services-slider';

export default async function HomeServices() {
  const result = await publishedServices();
  const services = serviceListingItems(result.data);
  return <HomeServicesSlider key={services.map(service => service.slug).join(',')} services={services} />;
}
