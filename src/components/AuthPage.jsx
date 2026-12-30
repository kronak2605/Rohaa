import './AuthPage.css';
import { useEffect, useState } from 'react';
import RohaaLogo from './RohaaLogo';
import ThemeToggle from './ThemeToggle';
import AnimatedActionButton from './AnimatedActionButton';
import {
  checkUsernameAvailability,
  registerUser,
  signInUser,
  startGuestSession,
} from '../services/authService';

const ROLE_OPTIONS = [
  'Frontend developer',
  'Backend developer',
  'Full-stack developer',
  'UI/UX designer',
  'Software developer',
  'Freelancer',
  'Project manager',
  'Other',
];

const EXPERIENCE_OPTIONS = ['Beginner', '1–2 years', '3–5 years', '5+ years'];

const PREFERENCE_OPTIONS = [
  'Independent freelancer',
  'Small team',
  'Agency',
  'Student developer',
];

const SUGGESTED_SKILLS = [
  'React',
  'JavaScript',
  'Node.js',
  'Python',
  'C++',
  'Figma',
  'WordPress',
];

function getPasswordStrength(pw) {
  if (!pw) return { label: '', score: 0 };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'Weak', score };
  if (score === 2) return { label: 'Good', score };
  return { label: 'Strong', score };
}

