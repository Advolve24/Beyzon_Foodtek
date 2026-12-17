'use client';
import GlassButton from './glass-button';

import { useState } from 'react';
import { Plus, Minus, ArrowRight } from 'lucide-react';

const questions = [
  { question: 'How can Beyzon Foodtek help our business?', answer: 'We help food manufacturers connect business objectives with practical engineering and operational solutions, from plant planning and process design to project execution and manufacturing improvement.' },
  { question: 'Do you work with new and existing facilities?', answer: 'Yes. Our approach covers new facility development as well as improvements to existing plants, including layout optimisation, capacity enhancement, equipment integration and plant modernisation.' },
  { question: 'When should we involve your team?', answer: 'You can start at the concept stage, while planning an expansion, or when addressing a specific manufacturing challenge. We begin by understanding your objectives and assessing the current situation.' },
  { question: 'Can you support implementation and commissioning?', answer: 'Our approach includes support for project execution, equipment integration and commissioning. The scope of that support is defined around your project requirements and agreed responsibilities.' },
  { question: 'How do you approach performance improvement?', answer: 'We assess processes, infrastructure and capacity to identify practical opportunities. The focus is on productivity, efficiency, product quality and improvements that support long-term manufacturing performance.' },
  { question: 'How do we get started?', answer: 'Contact our team with an overview of your products, facility, objectives and the challenges you want to address. An initial discussion helps establish the priorities and the next steps.' },
];

export default function HomeFAQ() {
  const [open, setOpen] = useState<Array<number | null>>([0, 3]);
  return <section className="home-end-section home-end-faq" aria-labelledby="home-faq-title">
    <div className="home-end-faq-heading">
      <p className="home-end-eyebrow">FAQ<span aria-hidden="true" /></p>
      <h2 id="home-faq-title" className="home-end-title">Clear answers.<br />Confident decisions.</h2>
      <p className="home-end-intro">A little clarity before we get started. Have something else in mind?</p>
    </div>
    <div className="home-end-faq-list">
      {[0, 1].map(column => <div className="home-end-faq-column" key={column}>
        {questions.slice(column * 3, column * 3 + 3).map((item, row) => {
          const index = column * 3 + row;
          const expanded = open[column] === index;
          const Icon = expanded ? Minus : Plus;
          return <article className="home-end-faq-item" data-open={expanded} key={item.question}>
            <h3><button type="button" aria-expanded={expanded} aria-controls={`home-faq-answer-${index}`} id={`home-faq-question-${index}`} onClick={() => setOpen(value => value.map((selected, slot) => slot === column ? selected === index ? null : index : selected))}><span>{item.question}</span><span className="home-end-faq-toggle"><Icon size={17} aria-hidden="true" /></span></button></h3>
            <div className="home-end-faq-answer" id={`home-faq-answer-${index}`} role="region" aria-labelledby={`home-faq-question-${index}`} aria-hidden={!expanded} inert={!expanded}><div><p>{item.answer}</p></div></div>
          </article>;
        })}
      </div>)}
    </div>
    <GlassButton className="home-end-text-link home-end-faq-contact" href="/contact">Talk to our team<ArrowRight size={19} aria-hidden="true" /></GlassButton>
  </section>;
}
