import { useEffect, useRef, useState } from 'react';
import AnimatedActionButton from './AnimatedActionButton';

export default function NewProjectModal({
  isOpen,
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

  const dialogRef = useRef(null);
  const titleInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const dialog = dialogRef.current;
    dialog.showModal();
    titleInputRef.current?.focus();

    return () => {
      dialog.close();
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const hasDraft = Boolean(
    title.trim() || requestText.trim() || clientName.trim() || clientPhone.trim() || clientEmail.trim()
  );

  const validEmail =
    !clientEmail.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim());
  const requestError = requestText.length > 10000
    ? 'Remove ' + (requestText.length - 10000) + (requestText.length === 10001 ? ' character' : ' characters') + ' before analysing.'
    : requestText && requestText.trim().length < 5
      ? 'Enter at least 5 characters.'
      : '';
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
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      aria-labelledby="new-brief-title"
      className="m-auto w-[min(740px,96vw)] max-h-[96dvh] overflow-y-auto rounded-[26px] bg-transparent shadow-2xl backdrop:bg-black/35 backdrop:backdrop-blur-[5px]"
    >
      <div className="stitched p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="new-brief-title" className="font-serif text-3xl font-bold tracking-tight">
              New project brief
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
              Paste the original message to see what’s confirmed and what to ask next.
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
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
              rows={4}
              aria-invalid={Boolean(requestError)}
              aria-describedby="request-hint"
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
            <div id="request-hint" aria-live="polite" className="mt-1 text-xs">
              <span style={{ color: requestError ? 'var(--error)' : 'var(--muted)' }}>
                {requestError || 'Only the request text is sent for analysis.'}
              </span>

            </div>
          </div>

          <fieldset className="grid min-w-0 gap-3 border-t pt-3 sm:grid-cols-3" style={{ borderColor: 'var(--border)' }}>
            <legend className="pr-3 text-sm font-semibold">Client details (optional)</legend>
            {[
              ['name', 'Name', 'text', 'Client or company', clientName, setClientName],
              ['phone', 'Phone', 'tel', '+91 98765 43210', clientPhone, setClientPhone],
              ['email', 'Email', 'email', 'name@company.com', clientEmail, setClientEmail],
            ].map(([key, label, type, placeholder, value, update]) => (
              <label key={key} className="min-w-0 text-xs font-medium">
                {label}
                <input
                  id={'brief-client-' + key}
                  type={type}
                  value={value}
                  onChange={(e) => update(e.target.value)}
                  placeholder={placeholder}
                  aria-invalid={key === 'email' && !validEmail}
                  className="mt-1.5 block w-full rounded-xl border px-3 py-2.5 text-sm font-normal"
                  style={inputStyle}
                />
              </label>
            ))}
          </fieldset>
          {!validEmail && (
            <p className="text-xs" style={{ color: 'var(--error)' }} role="alert">
              Enter a valid email address or leave it blank.
            </p>
          )}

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
              <span>Keep this draft until you leave the workspace?</span>
              <div className="flex gap-3">
                <button type="button" onClick={() => { setConfirmDiscard(false); onClose(); }} className="font-semibold underline">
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

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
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
    </dialog>
  );
}