export default function AuthPage({ theme, onToggleTheme, onAuthenticated }) {
  const [mode, setMode] = useState('signin');
  const [regStep, setRegStep] = useState(1);

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);

  const [role, setRole] = useState('');
  const [experience, setExperience] = useState('');
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [preference, setPreference] = useState('');
  const [bio, setBio] = useState('');

  const [formError, setFormError] = useState('');

  const strength = getPasswordStrength(password);

  useEffect(() => {
    const clean = username.trim();
    if (mode !== 'signup' || !clean) {
      return undefined;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await checkUsernameAvailability(clean);
        if (!cancelled) setUsernameStatus(res);
      } catch {
        if (!cancelled) setUsernameStatus(null);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, mode]);

  const inputStyle = {
    backgroundColor: 'var(--bg)',
    borderColor: 'var(--border)',
    color: 'var(--ink)',
  };

  function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function addSkill(raw) {
    const clean = raw.trim();
    if (!clean || skills.includes(clean)) return;
    setSkills((prev) => [...prev, clean]);
    setSkillInput('');
  }

  async function handleSignIn(e) {
    if (e?.preventDefault) e.preventDefault();
    setFormError('');
    try {
      const session = await signInUser({
        username: loginUsername,
        password: loginPassword,
      });
      onAuthenticated(session);
      return true;
    } catch (err) {
      setFormError(err.message || 'Could not sign in.');
      return false;
    }
  }

  function validateStep1() {
    if (!fullName.trim()) return 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Enter a valid email address.';
    }
    if (username.trim().length < 3) {
      return 'Choose a username with at least 3 characters.';
    }
    if (usernameStatus && usernameStatus.available === false) {
      return usernameStatus.reason || 'That username is unavailable.';
    }
    if (password.length < 8) {
      return 'Password must be at least 8 characters.';
    }
    if (password !== confirmPassword) {
      return 'Passwords do not match.';
    }
    return '';
  }

  async function handleCreateAccount(e) {
    if (e?.preventDefault) e.preventDefault();
    const errText = validateStep1();
    if (errText) {
      setRegStep(1);
      setFormError(errText);
      return false;
    }
    setFormError('');
    try {
      const session = await registerUser({
        fullName: fullName.trim(),
        avatarUrl,
        email: email.trim(),
        username: username.trim(),
        password,
        confirmPassword,
        role,
        experience,
        skills,
        preference,
        bio: bio.trim().slice(0, 200),
      });
      onAuthenticated(session);
      return true;
    } catch (err) {
      setFormError(err.message || 'Could not create account.');
      return false;
    }
  }

  async function handleGuest() {
    setFormError('');
    const guest = startGuestSession();
    onAuthenticated(guest);
    return true;
  }

  const initials = (fullName.trim() || username.trim() || 'R')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div id="rohaa-auth" data-mode={mode}>
      <header className="auth-nav stitched">
        <RohaaLogo size={36} />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="auth-layout">
        <section className="auth-story stitched">
          <svg viewBox="0 0 150 104" width="140" aria-hidden="true" fill="none">
            <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
              <path d="M12 57C-6 36 17 8 48 16S120 3 123 30M136 65C155 92 97 105 80 90" strokeDasharray="3 6"/>
              <g transform="rotate(-9 55 48)">
                <rect x="20" y="26" width="76" height="53" rx="8" fill="#f7e4bb"/>
                <path d="M22 29L53 55Q58 59 63 55L94 29M22 76L47 51M94 76L69 51" stroke="#754832"/>
              </g>
              <path d="M83 46H119Q129 46 129 56V72Q129 82 119 82H115L118 93L100 82H83Q73 82 73 72V56Q73 46 83 46Z" fill="#285744"/>
              <path d="M88 64h.1m12 0h.1m12 0h.1" strokeWidth="5"/>
              <path d="M110 12v12m-6-6h12m15 14h8m-4-4v8"/>
            </g>
          </svg>
          <h1>
            <span>One message.</span>{' '}
            <span>Two interpretations.</span>{' '}
            <em>Zero silent assumptions.</em>
          </h1>
          <p>Turn a client’s request into a clear brief and the questions worth asking.</p>
        </section>

        <section className="auth-panel stitched">
          <div className="auth-content">
            <h2 className="text-2xl font-bold tracking-tight">{mode === 'signin' ? 'Welcome back' : regStep === 1 ? 'Join Rohaa' : 'Your profile'}</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
              {mode === 'signin' ? 'Try Rohaa as a guest. No account needed.' : `Step ${regStep} of 2 · ${regStep === 1 ? 'Account details' : 'Developer details'}`}
            </p>

            <div
              className="relative mt-6 grid grid-cols-2 rounded-xl border p-1"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
            >
              <span
                className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg transition-transform duration-300"
                style={{
                  backgroundColor: 'var(--surface)',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                  transform: mode === 'signup' ? 'translateX(100%)' : 'translateX(0%)',
                }}
              />
              <button
                type="button"
                aria-pressed={mode === 'signin'}
                onClick={() => {
                  setUsernameStatus(null);
                  setMode('signin');
                  setFormError('');
                }}
                className="relative z-10 py-2 text-sm font-semibold"
                style={{ color: mode === 'signin' ? 'var(--ink)' : 'var(--muted)' }}
              >
                Sign in
              </button>
              <button
                type="button"
                aria-pressed={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setFormError('');
                }}
                className="relative z-10 py-2 text-sm font-semibold"
                style={{ color: mode === 'signup' ? 'var(--ink)' : 'var(--muted)' }}
              >
                Create account
              </button>
            </div>

            {mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="login-username" className="mb-1.5 block text-sm font-medium">
                    Username
                  </label>
                  <input
                    id="login-username"
                    name="username"
                    autoComplete="username"
                    required
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus-visible:ring-2"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      name="password"
                      autoComplete="current-password"
                      type={showLoginPw ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border px-3.5 py-2.5 pr-14 text-sm focus-visible:ring-2"
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                      onClick={() => setShowLoginPw((v) => !v)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium"
                      style={{ color: 'var(--muted)' }}
                    >
                      {showLoginPw ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                {formError && (
                  <p className="text-xs font-medium" style={{ color: 'var(--error)' }} role="alert">
                    {formError}
                  </p>
                )}

                <div className="auth-action pt-1">
                  <AnimatedActionButton type="submit" ariaLabel="Sign in" onClick={handleSignIn} className="w-full">
                    Sign in
                  </AnimatedActionButton>
                </div>
              </form>
            ) : (
              <div className="signup-body">
                {regStep === 1 ? (
                  <div className="signup-fields">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border text-sm font-bold"
                        style={{
                          backgroundColor: 'var(--surface-2)',
                          borderColor: 'var(--border)',
                          color: 'var(--accent)',
                        }}
                      >
                        {avatarUrl ? (
                          <img src={avatarUrl} alt="Avatar preview" className="h-full w-full object-cover" />
                        ) : (
                          initials
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <label className="cursor-pointer font-medium underline" style={{ color: 'var(--accent)' }}>
                          {avatarUrl ? 'Replace photo' : 'Upload photo'}
                          <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                        </label>
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl('')}
                            className="underline"
                            style={{ color: 'var(--muted)' }}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-fullname" className="mb-1 block text-xs font-medium">
                        Full name
                      </label>
                      <input
                        id="reg-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-email" className="mb-1 block text-xs font-medium">
                        Email address
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-username" className="mb-1 block text-xs font-medium">
                        Username
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        required
                        value={username}
                        onChange={(e) => {
                          setUsernameStatus(null);
                          setUsername(e.target.value);
                        }}
                        placeholder="Choose a unique username"
                        className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                        style={inputStyle}
                      />
                      {usernameStatus && (
                        <p
                          className="mt-1 text-xs"
                          style={{
                            color: usernameStatus.available ? 'var(--success)' : 'var(--error)',
                          }}
                        >
                          {usernameStatus.available ? 'Username available' : usernameStatus.reason}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="reg-password" className="mb-1 block text-xs font-medium">
                        Create password
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showRegPw ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 8 characters"
                          className="w-full rounded-xl border px-3.5 py-2 pr-14 text-sm outline-none"
                          style={inputStyle}
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPw((v) => !v)}
                          className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium"
                          style={{ color: 'var(--muted)' }}
                        >
                          {showRegPw ? 'Hide' : 'Show'}
                        </button>
                      </div>
                      {strength.label && (
                        <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                          Strength: {strength.label}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="reg-confirm" className="mb-1 block text-xs font-medium">
                        Confirm password
                      </label>
                      <input
                        id="reg-confirm"
                        type={showRegPw ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>

                    {formError && (
                      <p className="text-xs font-medium" style={{ color: 'var(--error)' }} role="alert">
                        {formError}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const errText = validateStep1();
                        if (errText) {
                          setFormError(errText);
                          return;
                        }
                        setFormError('');
                        setRegStep(2);
                      }}
                      className="h-[44px] w-full rounded-xl text-sm font-semibold"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }}
                    >
                      Continue to profile details
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleCreateAccount} className="signup-fields profile-fields">
                    <div>
                      <label htmlFor="reg-role" className="mb-1 block text-xs font-medium">
                        Professional role (optional)
                      </label>
                      <select
                        id="reg-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                        style={inputStyle}
                      >
                        <option value="">Select a role</option>
                        {ROLE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="reg-exp" className="mb-1 block text-xs font-medium">
                          Experience level
                        </label>
                        <select
                          id="reg-exp"
                          value={experience}
                          onChange={(e) => setExperience(e.target.value)}
                          className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                          style={inputStyle}
                        >
                          <option value="">Select level</option>
                          {EXPERIENCE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="reg-pref" className="mb-1 block text-xs font-medium">
                          Working preference
                        </label>
                        <select
                          id="reg-pref"
                          value={preference}
                          onChange={(e) => setPreference(e.target.value)}
                          className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                          style={inputStyle}
                        >
                          <option value="">Select style</option>
                          {PREFERENCE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-skills" className="mb-1 block text-xs font-medium">
                        Skills and technologies
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="reg-skills"
                          type="text"
                          value={skillInput}
                          onChange={(e) => setSkillInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addSkill(skillInput);
                            }
                          }}
                          placeholder="Type a skill and press Enter"
                          className="flex-1 rounded-xl border px-3.5 py-2 text-sm outline-none"
                          style={inputStyle}
                        />
                        <button
                          type="button"
                          onClick={() => addSkill(skillInput)}
                          className="rounded-xl border px-3 text-xs font-medium"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          Add
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {SUGGESTED_SKILLS.map((tag) => {
                          const selected = skills.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() =>
                                selected
                                  ? setSkills((prev) => prev.filter((s) => s !== tag))
                                  : addSkill(tag)
                              }
                              className="rounded-lg border px-2 py-1 text-xs"
                              style={{
                                borderColor: selected ? 'var(--accent)' : 'var(--border)',
                                backgroundColor: selected ? 'var(--surface-2)' : 'transparent',
                                color: selected ? 'var(--accent)' : 'var(--muted)',
                              }}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <label htmlFor="reg-bio" className="font-medium">
                          Short professional bio (optional)
                        </label>
                        <span style={{ color: 'var(--muted)' }}>{bio.length}/200</span>
                      </div>
                      <textarea
                        id="reg-bio"
                        rows={2}
                        maxLength={200}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="What do you build most often?"
                        className="w-full rounded-xl border p-3 text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>

                    {formError && (
                      <p className="text-xs font-medium" style={{ color: 'var(--error)' }} role="alert">
                        {formError}
                      </p>
                    )}

                    <div className="profile-actions flex items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setRegStep(1)}
                        className="text-xs font-medium underline"
                        style={{ color: 'var(--muted)' }}
                      >
                        Back
                      </button>
                      <AnimatedActionButton type="submit" onClick={handleCreateAccount}>
                        Create account
                      </AnimatedActionButton>
                    </div>
                  </form>
                )}
              </div>
            )}

            <div className="auth-action mt-5 border-t pt-5" style={{ borderColor: 'var(--border)' }}>
              <AnimatedActionButton
                type="button"
                variant="secondary"
                duration={450}
                successHold={300}
                ariaLabel="Continue as guest"
                onClick={handleGuest}
                className="w-full"
              >
                Continue as guest
              </AnimatedActionButton>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

