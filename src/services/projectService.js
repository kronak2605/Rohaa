const PROJECTS_KEY = 'rohaa-projects-v1';

export const SAMPLE_REQUEST = {
  title: 'Saffron Hearth Bistro — Website Redesign',
  requestText:
    "We need a simple website for Saffron Hearth Bistro. I'll send the food photos this week. Let customers order online, though no online payments for now. We need it ASAP. Keep it to three pages: Home, Menu, About and Contact.",
  client: {
    name: 'Meera Kulkarni',
    phone: '',
    email: '',
  },
};

export function loadProjects() {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjects(list) {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(list));
  return list;
}

export function createProjectRecord({ title, requestText, client = {} }) {
  const now = new Date().toISOString();
  return {
    id: 'proj-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    title: title.trim(),
    requestText: requestText,
    client: {
      name: (client.name || '').trim(),
      phone: (client.phone || '').trim(),
      email: (client.email || '').trim(),
    },
    status: 'Active',
    analysisState: 'Analysing',
    analysisError: '',
    createdAt: now,
    updatedAt: now,
    analysis: null,
    clarifications: [],
  };
}
