import { useEffect, useRef, useState } from 'react';
import AnimatedActionButton from './AnimatedActionButton';
import { SAMPLE_REQUEST } from '../services/projectService';

export default function NewProjectModal({
  isOpen,
  initialSample = false,
  onClose,
  onSubmitProject,
}) {
  const [title, setTitle] = useState('');
  const [requestText, setRequestText] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [error, setError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const titleInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (initialSample) {
      setTitle(SAMPLE_REQUEST.title);
      setRequestText(SAMPLE_REQUEST.requestText);
      setClientName(SAMPLE_REQUEST.client.name);
      setClientPhone(SAMPLE_REQUEST.client.phone);
      setClientEmail(SAMPLE_REQUEST.client.email);
    }

    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 40);

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        requestClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, initialSample]);

  if (!isOpen) return null;

  const hasDraft = Boolean(
    title.trim() || requestText.trim() || clientName.trim() || clientPhone.trim() || clientEmail.trim()
  );

  const validEmail =
    !clientEmail.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim());
  const canSubmit =
    title.trim().length > 0 &&
    title.trim().length <= 100 &&
    requestText.trim().length >= 5 &&
    requestText.length <= 10000 &&
    validEmail;

  function requestClose() {
    if (hasDraft && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    setError('');
    onClose();
  }

  function discardAndClose() {
    setTitle('');
    setRequestText('');
    setClientName('');
    setClientPhone('');
    setClientEmail('');
    setConfirmDiscard(false);
    setError('');
    onClose();
  }

  async function handleSubmit(e) {
    if (e?.preventDefault) e.preventDefault();
    if (!canSubmit) {
      setError('Enter a project title, client request, and valid email if supplied.');
      return false;
    }
    setError('');
    const ok = await onSubmitProject({
      title: title.trim(),
      requestText,
      client: {
        name: clientName.trim(),
        phone: clientPhone.trim(),
        email: clientEmail.trim(),
      },
    });
    if (ok !== false) {
      setTitle('');
      setRequestText('');
      setClientName('');
      setClientPhone('');
      setClientEmail('');
      setConfirmDiscard(false);
    }
    return ok;
  }

  const inputStyle = {
    backgroundColor: 'var(--bg)',
    borderColor: 'var(--border)',
    color: 'var(--ink)',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[5px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-brief-title"
    >
      <div
        className="w-full max-w-[640px] rounded-2xl border p-6 shadow-xl md:p-8"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="new-brief-title" className="text-xl font-bold tracking-tight">
              New project brief
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
              Paste your client&apos;s original request. Rohaa will help you identify what is clear and what still needs an answer.
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close modal"
            className="rounded-lg px-2 py-1 text-xl leading-none"
            style={{ color: 'var(--muted)' }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="brief-title" className="mb-1.5 block text-xs font-medium">
              Project title
            </label>
            <input
              ref={titleInputRef}
              id="brief-title"
              type="text"
              maxLength={100}
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setConfirmDiscard(false);
              }}
              placeholder="e.g. Restaurant website redesign"
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="brief-request" className="font-medium">
                Client request
              </label>
              <span style={{ color: 'var(--muted)' }}>{requestText.length}/10000</span>
            </div>
            <textarea
              id="brief-request"
              rows={5}
              maxLength={10000}
              required
              value={requestText}
              onChange={(e) => {
                setRequestText(e.target.value);
                setConfirmDiscard(false);
              }}
              placeholder="Paste the original message, email or project description from your client..."
              className="w-full rounded-xl border p-3.5 text-sm leading-relaxed outline-none"
              style={inputStyle}
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span style={{ color: 'var(--muted)' }}>
                Keep the original wording so Rohaa can identify unclear requirements accurately.
              </span>
              <button
                type="button"
                onClick={() => {
                  setTitle(SAMPLE_REQUEST.title);
                  setRequestText(SAMPLE_REQUEST.requestText);
                  setClientName(SAMPLE_REQUEST.client.name);
                  setClientPhone(SAMPLE_REQUEST.client.phone);
                  setClientEmail(SAMPLE_REQUEST.client.email);
                  setConfirmDiscard(false);
                }}
                className="font-medium underline underline-offset-4"
                style={{ color: 'var(--accent)' }}
              >
                Try a sample
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="brief-client-name" className="mb-1.5 block text-xs font-medium">
              Client name (optional)
            </label>
            <input
              id="brief-client-name"
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Client or company name"
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="brief-client-phone" className="mb-1.5 block text-xs font-medium">
                Phone number (optional)
              </label>
              <input
                id="brief-client-phone"
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="+91 98201 44510"
                className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                style={inputStyle}
              />
            </div>
            <div>
              <label htmlFor="brief-client-email" className="mb-1.5 block text-xs font-medium">
                Email address (optional)
              </label>
              <input
                id="brief-client-email"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="client@company.com"
                className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
                style={inputStyle}
              />
            </div>
          </div>

          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Contact details stay stored only for project organisation and are not sent to the AI model.
          </p>

          {error && (
            <p className="text-xs font-medium" style={{ color: 'var(--error)' }} role="alert">
              {error}
            </p>
          )}

          {confirmDiscard && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }}
            >
              <span>Keep your draft for later, or discard it?</span>
              <div className="flex gap-3">
                <button type="button" onClick={onClose} className="font-semibold underline">
                  Keep draft
                </button>
                <button
                  type="button"
                  onClick={discardAndClose}
                  className="font-semibold underline"
                  style={{ color: 'var(--error)' }}
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={requestClose}
              className="rounded-xl border px-4 py-2.5 text-sm font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
            >
                            Cancel
            </button>

            <AnimatedActionButton
              type="submit"
              disabled={!canSubmit}
              onClick={handleSubmit}
            >
              Analyse request
            </AnimatedActionButton>
          </div>
        </form>
      </div>
    </div>
  );
}


