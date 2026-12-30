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
      setUsernameStatus(null);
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
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
    >
      <header
        className="w-full border-b px-6 py-4 md:px-10"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <RohaaLogo />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>

      <main className="grid flex-1 grid-cols-1 lg:grid-cols-12">
        <section
          className="flex items-center px-8 py-14 lg:col-span-5 lg:px-14"
          style={{ backgroundColor: 'var(--surface-2)' }}
        >
          <div className="max-w-md space-y-4">
            <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">
              Great projects start with a{' '}
              <span style={{ color: 'var(--accent)' }}>clear understanding</span>.
            </h1>
            <p className="text-base leading-relaxed" style={{ color: 'var(--muted)' }}>
              Turn client conversations into clear, actionable project briefs.
            </p>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-12 lg:col-span-7">
          <div
            className="w-full max-w-[440px] rounded-2xl border p-8 shadow-sm transition-all duration-300"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <h2 className="text-2xl font-bold tracking-tight">Welcome to Rohaa</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
              Your workspace for clearer client requirements.
            </p>

            <div
              className="relative mt-6 grid grid-cols-2 rounded-xl border p-1"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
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
                onClick={() => {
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
                  <h3 className="text-base font-semibold">Welcome back</h3>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>
                    Sign in to continue to your workspace.
                  </p>
                </div>

                <div>
                  <label htmlFor="login-username" className="mb-1.5 block text-xs font-medium">
                    Username
                  </label>
                                    <div className="relative">
                    <input
                      id="login-password"
                      type={showLoginPw ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border px-3.5 py-2.5 pr-14 text-sm outline-none"
                      style={inputStyle}
                    />
                    <button
                      type="button"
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

                <div className="pt-1">
                  <AnimatedActionButton type="submit" onClick={handleSignIn} className="w-full">
                    Sign in
                  </AnimatedActionButton>
                </div>

                <div className="text-center text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setFormError('');
                    }}
                    className="font-medium underline underline-offset-4"
                    style={{ color: 'var(--muted)' }}
                  >
                    Create an account
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold">Create your workspace</h3>
                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                      Tell us a little about yourself to get started.
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium" style={{ color: 'var(--muted)' }}>
                    Step {regStep} of 2
                  </span>
                </div>

                {regStep === 1 ? (
                  <div className="space-y-3.5">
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
                        onChange={(e) => setUsername(e.target.value)}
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
                  <form onSubmit={handleCreateAccount} className="space-y-3.5">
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

                    <div className="flex items-center justify-between gap-3 pt-1">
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

            <div className="mt-6 border-t pt-5" style={{ borderColor: 'var(--border)' }}>
              <AnimatedActionButton
                type="button"
                variant="secondary"
                duration={450}
                successHold={300}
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

