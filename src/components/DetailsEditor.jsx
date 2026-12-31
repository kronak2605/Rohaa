import SkillPicker from './SkillPicker';
import { roles, mergeSkills } from '../services/skills';
import { useEffect, useRef, useState } from 'react';

export default function DetailsEditor({ profile, project, onSave, onClose }) {
  const dialog = useRef(null);
  const [name, setName] = useState(profile?.fullName || project?.title || '');
  const [role, setRole] = useState(profile?.role || '');
  const [skills, setSkills] = useState(() => mergeSkills([], (profile?.skills || []).join(',')));
  const [skillInput, setSkillInput] = useState('');
  const [bio, setBio] = useState(profile?.bio || '');
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  async function save(event) {
    event.preventDefault();
    if (!name.trim()) return;
    const form = new FormData(event.currentTarget);
    const value = key => form.get(key).trim();
    if (profile) {
      setSaving(true);
      try {
        await onSave({
          fullName: name.trim(), role: role.trim(), bio: bio.trim(),
          experience: value('experience'), preference: value('preference'),
          skills: mergeSkills(skills, skillInput),
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setSaving(false);
      }
    } else {
      onSave({ title: name.trim(), client: {
        ...project.client, name: value('client'), phone: value('phone'), email: value('email'),
      } });
    }
  }

  function field(key, label, initial, placeholder, type = 'text') {
    return <label>{label}
      <input name={key} type={type} defaultValue={initial || ''} placeholder={placeholder} />
    </label>;
  }

  return (
    <dialog className="details-editor" ref={dialog} aria-labelledby="editor-heading" onCancel={onClose}>
      <form onSubmit={save}>
        <div className="editor-head">
          {profile && <div className="editor-avatar">{profile.avatarUrl
            ? <img src={profile.avatarUrl} alt="" /> : initials || 'R'}</div>}
          <div>
            <h2 id="editor-heading">{profile ? 'Edit profile' : 'Edit project'}</h2>
            <p>{profile ? (profile.isGuest ? 'Guest workspace' : '@' + profile.username)
              : 'Your messages and analysis will stay unchanged.'}</p>
          </div>
          <button type="button" aria-label="Close editor" onClick={onClose}>×</button>
        </div>
        <div className="editor-fields">
          <label>{profile ? 'Full name' : 'Project title'}
            <input required value={name} maxLength={100} onChange={event => setName(event.target.value)} />
          </label>
          {profile ? <>
            <label>Role
              <input list="profile-roles" value={role} onChange={event => setRole(event.target.value)} />
              <datalist id="profile-roles">{roles.map(label => <option key={label} value={label} />)}</datalist>
            </label>
            {field('experience', 'Experience', profile.experience, '3–5 years')}
            {field('preference', 'Working preference', profile.preference, 'Remote')}
            <div className="wide">
              <SkillPicker role={role} skills={skills} onChange={setSkills}
                input={skillInput} onInput={setSkillInput} />
            </div>
            <label className="wide">About you
              <textarea value={bio} onChange={event => setBio(event.target.value)} rows={3}
                placeholder="What do you build, and who do you build it for?" />
            </label>
          </> : <>
            {field('client', 'Client or company', project.client?.name, 'Client name')}
            {field('phone', 'Phone', project.client?.phone, 'Contact number', 'tel')}
            {field('email', 'Email', project.client?.email, 'name@company.com', 'email')}
          </>}
        </div>
        {error && <p role="alert" style={{color:'var(--error)'}}>{error}</p>}
        <div className="editor-actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" disabled={!name.trim() || saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </dialog>
  );
}
