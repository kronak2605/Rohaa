const suggestions = {
  'Frontend developer': ['React', 'JavaScript', 'TypeScript', 'HTML', 'CSS', 'Tailwind CSS', 'Next.js', 'Vue', 'Angular', 'Accessibility'],
  'Backend developer': ['Node.js', 'Python', 'Express', 'PostgreSQL', 'REST APIs', 'Docker', 'Redis', 'MongoDB', 'Django', 'Java'],
  'Full-stack developer': ['React', 'Node.js', 'TypeScript', 'Next.js', 'PostgreSQL', 'Express', 'JavaScript', 'MongoDB', 'Docker', 'Git'],
  'UI/UX designer': ['Figma', 'Wireframing', 'Prototyping', 'User research', 'Design systems', 'Usability testing', 'Illustrator', 'Accessibility'],
  'Software developer': ['Python', 'Java', 'C++', 'C#', 'Git', 'SQL', 'Testing', 'Go', 'Rust', 'System design'],
  Freelancer: ['WordPress', 'Webflow', 'Shopify', 'Figma', 'SEO', 'Client communication', 'Framer', 'Copywriting'],
  'Project manager': ['Agile', 'Scrum', 'Jira', 'Planning', 'Risk management', 'Notion', 'Budgeting', 'Stakeholder management'],
  Other: ['Communication', 'Research', 'Documentation', 'Analytics', 'Excel', 'Notion', 'Automation'],
};

export const roles = Object.keys(suggestions);
const general = ['React', 'JavaScript', 'Node.js', 'Python', 'C++', 'Figma', 'WordPress'];
const labels = new Map(Object.values(suggestions).flat().map(skill => [skill.toLowerCase(), skill]));

export function mergeSkills(selected, input) {
  const unique = new Map(selected.map(skill => [skill.toLowerCase(), skill]));
  for (const entry of input.split(',')) {
    const skill = entry.trim().replace(/\s+/g, ' ');
    const key = skill.toLowerCase();
    if (skill && !unique.has(key)) unique.set(key, labels.get(key) || skill);
  }
  return [...unique.values()];
}

export function suggestedSkills(role, selected) {
  const match = roles.find(label => label.toLowerCase() === role.trim().toLowerCase());
  const taken = new Set(selected.map(skill => skill.toLowerCase()));
  return (suggestions[match] || general).filter(skill => !taken.has(skill.toLowerCase())).slice(0, 6);
}
