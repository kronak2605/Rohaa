export const DEMO_MESSAGE =
  "We need a website for Saffron Hearth Bistro. I'll send the food photos. Let customers order online. No online payments for now. We need it ASAP. We need a website with three pages. Include Home, Menu, About and Contact.";

export const DEMO_REPLY =
  'Combine About and Contact. Staff should approve orders. Launch date: 20 August 2027.';

export const SEED_ANALYSES = [
  {
    id: 'analysis-1',
    title: 'Saffron Hearth Bistro — Website Redesign',
    client: { name: 'Meera Kulkarni', phone: '', email: '' },
    updatedAt: '30 Dec 2026',
    entries: [
      {
        id: 'e-1',
        role: 'client',
        timestamp: '30 Dec 2026, 09:40 AM',
        text: DEMO_MESSAGE,
      },
    ],
    requirements: [
      { id: 'r1', title: 'Client photos', status: 'Confirmed', quote: "I'll send the photos.", checked: true },
      { id: 'r2', title: 'Online ordering', status: 'Confirmed', quote: 'Let customers order online.', checked: true },
      { id: 'r3', title: 'Online payments', status: 'Excluded', quote: 'No online payments for now.', checked: false },
      { id: 'r4', title: 'Launch deadline', status: 'Unclear', quote: 'We need it ASAP', checked: false },
      { id: 'r5', title: 'Order confirmation', status: 'Missing decision', quote: '', checked: false },
    ],
    gap: {
      quote: 'Let customers order online.',
      optionA: {
        label: 'Staff Approval',
        steps: [
          'Customer submits an order',
          'Restaurant staff receive the order',
          'Staff review and approve it',
          'Customer receives confirmation',
        ],
      },
      optionB: {
        label: 'Automatic Confirmation',
        steps: [
          'Customer submits an order',
          'Website automatically accepts the order',
          'Customer receives instant confirmation',
        ],
      },
      question:
        'Which order confirmation process do you prefer: staff approval or automatic confirmation?',
    },
    contradiction: {
      a: 'We need a website with three pages.',
      b: 'Include Home, Menu, About and Contact.',
      summary: '"Three pages" conflicts with four named sections.',
      question:
        'Should two sections share one page, or should the website contain four pages?',
    },
    unresolved: 'What should customers see after placing an order?',
  },
];

export function verifyStatus(req, sourceText) {
  if (req.status !== 'Confirmed') return req.status;
  const quote = (req.quote || '').trim();
  if (!quote) return 'Missing decision';
  if (sourceText && !sourceText.toLowerCase().includes(quote.toLowerCase())) {
    return 'Missing decision';
  }
  return 'Confirmed';
}
export function findEvidenceSource(entries, quote) {
  const list = Array.isArray(entries) ? entries : [];
  const target = (quote || '').trim().toLowerCase();
  if (!target) return null;
  const idx = list.findIndex((entry) => (entry.text || '').toLowerCase().includes(target));
  if (idx === -1) return null;
  return { index: idx + 1, total: list.length, entry: list[idx] };
}
