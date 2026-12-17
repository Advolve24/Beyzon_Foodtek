export type JourneyMilestone = {
  id: string;
  year?: string;
  title: string;
  description: string[];
};

// Supplied About-page copy; kept separate from the presentation and animation.
export const aboutJourneyMilestones: JourneyMilestone[] = [
  {
    id: 'individual-consultancy',
    title: 'The Beginning – Individual Consultancy',
    description: [
      'Following his retirement from MTR, one of our directors embarked on an independent consultancy journey, sharing his extensive industry knowledge and experience with food manufacturing businesses.',
      'Around the same time, our other director opted for early retirement and began offering independent consultancy services, leveraging his professional expertise and industry experience.',
    ],
  },
  {
    id: 'shared-vision',
    title: 'A Shared Vision – Coming Together',
    description: [
      'Recognising their shared vision and complementary expertise, the two directors came together to establish a specialised consultancy focused on bringing knowledge, technology and practical solutions to the food manufacturing industry.',
    ],
  },
  {
    id: 'incorporation',
    year: '2021',
    title: '2021 – Beyzon Foodtek Incorporated',
    description: [
      'Beyzon Foodtek Private Limited was officially incorporated on 21 October 2021, marking the beginning of a collaborative journey focused on transforming food manufacturing through engineering, technology and operational excellence.',
    ],
  },
  {
    id: 'engineering-design',
    year: '2025',
    title: '2025 – Expansion into Engineering Design Services',
    description: [
      'Beyzon BuildX Solutions Private Limited was incorporated as a separate company to provide CSA (Civil, Structural and Architectural) and MEP (Mechanical, Electrical and Plumbing) engineering design services, expanding the broader business vision into specialised engineering solutions.',
    ],
  },
  {
    id: 'growth-and-expertise',
    year: '2021–2026',
    title: '2021–2026 – Five Years of Growth and Expertise',
    description: [
      'Over the years, Beyzon Foodtek has expanded its consulting capabilities across greenfield and brownfield projects, process engineering, automation, operational excellence, food safety and cost optimisation.',
      'Today, Beyzon Foodtek brings together a team of 9 professionals with over 128.5 years of combined professional experience, continuing its commitment to helping food manufacturers build efficient, sustainable and future-ready operations.',
    ],
  },
];

export const aboutJourneyTagline = 'Beyzon Foodtek – Transform Operations. Add Value to Business. Make It Future Ready.';
