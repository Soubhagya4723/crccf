function normalise(value) {
  return value.trim().toLowerCase();
}

export default function SkillsInput({
  skills,
  duplicateSkills,
  capitalizationSuggestions,
  onSkillChange,
  onAddSkill,
  onRemoveSkill,
  onApplySuggestion,
  disabled,
}) {
  const duplicateSet = new Set(duplicateSkills.map(normalise));

  return (
    <section className="form-section">
      <div className="section-header">
        <h3>Skills</h3>
        <button type="button" className="secondary-btn" onClick={onAddSkill} disabled={disabled}>
          Add Skill
        </button>
      </div>

      {skills.map((skill, index) => {
        const suggestion = capitalizationSuggestions[index];
        const isDuplicate = duplicateSet.has(normalise(skill));

        return (
          <div key={`skill-${index}`} className={`inline-row ${isDuplicate ? "duplicate" : ""}`}>
            <input
              type="text"
              value={skill}
              placeholder="e.g. Java, React, Spring Boot"
              onChange={(event) => onSkillChange(index, event.target.value)}
              disabled={disabled}
            />
            {suggestion && (
              <button
                type="button"
                className="ghost-btn"
                onClick={() => onApplySuggestion(index)}
                disabled={disabled}
              >
                Use: {suggestion}
              </button>
            )}
            <button
              type="button"
              className="remove-btn"
              onClick={() => onRemoveSkill(index)}
              disabled={disabled || skills.length === 1}
            >
              Remove
            </button>
          </div>
        );
      })}
    </section>
  );
}
