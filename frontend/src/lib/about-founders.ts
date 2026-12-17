import type { Content } from './content';

const suppliedFounders: Content[] = [
  {
    _id: 'umakant-gupte',
    fullName: 'Umakant Gupte',
    designation: 'Founder & Director',
    memberType: 'founding_member',
    profileImage: '/images/founders/umakant-gupte.webp',
    biography: '<p>Science Graduate with Post graduation in Management. He has 40 years of experience in Food Industry and since Jan 2016 is engaged in consultancy services to Various FMCG Food companies covering areas like Operations Excellence, Change Management, Brown &amp; Green Field Projects, Mechanization, Digitalization &amp; HSE management.</p><p><strong>Past Experience</strong></p><ul><li>MTR Foods Pvt. Ltd. (100% owned company of ORKLA Norway) : Vice President Manufacturing, Tech. (QA+R&amp;D) &amp; Projects</li><li>Rasoi Magic Foods India Pvt. Ltd.: CEO</li><li>Darsh Industries Ltd. Tanzania: Business Head</li></ul>',
  },
  {
    _id: 'digambar-kanwate',
    fullName: 'Digambar Kanwate',
    designation: 'Founder & Director',
    memberType: 'founding_member',
    profileImage: '/images/founders/digambar-kanwate.webp',
    biography: '<p>Food Technologist with Post graduation in Production Management. He has 30+ years of experience in Food Industry. Since Jan 2016 he is engaged in consultancy services to Various FMCG Food companies covering areas like Brown &amp; Green Field Projects, Technology Improvement, Process line Mechanization &amp; Food Safety.</p><p><strong>Past Experience</strong></p><ul><li>Nilon’s Enterprises Pvt. Ltd. : VP Technical &amp; Projects</li><li>Desai Brothers Ltd. (Mother’s Recipe): AGM Works</li><li>Chordia Foods Ltd. (PRAVIN Pickles): Works Head</li></ul>',
  },
];

/** Keep the requested order, while allowing published matching team records to supply updates. */
export function aboutFounders(members: Content[]): Content[] {
  const normalizeName = (name: unknown) => String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
  return suppliedFounders.map(supplied => {
    const published = members.find(member => normalizeName(member.fullName) === normalizeName(supplied.fullName));
    if (!published) return supplied;
    return {
      ...supplied,
      ...published,
      fullName: supplied.fullName,
      designation: published.designation || supplied.designation,
      profileImage: published.profileImage || supplied.profileImage,
      biography: published.biography || supplied.biography,
    };
  });
}
