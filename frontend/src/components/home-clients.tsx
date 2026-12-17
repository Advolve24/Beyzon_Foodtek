import { asset } from '@/lib/content';
import { homepageClients } from '@/lib/home-clients';
import { defaultClientLogos } from '@/lib/home-client-logos';
import ClientLogoMarquee from './client-logo-marquee';

export default async function HomeClients() {
  const result = await homepageClients();
  const clients = result.data.filter(client => typeof client.clientLogo === 'string' && client.clientLogo.trim()).map(client => ({
    id: String(client._id), name: String(client.clientName), logo: asset(client.clientLogo),
  }));
  // Use the supplied logos until published Clientele entries are available.
  return <ClientLogoMarquee clients={clients.length ? clients : defaultClientLogos} />;
}
