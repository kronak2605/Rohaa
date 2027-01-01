import AnalysisProgress from './components/AnalysisProgress';
import BriefStory from './components/BriefStory';
import './workspace.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import RohaaLogo from './components/RohaaLogo';
import ThemeToggle from './components/ThemeToggle';
import DetailsEditor from './components/DetailsEditor';
import { animatePress } from './briefTickDelay';
import AuthPage from './components/AuthPage';
import NewProjectModal from './components/NewProjectModal';
import ProjectAnalysisPage from './components/ProjectAnalysisPage';
import {
  clearSession,
  persistWorkspace,
  getSavedSession,
  saveSessionProfile,
} from './services/authService';
import {
  createProjectRecord,
  loadProjects,
  restoreProjects,
  saveProjects,
} from './services/projectService';
import {
  analyzeRequestText,
} from './services/analysisService';

function getGreeting(session) {
  if (!session || session.isGuest) return 'Welcome to your workspace';
  const hour = new Date().getHours();
  const first = (session.fullName || session.username || '').split(/\s+/)[0];
  if (hour < 12) return 'Good morning, ' + first;
  if (hour < 17) return 'Good afternoon, ' + first;
  return 'Good evening, ' + first;
}

function getInitials(session) {
  const label = session?.fullName || session?.username || 'G';
  return label
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatDateLabel(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('rohaa-theme') || 'light'
  );
  const [account, setAccount] = useState(undefined);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('rohaa-theme', theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    getSavedSession().catch(() => null).then(saved => {
      if (active) setAccount(saved);
    });
    return () => { active = false; };
  }, []);

  if (account === undefined) return <div role="status" className="p-6">Opening Rohaa…</div>;
  if (!account) {
    return <AuthPage theme={theme}
      onToggleTheme={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
      onAuthenticated={setAccount} />;
  }
  return <Workspace key={account.user.id} account={account} theme={theme} setTheme={setTheme}
    onSignOut={() => setAccount(null)} />;
}

