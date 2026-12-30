import { useState } from 'react';
import { verifyStatus } from '../data/seedAnalyses';

export default function AppView(props) {
  const {
    theme,
    setTheme,
    user,
    screen,
    slideDir,
    curtainKey,
    glowId,
    tickKey,
    profileMenuOpen,
    setProfileMenuOpen,
    analyses,
    filteredAnalyses,
    active,
    combinedSource,
    searchQuery,
    setSearchQuery,
    username,
    setUsername,
    email,
    setEmail,
    password,
    setPassword,
    authError,
    clientName,
    setClientName,
    clientPhone,
    setClientPhone,
    clientEmail,
    setClientEmail,
    formTitle,
    setFormTitle,
    formMessage,
    setFormMessage,
    followUp,
    setFollowUp,
    approved,
    setApproved,
    evidenceModal,
    setEvidenceModal,
    historyModalOpen,
    setHistoryModalOpen,
    navRefs,
    pillStyle,
    activeNavTab,
    navigateTo,
    openAnalysisCard,
    openEvidencePopup,
    counts,
    cardStyle,
    popBtnStyle,
    handleAuthSubmit,
    handleLogout,
    handleCreateAnalysis,
    handleDeleteAnalysis,
    handleLivingUpdate,
    updateRequirement,
    DEMO_MESSAGE,
    TickIcon,
    RohaaLogo,
  } = props;

  const [authTab, setAuthTab] = useState('signup');
  const [devRole, setDevRole] = useState('');
  const [formModalOpen, setFormModalOpen] = useState(false);

  const isAuthView = !user || screen === 'auth';
  const isReportOpen = !isAuthView && screen === 'report';
  const mainAnim = slideDir === 'back' ? 'rohaa-page-back' : 'rohaa-page-forward';
  const inputStyle = { backgroundColor: 'var(--bg)', borderColor: 'var(--border)' };

  function onSubmitAuth(e) {
    if (authTab === 'login' && !email.trim()) {
      setEmail((username.trim() || 'demo') + '@rohaa.local');
    }
    handleAuthSubmit(e);
  }

  function onSubmitNewForm(e) {
    handleCreateAnalysis(e);
    if (formMessage.trim()) {
      window.setTimeout(() => setFormModalOpen(false), 290);
    }
  }

  function jumpToAbout() {
    if (screen !== 'main') navigateTo('main', 'back');
    window.setTimeout(() => {
      const target = document.getElementById('rohaa-about-section');
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  }

  function renderQuoteHighlight(text, quote) {
    if (!quote) return text;
    const idx = text.toLowerCase().indexOf(quote.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark
          className="rounded px-1 font-semibold"
          style={{ backgroundColor: 'var(--forest-soft)', color: 'var(--forest)' }}
        >
          {text.slice(idx, idx + quote.length)}
        </mark>
        {text.slice(idx + quote.length)}
      </>
    );
  }

  const tagline = (
    <p className="hero-tagline">
      <span className="tagline-forest">Understand</span>
      <span className="tagline-forest">the</span>
      <span className="tagline-forest">request.</span>
      <span className="tagline-terracotta">Define</span>
      <span className="tagline-terracotta">the</span>
      <span className="tagline-terracotta">scope.</span>
    </p>
  );  return (
    <div
      className="min-h-screen w-full text-base"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
    >
      {curtainKey > 0 && (
        <div key={curtainKey} className="rohaa-curtain" aria-hidden="true" />
      )}

      <header className="w-full border-b px-8 py-4" style={cardStyle}>
        <div className="flex w-full items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              if (!isAuthView) navigateTo('main', 'back');
            }}
            className="text-left"
          >
            <RohaaLogo />
          </button>

          <div className="flex items-center gap-3">
            {!isAuthView && (
              <nav className="relative flex items-center gap-1 text-base" aria-label="Primary">
                <span
                  className="rohaa-nav-pill"
                  style={{
                    width: pillStyle.width + 'px',
                    transform: 'translateX(' + pillStyle.x + 'px)',
                  }}
                />
                <button
                  ref={(el) => {
                    navRefs.current.workspace = el;
                  }}
                  type="button"
                  onClick={() => navigateTo('main', 'back')}
                  className="relative z-10 rounded-full px-4 py-1.5 font-medium"
                  style={{
                    color: activeNavTab === 'workspace' ? 'var(--forest)' : 'var(--ink)',
                  }}
                >
                  Workspace
                </button>
                <button
                  type="button"
                  onClick={jumpToAbout}
                  className="relative z-10 rounded-full px-4 py-1.5 font-medium"
                  style={{ color: 'var(--ink)' }}
                >
                  About
                </button>
              </nav>
            )}

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label="Toggle developer theme"
              className="flex h-10 w-10 items-center justify-center rounded-full border text-base"
              style={{
                backgroundColor: 'var(--forest-soft)',
                borderColor: 'var(--border)',
                color: 'var(--forest)',
              }}
            >
              {theme === 'light' ? 'â˜¾' : 'â˜€'}
            </button>

            {!isAuthView && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((open) => !open)}
                  aria-label="Account menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full border"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--forest)',
                  }}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c1.8-4 14.2-4 16 0" />
                  </svg>
                </button>

                {profileMenuOpen && (
                  <div
                    className="absolute right-0 z-40 mt-2 w-56 rounded-xl border p-2 shadow-lg"
                    style={cardStyle}
                  >
                    <div
                      className="border-b px-3 py-2 text-sm"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <p className="font-semibold">{user.username}</p>
                      <p className="truncate text-xs" style={{ color: 'var(--muted)' }}>
                        {user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('settings', 'forward')}
                      className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm"
                    >
                      Settings
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold"
                      style={{ color: 'var(--accent)' }}
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
            {isAuthView && (
        <main className="grid min-h-[calc(100vh-73px)] w-full items-center gap-10 px-8 py-12 md:grid-cols-12">
          <div className="md:col-span-5">{tagline}</div>

          <section
            className="w-full max-w-lg rounded-2xl border p-8 md:col-span-7 md:justify-self-center"
            style={cardStyle}
          >
            <div
              className="mb-6 flex gap-2 border-b pb-3"
              style={{ borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => setAuthTab('login')}
                className="rounded-full px-4 py-1.5 text-sm font-semibold"
                style={authTab === 'login' ? popBtnStyle : { color: 'var(--muted)' }}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('signup')}
                className="rounded-full px-4 py-1.5 text-sm font-semibold"
                style={authTab === 'signup' ? popBtnStyle : { color: 'var(--muted)' }}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={onSubmitAuth} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="w-full rounded-lg border px-4 py-2.5 text-base outline-none"
                  style={inputStyle}
                />
              </div>

              {authTab === 'signup' && (
                <div>
                  <label className="mb-1 block text-sm font-medium">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@studio.com"
                    className="w-full rounded-lg border px-4 py-2.5 text-base outline-none"
                    style={inputStyle}
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium">
                  {authTab === 'signup' ? 'Create Password' : 'Password'}
                </label>
                <div className="rohaa-username-field">
  <label htmlFor="rohaa-signin-identifier">Username or email</label>
  <input
    id="rohaa-signin-identifier"
    name="identifier"
    type="text"
    placeholder="Enter your username or email"
    autoComplete="username"
  />
</div>
<label className="rohaa-password-label">Password</label>
<div className="rohaa-username-field">
  <label htmlFor="rohaa-signin-identifier">Username or email</label>
  <input
    id="rohaa-signin-identifier"
    name="identifier"
    type="text"
    placeholder="Enter your username or email"
    autoComplete="username"
  />
</div>
<label className="rohaa-password-label">Password</label>
<input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border px-4 py-2.5 text-base outline-none"
                  style={inputStyle}
                />
              </div>

              {authTab === 'signup' && (
                <div>
                  <label className="mb-1 block text-sm font-medium">Developer Details</label>
                  <input
                    type="text"
                    value={devRole}
                    onChange={(e) => setDevRole(e.target.value)}
                    placeholder="e.g., Frontend Lead"
                    className="w-full rounded-lg border px-4 py-2.5 text-base outline-none"
                    style={inputStyle}
                  />
                </div>
              )}

              {authError && <p className="text-sm text-amber-700">{authError}</p>}

              <button
                type="submit"
                className="rohaa-btn w-full rounded-lg py-3 text-base font-semibold"
                style={popBtnStyle}
              >
                {authTab === 'signup' ? 'Create Account' : 'Login'}
              </button>
            </form>
          </section>
        </main>
      )}
      {!isAuthView && (
        <main key={screen} className={'w-full px-8 py-8 ' + mainAnim}>
          {screen === 'settings' && (
            <section
              className="w-full max-w-2xl space-y-5 rounded-2xl border p-8"
              style={cardStyle}
            >
              <h1 className="text-2xl font-semibold">Settings & Privacy</h1>
              <div
                className="flex items-center justify-between border-b pb-4 text-base"
                style={{ borderColor: 'var(--border)' }}
              >
                <span>Developer Theme</span>
                <button
                  type="button"
                  onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                  className="rohaa-btn rounded-md px-4 py-2 text-sm font-semibold"
                  style={popBtnStyle}
                >
                  Switch to {theme === 'light' ? 'Dark' : 'Light'}
                </button>
              </div>
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                Raw client messages are not written to server logs. Remove confidential numbers before sending text for extraction.
              </p>
            </section>
          )}

          {screen === 'main' && (
            <>
              <div
                data-rohaa-split="1"
                className="grid w-full items-start gap-8 lg:grid-cols-12"
              >
                <div className="space-y-6 lg:col-span-4">
                  <div className="rohaa-headline">
                    {tagline}
                    <p className="mt-3 text-base" style={{ color: 'var(--muted)' }}>
                      Quote-verified client briefs before you build.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFormModalOpen(true)}
                    className="rohaa-btn w-fit rounded-xl px-6 py-3.5 text-base font-semibold"
                    style={popBtnStyle}
                  >
                    New analysis
                  </button>
                </div>

                <div className="space-y-6 lg:col-span-8">
                  <section className="space-y-1.5 rounded-2xl border p-6" style={cardStyle}>
                    <p
                      className="text-xs font-semibold tracking-[0.16em] uppercase"
                      style={{ color: 'var(--forest)' }}
                    >
                      Developer Detail
                    </p>
                    <p className="text-xl font-semibold">{user.username}</p>
                    <p className="text-sm" style={{ color: 'var(--muted)' }}>
                      {user.email}
                    </p>
                    {devRole && (
                      <p className="text-sm" style={{ color: 'var(--muted)' }}>
                        {devRole}
                      </p>
                    )}
                  </section>

                  <section className="space-y-4 rounded-2xl border p-6" style={cardStyle}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-xl font-semibold" style={{ color: 'var(--forest)' }}>
                        Analysis Board
                      </h2>
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search saved analyses..."
                        className="w-64 rounded-lg border px-3.5 py-2 text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>

                    <div className="max-h-[340px] space-y-3 overflow-y-auto overscroll-contain pr-1">
                      {filteredAnalyses.length === 0 && (
                        <p className="py-4 text-sm" style={{ color: 'var(--muted)' }}>
                          No matching saved analyses yet. Click New analysis to create one.
                        </p>
                      )}
                      {filteredAnalyses.map((item) => {
                        const isGlowing = glowId === item.id;
                        const isTicking = tickKey === 'card-' + item.id;
                        const clientLabel = item.client?.name || 'Client';
                        const msgWord = item.entries.length === 1 ? ' message' : ' messages';
                        const metaText =
                          clientLabel +
                          ' Â· Updated ' +
                          item.updatedAt +
                          ' Â· ' +
                          item.entries.length +
                          msgWord;

                        return (
                          <div
                            key={item.id}
                            className={
                              'flex items-center justify-between gap-3 rounded-xl border px-5 py-4 ' +
                              (isGlowing ? 'rohaa-card-glow' : '')
                            }
                            style={inputStyle}
                          >
                            <button
                              type="button"
                              onClick={() => openAnalysisCard(item)}
                              className="flex flex-1 items-center justify-between gap-3 text-left"
                            >
                              <div>
                                <p className="text-base font-semibold">{item.title}</p>
                                <p className="mt-0.5 text-sm" style={{ color: 'var(--muted)' }}>
                                  {metaText}
                                </p>
                              </div>
                              <span
                                className="text-sm font-semibold"
                                style={{ color: 'var(--forest)' }}
                              >
                                {isTicking ? <TickIcon /> : 'Open â†’'}
                              </span>
                            </button>
                            {analyses.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteAnalysis(item.id)}
                                aria-label={'Delete ' + item.title}
                                className="px-2 text-lg opacity-60 hover:opacity-100"
                              >
                                Ã—
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              </div>

              <section
                id="rohaa-about-section"
                className="mt-14 space-y-3 rounded-2xl border p-8"
                style={cardStyle}
              >
                <p
                  className="text-xs font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--forest)' }}
                >
                  About ROHAA
                </p>
                <h2 className="text-2xl font-semibold">
                  AI proposes. Code verifies. Human decides.
                </h2>
                <p className="max-w-3xl text-base leading-relaxed" style={{ color: 'var(--muted)' }}>
                  Every extracted requirement must link to an exact quote from the client message log before it can be marked Confirmed. Ambiguous phrases split into neutral options, conflicting lines stay paired side by side, and every pasted reply stays timestamped.
                </p>
              </section>

              <footer
                className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t py-6 text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
              >
                <span>ROHAA Â· Scope Alignment Workspace</span>
                <span>THE STRIKERS</span>
              </footer>
            </>
          )}
          {isReportOpen && active && (
            <div id="rohaa-printable-report" className="space-y-6">
              <div
                className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="rohaa-headline rohaa-headline--shrunk">
                  <button
                    type="button"
                    onClick={() => navigateTo('main', 'back')}
                    className="text-sm underline underline-offset-4"
                    style={{ color: 'var(--muted)' }}
                  >
                    â† Back to main page
                  </button>
                  <h1 className="mt-1 text-2xl font-semibold">{active.title}</h1>
                </div>

                <button
                  type="button"
                  disabled={!approved}
                  onClick={() => window.print()}
                  className="rohaa-btn rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
                  style={popBtnStyle}
                >
                  Print / Save PDF
                </button>
              </div>

              <section className="space-y-3 rounded-2xl border px-6 py-4 text-sm" style={cardStyle}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-6">
                    <span>
                      Client: <strong>{active.client?.name || 'Not provided'}</strong>
                    </span>
                    <span>
                      Phone: <strong>{active.client?.phone || 'Not provided'}</strong>
                    </span>
                    <span>
                      Email: <strong>{active.client?.email || 'Not provided'}</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setHistoryModalOpen(true)}
                    className="rohaa-btn rounded-lg border px-4 py-2 text-sm font-semibold"
                    style={{
                      backgroundColor: 'var(--forest-soft)',
                      borderColor: 'var(--forest)',
                      color: 'var(--forest)',
                    }}
                  >
                    Client Message History ({active.entries.length})
                  </button>
                </div>

                <div
                  className="flex flex-wrap gap-5 border-t pt-3 text-sm"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <span>Confirmed: <strong>{counts.confirmed}</strong></span>
                  <span>Excluded: <strong>{counts.excluded}</strong></span>
                  <span>Unclear: <strong>{counts.unclear}</strong></span>
                  <span>Missing decision: <strong>{counts.missing}</strong></span>
                  <span>Unsupported confirmed: <strong>{counts.unsupported}</strong></span>
                </div>
              </section>

              <div className="grid gap-5 lg:grid-cols-3">
                <section className="space-y-3 rounded-2xl border p-5" style={cardStyle}>
                  <p className="text-xs font-semibold uppercase" style={{ color: 'var(--forest)' }}>
                    Report 1 Â· Evidence-Linked Brief
                  </p>
                  {active.requirements.map((req) => {
                    const status = verifyStatus(req, combinedSource);
                    return (
                      <div key={req.id} className="space-y-2 rounded-xl border p-3 text-sm" style={inputStyle}>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={Boolean(req.checked)}
                            onChange={(e) => updateRequirement(req.id, { checked: e.target.checked })}
                          />
                          <input
                            type="text"
                            value={req.title}
                            onChange={(e) => updateRequirement(req.id, { title: e.target.value })}
                            className="min-w-0 flex-1 bg-transparent font-semibold outline-none"
                          />
                          <span
                            className="rounded px-2 py-0.5 text-xs font-medium"
                            style={{ backgroundColor: 'var(--forest-soft)', color: 'var(--forest)' }}
                          >
                            {status}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEvidencePopup(req)}
                          className="text-left text-xs underline underline-offset-4"
                          style={{ color: 'var(--muted)' }}
                        >
                          {req.quote ? '"' + req.quote + '"' : 'No source quote'}
                        </button>
                      </div>
                    );
                  })}
                </section>

                <section className="space-y-3 rounded-2xl border p-5" style={cardStyle}>
                  <p className="text-xs font-semibold uppercase" style={{ color: 'var(--forest)' }}>
                    Report 2 Â· Expectation Gap Simulator
                  </p>
                  <p className="text-sm font-medium">{active.gap.quote}</p>
                  {[active.gap.optionA, active.gap.optionB].map((opt, idx) => (
                    <div key={opt.label} className="rounded-xl border p-3.5 text-sm" style={inputStyle}>
                      <p className="font-semibold" style={{ color: 'var(--forest)' }}>
                        Option {idx === 0 ? 'A' : 'B'} (Option Only): {opt.label}
                      </p>
                      <ol className="mt-1.5 list-decimal space-y-1 pl-5">
                        {opt.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  ))}
                  <p className="text-sm" style={{ color: 'var(--muted)' }}>
                    Clarification question: {active.gap.question}
                  </p>
                </section>

                <section className="space-y-3 rounded-2xl border p-5" style={cardStyle}>
                  <p className="text-xs font-semibold uppercase" style={{ color: 'var(--forest)' }}>
                    Report 3 Â· Contradiction Detection
                  </p>
                  <div className="rounded-xl border p-3.5 text-sm" style={inputStyle}>
                    {active.contradiction.a}
                  </div>
                  <div className="rounded-xl border p-3.5 text-sm" style={inputStyle}>
                    {active.contradiction.b}
                  </div>
                  <p className="text-sm font-medium">{active.contradiction.summary}</p>
                  <p className="text-sm" style={{ color: 'var(--muted)' }}>
                    Question: {active.contradiction.question}
                  </p>
                  <p className="rounded-xl border border-amber-600/35 bg-amber-500/10 p-3 text-sm">
                    Still unresolved: {active.unresolved}
                  </p>
                </section>
              </div>

              <form
                onSubmit={handleLivingUpdate}
                className="flex flex-wrap items-center gap-3 rounded-2xl border p-4"
                style={cardStyle}
              >
                <input
                  type="text"
                  value={followUp}
                  onChange={(e) => setFollowUp(e.target.value)}
                  placeholder="New input: paste client reply to update Living Brief..."
                  className="min-w-[260px] flex-1 rounded-lg border px-4 py-2.5 text-sm outline-none"
                  style={inputStyle}
                />
                <button
                  type="submit"
                  className="rohaa-btn rounded-lg px-5 py-2.5 text-sm font-semibold"
                  style={popBtnStyle}
                >
                  {tickKey === 'update' ? <TickIcon /> : 'Analysis'}
                </button>
              </form>

              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3.5 text-sm"
                style={cardStyle}
              >
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={approved}
                    onChange={(e) => setApproved(e.target.checked)}
                  />
                  I have reviewed and approved this scope before printing.
                </label>
                <span style={{ color: 'var(--muted)' }}>
                  Saved messages: {active.entries.length}
                </span>
              </div>
            </div>
          )}
        </main>
      )}

      {formModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="New analysis form"
        >
          <section className="w-full max-w-2xl rounded-2xl border p-6 shadow-2xl" style={cardStyle}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">New Analysis</h2>
              <div className="flex items-center gap-4 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setFormTitle('Saffron Hearth Bistro — Website Redesign');
                    setClientName('Meera Kulkarni');
                    setClientPhone('');
                    setClientEmail('');
                    setFormMessage(DEMO_MESSAGE);
                  }}
                  className="underline underline-offset-4"
                  style={{ color: 'var(--forest)' }}
                >
                  Load demo message
                </button>
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  aria-label="Close form"
                  className="text-2xl leading-none"
                >
                  Ã—
                </button>
              </div>
            </div>

            <form onSubmit={onSubmitNewForm} className="mt-4 space-y-3.5">
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Title (e.g., Restaurant Website)"
                className="w-full rounded-lg border px-4 py-2.5 text-base outline-none"
                style={inputStyle}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Client name"
                  className="rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                  style={inputStyle}
                />
                <input
                  type="tel"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="Phone no."
                  className="rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                  style={inputStyle}
                />
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="Email ID"
                  className="rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                  style={inputStyle}
                />
              </div>
              <textarea
                rows={5}
                value={formMessage}
                onChange={(e) => setFormMessage(e.target.value)}
                placeholder="Description: paste client message..."
                className="w-full rounded-lg border p-3.5 text-base outline-none"
                style={inputStyle}
              />
              <button
                type="submit"
                className="rohaa-btn rounded-lg px-6 py-2.5 text-base font-semibold"
                style={popBtnStyle}
              >
                {tickKey === 'create' ? <TickIcon /> : 'Generate'}
              </button>
            </form>
          </section>
        </div>
      )}

      {evidenceModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Evidence source quote"
        >
          <section className="w-full max-w-lg space-y-3 rounded-2xl border p-6 shadow-2xl" style={cardStyle}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase" style={{ color: 'var(--forest)' }}>
                  Source Evidence
                </p>
                <h2 className="text-lg font-semibold">{evidenceModal.requirementTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEvidenceModal(null)}
                aria-label="Close evidence popup"
                className="text-2xl leading-none"
              >
                Ã—
              </button>
            </div>
            {evidenceModal.match ? (
              <div className="space-y-2 rounded-xl border p-4 text-sm" style={inputStyle}>
                <p className="font-semibold" style={{ color: 'var(--forest)' }}>
                  Message {String(evidenceModal.match.index).padStart(2, '0')} of{' '}
                  {String(evidenceModal.match.total).padStart(2, '0')} Â·{' '}
                  {evidenceModal.match.entry.timestamp}
                </p>
                <p className="leading-relaxed">
                  {renderQuoteHighlight(evidenceModal.match.entry.text, evidenceModal.quote)}
                </p>
              </div>
            ) : (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                No matching quote was found in the pasted client messages.
              </p>
            )}
          </section>
        </div>
      )}

      {historyModalOpen && active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Client message history"
        >
          <section className="w-full max-w-2xl space-y-4 rounded-2xl border p-6 shadow-2xl" style={cardStyle}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">Client Message History</h2>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                aria-label="Close message history"
                className="text-2xl leading-none"
              >
                Ã—
              </button>
            </div>
            <div className="max-h-[420px] space-y-3 overflow-y-auto overscroll-contain pr-1">
              {active.entries.map((entry, idx) => (
                <article key={entry.id} className="rounded-xl border p-4 text-sm" style={inputStyle}>
                  <p className="truncate text-xs font-semibold" style={{ color: 'var(--forest)' }}>
                    {String(idx + 1).padStart(2, '0')} Â· {entry.timestamp}
                  </p>
                  <p className="mt-1.5 leading-relaxed">{entry.text}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}


