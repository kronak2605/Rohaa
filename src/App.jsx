import { useEffect, useMemo, useState } from 'react';
import RohaaLogo from './components/RohaaLogo';
import ThemeToggle from './components/ThemeToggle';
import AnimatedActionButton from './components/AnimatedActionButton';
import AuthPage from './components/AuthPage';
import NewProjectModal from './components/NewProjectModal';
import ProjectAnalysisPage from './components/ProjectAnalysisPage';
import {
  clearSession,
  getSavedSession,
  saveSessionProfile,
} from './services/authService';
import {
  createProjectRecord,
  loadProjects,
  saveProjects,
} from './services/projectService';
import {
  analyzeRequestText,
  submitClarification,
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
  const [session, setSession] = useState(() => getSavedSession());
  const [projects, setProjects] = useState(() => loadProjects());
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('updated');
  const [showAllSkills, setShowAllSkills] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editBio, setEditBio] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalSample, setModalSample] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [highlightId, setHighlightId] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('rohaa-theme', theme);
  }, [theme]);

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setOpenMenuId(null);
        setEditProfileOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function showToast(msg) {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3400);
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

  async function runAnalysis(project) {
    try {
      const result = await analyzeRequestText(project.requestText);
      updateProject(project.id, {
        analysis: result,
        analysisState: 'Ready',
        analysisError: '',
      });
      showToast('Your project brief is ready.');
    } catch (err) {
      updateProject(project.id, {
        analysisState: 'Failed',
        analysisError: err.message || 'Backend analysis service unavailable.',
      });
    }
  }

  async function handleCreateProject({ title, requestText, client }) {
    const record = createProjectRecord({ title, requestText, client });
    setProjects((prev) => [record, ...prev]);
    setModalOpen(false);
    setModalSample(false);
    setHighlightId(record.id);
    window.setTimeout(() => setHighlightId(null), 2200);
    showToast('Project created. Your analysis is in progress.');
    runAnalysis(record);
    return true;
  }

  async function handleClarification(projectId, answerText) {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return false;
    try {
      const updated = await submitClarification({
        projectId,
        answerText,
        requestText: target.requestText,
      });
      updateProject(projectId, {
        analysis: updated,
        analysisState: 'Ready',
        clarifications: [
          ...(target.clarifications || []),
          { text: answerText, at: new Date().toISOString() },
        ],
      });
      return true;
    } catch (err) {
      updateProject(projectId, {
        clarifications: [
          ...(target.clarifications || []),
          { text: answerText, at: new Date().toISOString() },
        ],
      });
      showToast(err.message || 'Saved reply locally.');
      return true;
    }
  }

  const activeCount = projects.filter((p) => p.status === 'Active').length;
  const closedCount = projects.filter((p) => p.status === 'Closed').length;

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

  if (!session) {
    return (
      <AuthPage
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onAuthenticated={(nextSession) => setSession(nextSession)}
      />
    );
  }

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
        className="sticky top-0 z-30 border-b px-6 py-4 md:px-10"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex w-full items-center justify-between gap-4">
          <button type="button" onClick={() => setSelectedProjectId(null)}>
            <RohaaLogo />
          </button>

          <div className="flex items-center gap-4">
            <nav className="hidden items-center gap-5 text-sm font-medium sm:flex">
              <button
                type="button"
                onClick={() => {
                  setSelectedProjectId(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="border-b-2 py-1"
                style={{ borderColor: 'var(--accent)', color: 'var(--ink)' }}
              >
                Workspace
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedProjectId(null);
                  window.setTimeout(() => {
                    document
                      .getElementById('rohaa-about')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }, 60);
                }}
                className="py-1"
                style={{ color: 'var(--muted)' }}
              >
                About
              </button>
            </nav>

            <ThemeToggle
              theme={theme}
              onToggle={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            />

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Account menu"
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
                      setEditName(session.fullName || '');
                      setEditRole(session.role || '');
                      setEditBio(session.bio || '');
                      setEditProfileOpen(true);
                    }}
                    className="mt-1 w-full rounded-xl px-3 py-2 text-left text-xs font-medium"
                  >
                    My profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearSession();
                      setProfileOpen(false);
                      setSession(null);
                    }}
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

      {toast && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-40 rounded-xl border px-4 py-3 text-xs font-semibold shadow-md"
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
          onRetryAnalysis={(id) => {
            const target = projects.find((p) => p.id === id);
            if (target) {
              updateProject(id, { analysisState: 'Analysing', analysisError: '' });
              runAnalysis(target);
            }
          }}
        />
      ) : (
        <main className="w-full p-0">
          <div
            data-rohaa-split="1"
            className="grid min-h-[calc(100vh-110px)] w-full grid-cols-1 items-stretch pb-8 lg:grid-cols-12"
          >
            <section className="space-y-5 px-8 py-10 lg:col-span-4">
              <h1 className="hero-tagline">
  <span className="tagline-forest">Understand</span>
  <span className="tagline-forest">the</span>
  <span className="tagline-forest">request.</span>
  <span className="tagline-terracotta">Define</span>
  <span className="tagline-terracotta">the</span>
  <span className="tagline-terracotta">scope.</span>
</h1>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                Turn client messages into clear project briefs, uncover missing details and ask the right questions before development begins.
              </p>
              <AnimatedActionButton
                duration={300}
                successHold={220}
                onClick={() => {
                  setModalSample(false);
                  setModalOpen(true);
                  return true;
                }}
              >
                + New project brief →
              </AnimatedActionButton>
            </section>

            <section className="space-y-6 px-8 py-8 lg:col-span-8">
              <div className="space-y-4 border-b p-6" style={cardStyle}>
                <div className="flex items-start justify-between gap-4">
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
                  <button
                    type="button"
                    onClick={() => {
                      setEditName(session.fullName || '');
                      setEditRole(session.role || '');
                      setEditBio(session.bio || '');
                      setEditProfileOpen(true);
                    }}
                    className="rounded-xl border px-3 py-1.5 text-xs font-medium"
                    style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
                  >
                    Edit profile
                  </button>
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

                           <div className="space-y-4 border-b p-6" style={cardStyle}>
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
                  <div className="flex flex-wrap gap-2 text-xs">
                    {[
                      { key: 'All', label: 'All projects (' + projects.length + ')' },
                      { key: 'Active', label: 'Active (' + activeCount + ')' },
                      { key: 'Closed', label: 'Closed (' + closedCount + ')' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setFilter(tab.key)}
                        className="rounded-xl border px-3 py-1.5 font-semibold"
                        style={{
                          borderColor:
                            filter === tab.key ? 'var(--accent)' : 'var(--border)',
                          backgroundColor:
                            filter === tab.key ? 'var(--surface-2)' : 'transparent',
                          color:
                            filter === tab.key ? 'var(--accent)' : 'var(--muted)',
                        }}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search projects or clients..."
                    className="w-full rounded-xl border px-3.5 py-1.5 text-xs outline-none sm:w-56"
                    style={inputStyle}
                  />
                </div>

                <div className="rohaa-scroll max-h-[42vh] space-y-2.5 overflow-y-auto pr-1">
                  {visibleProjects.length === 0 ? (
                    <div
                      className="space-y-3 border-y px-5 py-8 text-center"
                      style={inputStyle}
                    >
                      <p className="text-sm font-semibold">
                        Your first brief starts here
                      </p>
                      <p
                        className="mx-auto max-w-md text-xs"
                        style={{ color: 'var(--muted)' }}
                      >
                        Add a client request to identify confirmed requirements,
                        missing information and questions worth asking.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                        <AnimatedActionButton
                          duration={260}
                          successHold={200}
                          onClick={() => {
                            setModalSample(false);
                            setModalOpen(true);
                            return true;
                          }}
                        >
                          Create your first brief
                        </AnimatedActionButton>
                        <button
                          type="button"
                          onClick={() => {
                            setModalSample(true);
                            setModalOpen(true);
                          }}
                          className="text-xs font-semibold underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          Try a sample request
                        </button>
                      </div>
                    </div>
                  ) : (
                    visibleProjects.map((proj) => {
                      const pending =
                        (proj.analysis?.unclear?.length || 0) +
                        (proj.analysis?.missing?.length || 0);
                      return (
                        <div
                          key={proj.id}
                          className="relative flex items-center justify-between gap-3 border-b px-4 py-3.5 transition-colors"
                          style={{
                            backgroundColor:
                              highlightId === proj.id
                                ? 'var(--surface-2)'
                                : 'var(--bg)',
                            borderColor:
                              highlightId === proj.id
                                ? 'var(--accent)'
                                : 'var(--border)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedProjectId(proj.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <p className="truncate text-sm font-semibold">
                              {proj.title}
                            </p>
                            <p
                              className="mt-0.5 truncate text-xs"
                              style={{ color: 'var(--muted)' }}
                            >
                              {proj.client?.name
                                ? 'Client: ' + proj.client.name + ' · '
                                : ''}
                              {formatDateLabel(proj.updatedAt)} · {proj.status} ·{' '}
                              {proj.analysisState}
                              {pending > 0
                                ? ' · ' + pending + ' decisions pending'
                                : ''}
                            </p>
                          </button>

                          <button
                            type="button"
                            aria-label="Project options"
                            onClick={() =>
                              setOpenMenuId((cur) =>
                                cur === proj.id ? null : proj.id
                              )
                            }
                            className="rounded-lg px-2 py-1 text-base"
                            style={{ color: 'var(--muted)' }}
                          >
                            ⋯
                          </button>

                          {openMenuId === proj.id && (
                            <div
                              className="absolute top-12 right-3 z-30 w-44 rounded-xl border p-1.5 text-xs shadow-lg"
                              style={cardStyle}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setSelectedProjectId(proj.id);
                                }}
                                className="w-full rounded-lg px-3 py-1.5 text-left"
                              >
                                Open brief
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  updateProject(proj.id, {
                                    status:
                                      proj.status === 'Active'
                                        ? 'Closed'
                                        : 'Active',
                                  });
                                  setOpenMenuId(null);
                                }}
                                className="w-full rounded-lg px-3 py-1.5 text-left"
                              >
                                {proj.status === 'Active'
                                  ? 'Mark as closed'
                                  : 'Reopen project'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setConfirmDeleteId(proj.id);
                                }}
                                className="w-full rounded-lg px-3 py-1.5 text-left font-semibold"
                                style={{ color: 'var(--error)' }}
                              >
                                Delete project
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </section>
          </div>
          <section
            id="rohaa-about"
            className="mt-16 space-y-6 rounded-2xl border p-8"
            style={cardStyle}
          >
            <div className="max-w-3xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight">
                Why we built Rohaa
              </h2>
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--muted)' }}
              >
                A client asks for a simple website. The developer imagines three
                pages, while the client expects online payments, booking and an
                admin dashboard. Both agreed to the same message, but they
                understood different projects. Rohaa helps freelancers identify
                these differences early, clarify unanswered questions and
                prepare a brief everyone can understand.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border p-4" style={inputStyle}>
                <h3 className="text-sm font-semibold">
                  Expectation Gap Simulator
                </h3>
                <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                  Explore different interpretations of the same requirement
                  before committing to an implementation.
                </p>
              </div>
              <div className="rounded-xl border p-4" style={inputStyle}>
                <h3 className="text-sm font-semibold">Evidence-Linked Brief</h3>
                <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                  Trace confirmed requirements back to the client&apos;s
                  original words.
                </p>
              </div>
              <div className="rounded-xl border p-4" style={inputStyle}>
                <h3 className="text-sm font-semibold">Living Brief</h3>
                <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                  Keep the project brief updated as the client answers
                  clarification questions, alongside contradiction detection.
                </p>
              </div>
            </div>
          </section>

          <footer
            className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t py-8 text-xs"
            style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
          >
            <div className="space-y-1">
              <RohaaLogo size={22} />
              <p>Clearer requirements. Better projects.</p>
            </div>

            <div className="flex items-center gap-5 font-medium">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                Workspace
              </button>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById('rohaa-about')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                About
              </button>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                Back to top
              </button>
            </div>

            <p>
              Built by The strikers · Ronak Kesarwani and Hansika Challagundla ·
              CodeOfDuty Hackathon
            </p>
          </footer>
        </main>
      )}

      <NewProjectModal
        isOpen={modalOpen}
        initialSample={modalSample}
        onClose={() => {
          setModalOpen(false);
          setModalSample(false);
        }}
        onSubmitProject={handleCreateProject}
      />

      {editProfileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[5px]"
          role="dialog"
          aria-modal="true"
          aria-label="Edit profile"
        >
          <div
            className="w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-xl"
            style={cardStyle}
          >
            <h2 className="text-lg font-bold">Edit profile</h2>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Full name"
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
            <input
              type="text"
              value={editRole}
              onChange={(e) => setEditRole(e.target.value)}
              placeholder="Professional role"
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
            <textarea
              rows={2}
              maxLength={200}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="Short bio"
              className="w-full rounded-xl border p-3 text-sm outline-none"
              style={inputStyle}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="rounded-xl border px-4 py-2 text-xs font-medium"
                style={{ borderColor: 'var(--border)' }}
              >
                Cancel
              </button>
              <AnimatedActionButton
                duration={450}
                successHold={300}
                onClick={() => {
                  const updated = saveSessionProfile({
                    ...session,
                    fullName: editName.trim() || session.fullName,
                    role: editRole.trim(),
                    bio: editBio.trim(),
                  });
                  setSession(updated);
                  setEditProfileOpen(false);
                  return true;
                }}
              >
                Update profile
              </AnimatedActionButton>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteId && (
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
                onClick={() => {
                  setProjects((prev) =>
                    prev.filter((p) => p.id !== confirmDeleteId)
                  );
                  if (selectedProjectId === confirmDeleteId) {
                    setSelectedProjectId(null);
                  }
                  setConfirmDeleteId(null);
                }}
                className="rounded-xl px-3.5 py-2 font-semibold text-white"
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