function Workspace({ account, theme, setTheme, onSignOut }) {
  const [session, setSession] = useState(account.user);
  const [projects, setProjects] = useState(() => session.isGuest
    ? loadProjects() : restoreProjects(account.projects));
  const revision = useRef(account.revision);
  const lastProjects = useRef(projects);
  const writes = useRef(Promise.resolve());
  const [saveError, setSaveError] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('oldest');
  const [showAllSkills, setShowAllSkills] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editProjectId, setEditProjectId] = useState(null);
  const editingProject = projects.find(p => p.id === editProjectId);
  const launching = useRef(false);
  const [modalOpen, setModalOpen] = useState(false);
  const listRef = useRef(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleteTitle, setDeleteTitle] = useState('');
  const deleteProject = projects.find(p => p.id === confirmDeleteId);
  const [highlightId, setHighlightId] = useState(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const saveWorkspace = useCallback((items) => {
    const write = writes.current.catch(() => {}).then(async () => {
      if (session.isGuest) {
        saveProjects(items);
      } else {
        const saved = await persistWorkspace(session.id, items, revision.current);
        revision.current = saved.revision;
      }
    });
    writes.current = write;
    write.then(() => setSaveError(''), error => setSaveError(error.message || 'Could not save projects.'));
  }, [session.id, session.isGuest]);

  useEffect(() => {
    if (lastProjects.current === projects) return;
    lastProjects.current = projects;
    saveWorkspace(projects);
  }, [projects, saveWorkspace]);

  async function signOut() {
    try {
      // Server logout must remain available after a rejected save.
      await writes.current.catch(() => {});
      await clearSession(session);
      onSignOut();
    } catch (error) {
      showToast(error.message || 'Sign out failed. Please retry.');
    }
  }

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setProfileOpen(false);

        setEditProfileOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function showToast(msg) {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3400);
  }
  function updateProject(id, patch) {
    setProjects((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, ...patch, updatedAt: new Date().toISOString() }
          : item
      )
    );
  }

  const pending = useRef(new Set());

  async function runAnalysis(project) {
    if (pending.current.has(project.id)) return;
    pending.current.add(project.id);
    updateProject(project.id, { analysisState: 'Analysing', analysisStartedAt: Date.now(), analysisError: '' });
    try {
      const result = await analyzeRequestText(
        project.requestText, (project.clarifications || []).map(entry => entry.text), project.analysis, project.analysedReplies
      );
      updateProject(project.id, {
        analysis: result,
        analysedReplies: project.clarifications?.length || 0,
        analysisState: 'Ready',
        analysisError: '',
      });
      showToast(project.analysis ? 'Brief updated' : 'Your project brief is ready');
    } catch (err) {
      showToast(err.status === 429 ? err.message : 'Analysis paused. Open the project to retry.');
      updateProject(project.id, {
        analysisState: 'Failed',
        analysisError: err.message || 'Backend analysis service unavailable.',
      });
    } finally {
      pending.current.delete(project.id);
    }
  }

  async function handleCreateProject({ title, requestText, client }) {
    const record = createProjectRecord({ title, requestText, client });
    setProjects((prev) => [...prev, record]);
    setFilter('All');
    setSearch('');
    setSortBy('oldest');
    setModalOpen(false);
    setHighlightId(record.id);
    window.setTimeout(() => setHighlightId(id => id === record.id ? null : id), 2200);
    showToast('Project created · Analysing your request…');
    runAnalysis(record);
    return true;
  }

  function handleClarification(projectId, answerText) {
    const target = projects.find(p => p.id === projectId);
    if (!target || pending.current.has(projectId) || !answerText.trim()) return false;
    const clarifications = [
      ...(target.clarifications || []),
      { text: answerText, at: new Date().toISOString() },
    ];
    updateProject(projectId, { clarifications });
    runAnalysis({ ...target, clarifications });
    return true;
  }

  const activeCount = projects.filter((p) => p.status === 'Active').length;
  const closedCount = projects.filter((p) => p.status === 'Closed').length;

  useEffect(() => {
    const list = listRef.current;
    if (list && highlightId) {
      list.scrollTo({ top: list.scrollHeight, behavior: 'instant' });
      list.querySelector('[data-new=true]')?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightId]);

  const visibleProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = projects.filter((p) => {
      if (filter !== 'All' && p.status !== filter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.client?.name || '').toLowerCase().includes(q)
      );
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'alpha') return a.title.localeCompare(b.title);
      if (sortBy === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [projects, filter, search, sortBy]);

  const cardStyle = {
    backgroundColor: 'var(--surface)',
    borderColor: 'var(--border)',
    color: 'var(--ink)',
  };

  const inputStyle = {
    backgroundColor: 'var(--bg)',
    borderColor: 'var(--border)',
    color: 'var(--ink)',
  };

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const skills = session.skills || [];
  const shownSkills = showAllSkills ? skills : skills.slice(0, 4);
  const extraSkills = Math.max(0, skills.length - 4);
  return (
    <div
      id="rohaa-top"
      className="min-h-screen"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
    >
      <header
        className="auth-nav stitched z-30"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="workspace-nav">
          <button type="button" onClick={() => setSelectedProjectId(null)}>
            <RohaaLogo size={36} />
          </button>

          <div className="nav-tools">
            <nav className="glass-nav" aria-label="Main navigation">
              <button type="button" aria-label="Workspace" title="Workspace"
                onClick={() => {
                  setSelectedProjectId(null);
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="18" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>
                <span>Workspace</span>
              </button>

              <button type="button" title="About Rohaa" aria-label="About Rohaa"
                onClick={() => {
                  setSelectedProjectId(null);
                  window.requestAnimationFrame(() => document.getElementById('rohaa-about')?.scrollIntoView({ behavior: 'auto' }));
                }}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/></svg>
                <span>About</span>
              </button>
              <div className="glass-theme">
                <ThemeToggle
                  theme={theme}
                  onToggle={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                />
              </div>
            </nav>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                data-feedback="" aria-expanded={profileOpen} aria-label="Account menu"
                className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border text-xs font-bold"
                style={{
                  backgroundColor: 'var(--surface-2)',
                  borderColor: 'var(--border)',
                  color: 'var(--accent)',
                }}
              >
                {session.avatarUrl ? (
                  <img
                    src={session.avatarUrl}
                    alt={session.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(session)
                )}
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 z-40 mt-2 w-56 rounded-2xl border p-2 shadow-lg"
                  style={cardStyle}
                >
                  <div
                    className="border-b px-3 py-2 text-xs"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <p className="font-semibold">{session.fullName}</p>
                    <p style={{ color: 'var(--muted)' }}>@{session.username}</p>
                    {session.role && (
                      <p style={{ color: 'var(--muted)' }}>{session.role}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setEditProfileOpen(true);
                    }}
                    className="mt-1 w-full rounded-xl px-3 py-2 text-left text-xs font-medium"
                  >
                    Edit profile
                  </button>
                  <button
                    type="button"
                    onClick={signOut}
                    className="w-full rounded-xl px-3 py-2 text-left text-xs font-semibold"
                    style={{ color: 'var(--error)' }}
                  >
                    {session.isGuest ? 'Sign in / Create account' : 'Sign out'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {saveError && <div role="alert" className="refresh-note report-line">
        <span>Changes not saved. {saveError}</span>
        <button onClick={() => saveWorkspace(projects)}>Retry save</button>
      </div>}

      {toast && (
        <div
          role="status"
          className="workspace-toast fixed right-6 bottom-6 z-40 rounded-xl border px-4 py-3 text-sm font-semibold shadow-md"
          style={cardStyle}
        >
          {toast}
        </div>
      )}

      {selectedProject ? (
        <ProjectAnalysisPage
          project={selectedProject}
          onBack={() => setSelectedProjectId(null)}
          onUpdateProject={updateProject}
          onRecordClarification={handleClarification}
          onRetryAnalysis={() => runAnalysis(selectedProject)}
        />
      ) : (
        <main className="workspace-main">
          <div className="auth-layout workspace-grid">
            <section className="auth-story stitched">
              <BriefStory />
              <div className="brief-launch">
                <button type="button" className="launch-button" onClick={async event => {
                  if (launching.current) return;
                  launching.current = true;
                  const button = event.currentTarget;
                  await animatePress(button);
                  launching.current = false;
                  if (button.isConnected) setModalOpen(true);
                }}>
                  + New project brief
                </button>
              </div>
            </section>

            <section className="desk">
              <div className="developer stitched space-y-2" style={cardStyle}>
                <div className="developer-row">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border text-sm font-bold"
                      style={{
                        backgroundColor: 'var(--surface-2)',
                        borderColor: 'var(--border)',
                        color: 'var(--accent)',
                      }}
                    >
                      {session.avatarUrl ? (
                        <img
                          src={session.avatarUrl}
                          alt={session.fullName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(session)
                      )}
                    </div>
                    <div>
                      <p className="text-lg font-bold">{getGreeting(session)}</p>
                      <p className="text-xs" style={{ color: 'var(--muted)' }}>
                        {session.fullName} · @{session.username}
                        {session.role ? ' · ' + session.role : ''}
                        {session.experience ? ' · ' + session.experience : ''}
                      </p>
                    </div>
                  </div>
                  <dl className="project-counts">
                    {[[activeCount, 'Active'], [closedCount, 'Closed']].map(([value, label]) => (
                      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                </div>

                {session.bio && (
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>
                    {session.bio}
                  </p>
                )}

                {shownSkills.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {shownSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg px-2.5 py-1 font-medium"
                        style={{
                          backgroundColor: 'var(--surface-2)',
                          color: 'var(--accent)',
                        }}
                      >
                        {skill}
                      </span>
                    ))}
                    {extraSkills > 0 && !showAllSkills && (
                      <button
                        type="button"
                        onClick={() => setShowAllSkills(true)}
                        className="font-medium underline"
                        style={{ color: 'var(--muted)' }}
                      >
                        +{extraSkills} more
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="analyses stitched space-y-4" style={cardStyle}>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight">
                      Project analyses
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                      Review your client requests and manage project briefs.
                    </p>
                  </div>

                  <select
                    aria-label="Sort projects"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="rounded-xl border px-3 py-1.5 text-xs outline-none"
                    style={inputStyle}
                  >
                    <option value="updated">Recently updated</option>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="alpha">Alphabetical</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="project-filters" style={{ '--index': ['All','Active','Closed'].indexOf(filter) }}>
                    {[
                      { key: 'All', label: 'All projects (' + projects.length + ')' },
                      { key: 'Active', label: 'Active (' + activeCount + ')' },
                      { key: 'Closed', label: 'Closed (' + closedCount + ')' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        aria-pressed={filter === tab.key}
                        type="button"
                        onClick={() => setFilter(tab.key)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="search"
                    aria-label="Search projects or clients"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search projects or clients..."
                    className="w-full rounded-xl border px-3.5 py-1.5 text-xs outline-none sm:w-56"
                    style={inputStyle}
                  />
                </div>

                <div key={filter} className="project-list rohaa-scroll" role="region" aria-label="Project list" ref={listRef}>
                  {projects.length > 0 && !visibleProjects.length && (
                    <p role="status">No projects match your search or filter.</p>
                  )}
                  {visibleProjects.map((proj) => (
                    <article className="brief-card" key={proj.id} data-new={highlightId === proj.id} data-analysis={proj.analysisState}>
                      <button type="button" className="brief-open" onClick={() => setSelectedProjectId(proj.id)}>
                        <span className="brief-details">
                          <strong>{proj.title}</strong>
                          <span>{proj.client?.name || 'Client not specified'}</span>
                        </span>
                        <time dateTime={proj.createdAt}>{formatDateLabel(proj.createdAt)}</time>
                        <span className="brief-status" data-status={proj.status}>{proj.status}</span>
                        {proj.analysisState === 'Analysing' ? (
                          <AnalysisProgress compact startedAt={proj.analysisStartedAt} updating={!!proj.analysis} />
                        ) : proj.analysisState === 'Failed' ? (
                          <span className="analysis-failed">Open to retry →</span>
                        ) : <span className="analysis-ready">✓ Ready</span>}
                      </button>
                      <div className="brief-tools">
                        <button type="button" aria-label={'Edit ' + proj.title}
                          onClick={() => setEditProjectId(proj.id)}>Edit</button>
                        <button type="button" aria-label={'Delete ' + proj.title} title="Delete project"
                          onClick={() => { setDeleteTitle(''); setConfirmDeleteId(proj.id); }}>
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                            <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>
                          </svg>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          </div>
          <div className="about-page" id="rohaa-about">
            <section className="about-content stitched" aria-labelledby="why-heading">
              <div className="about-intro">
                <div>
                  <h2 id="why-heading">Why we built Rohaa</h2>
                  <p>One short message can send a client and a developer in different directions. Rohaa helps them agree on the work before anyone starts building.</p>
                </div>
                <blockquote>
                  “Can you build a simple restaurant website by Friday?”
                </blockquote>
              </div>
              <ol className="about-steps">
                <li>
                  <h3>Check the wording</h3>
                  <p>The client asked for a restaurant website. Rohaa links each confirmed requirement to the words that support it.</p>
                </li>
                <li>
                  <h3>Spot the gap</h3>
                  <p>“Simple” could mean a menu and opening hours. The client might also expect online orders. Ask which features they need.</p>
                </li>
                <li>
                  <h3>Agree on the brief</h3>
                  <p>Confirm which Friday they mean and what needs to be live. Edit the brief and share the checklist once you agree.</p>
                </li>
              </ol>
            </section>
            <footer className="workspace-footer stitched">
              <RohaaLogo size={30} />
              <div>
                <strong>The Strikers · CodeOfDuty Hackathon</strong>
                <p>Ronak Kesarwani &amp; Hansika Challagundla</p>
              </div>
              <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'auto' })}>
                Back to workspace ↑
              </button>
            </footer>
          </div>
        </main>
      )}

      <NewProjectModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
        }}
        onSubmitProject={handleCreateProject}
      />

      {editProfileOpen && <DetailsEditor profile={session} onClose={() => setEditProfileOpen(false)}
        onSave={async patch => {
          setSession(await saveSessionProfile(session, patch));
          setEditProfileOpen(false);
          showToast('Profile updated');
        }} />}
      {editingProject && <DetailsEditor project={editingProject} onClose={() => setEditProjectId(null)}
        onSave={patch => {
          updateProject(editingProject.id, patch);
          setEditProjectId(null);
          showToast('Project details updated');
        }} />}

      {deleteProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[5px]"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete project"
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-2xl border p-6 text-xs shadow-xl"
            style={cardStyle}
          >
            <p className="text-sm font-bold">Delete project?</p>
            <p style={{ color: 'var(--muted)' }}>
              This permanently removes the project record from your local
              workspace.
            </p>
            <label className="block text-sm">
              Type <strong className="whitespace-pre-wrap break-all">{deleteProject.title}</strong> to confirm.
              <input autoFocus autoComplete="off" value={deleteTitle}
                onChange={e => setDeleteTitle(e.target.value)}
                className="mt-2 w-full rounded-xl border p-3" style={inputStyle} />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-xl border px-3.5 py-2 font-medium"
                style={{ borderColor: 'var(--border)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteTitle !== deleteProject.title}
                onClick={() => {
                  if (deleteTitle !== deleteProject.title) return;
                  setProjects((prev) =>
                    prev.filter((p) => p.id !== confirmDeleteId)
                  );
                  if (selectedProjectId === confirmDeleteId) {
                    setSelectedProjectId(null);
                  }
                  setConfirmDeleteId(null);
                }}
                className="rounded-xl px-3.5 py-2 font-semibold text-white disabled:opacity-40"
                style={{ backgroundColor: 'var(--error)' }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

