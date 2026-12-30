const PROJECTS_KEY = 'rohaa-projects-v1';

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
