import { useId, useState } from 'react';
import { mergeSkills, suggestedSkills } from '../services/skills';

export default function SkillPicker({ role, skills, onChange, input, onInput }) {
  const id = useId();
  const [notice, setNotice] = useState('');
  const suggestions = suggestedSkills(role, skills);

  function add(value, typed = false) {
    const next = mergeSkills(skills, value);
    if (next.length > 60 || next.some(skill => skill.length > 100)) {
      setNotice('Use up to 60 skills, with 100 characters per skill.');
      return;
    }
    const added = next.slice(skills.length);
    if (added.length) onChange(next);
    setNotice(added.length ? '' : 'Already added.');
    if (typed || value.toLowerCase() === input.trim().toLowerCase()) onInput('');
  }

  return (
    <div className="skill-picker">
      <label htmlFor={id}>Skills and technologies</label>
      <div className="skill-input">
        <input id={id} type="text" autoComplete="off" value={input}
          onChange={event => { onInput(event.target.value); setNotice(''); }}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (input.trim()) add(input, true);
            }
          }}
          placeholder="Type a skill and press Enter" />
        <button type="button" disabled={!input.trim()} onClick={() => add(input, true)}>Add</button>
      </div>
      <div aria-live="polite" className="skill-selected">
        {skills.map(skill => (
          <button type="button" key={skill} aria-label={'Remove ' + skill}
            onClick={() => { onChange(skills.filter(item => item !== skill)); setNotice(''); }}>
            {skill} <span aria-hidden="true">×</span>
          </button>
        ))}
      </div>
      {notice && <div className="skill-hint" role="status">{notice}</div>}
      {!!suggestions.length && <div className="skill-suggestions" role="group" aria-label="Suggested skills">
        {suggestions.map(skill => <button key={skill} type="button" onClick={() => add(skill)}>
          <span aria-hidden="true">+</span> {skill}
        </button>)}
      </div>}
    </div>
  );
}
