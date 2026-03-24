import SkillsInput from "./SkillsInput";

function DynamicExperience({ items, onChange, onAdd, onRemove, disabled }) {
  return (
    <section className="form-section">
      <div className="section-header">
        <h3>Experience</h3>
        <button type="button" className="secondary-btn" onClick={onAdd} disabled={disabled}>
          Add Experience
        </button>
      </div>

      {items.map((item) => (
        <article className="entry-card" key={item.id}>
          <div className="grid-two">
            <label>
              Role
              <input
                type="text"
                value={item.role}
                onChange={(event) => onChange(item.id, "role", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label>
              Company
              <input
                type="text"
                value={item.company}
                onChange={(event) => onChange(item.id, "company", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label>
              Start Date
              <input
                type="month"
                value={item.startDate}
                onChange={(event) => onChange(item.id, "startDate", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label>
              End Date
              <input
                type="month"
                value={item.endDate}
                onChange={(event) => onChange(item.id, "endDate", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label className="full-width">
              Location
              <input
                type="text"
                value={item.location}
                onChange={(event) => onChange(item.id, "location", event.target.value)}
                disabled={disabled}
              />
            </label>
          </div>
          <label>
            Description
            <textarea
              rows={4}
              value={item.description}
              onChange={(event) => onChange(item.id, "description", event.target.value)}
              disabled={disabled}
            />
          </label>
          <button
            type="button"
            className="remove-btn"
            onClick={() => onRemove(item.id)}
            disabled={disabled || items.length === 1}
          >
            Remove Experience
          </button>
        </article>
      ))}
    </section>
  );
}

function DynamicEducation({ items, onChange, onAdd, onRemove, disabled }) {
  return (
    <section className="form-section">
      <div className="section-header">
        <h3>Education</h3>
        <button type="button" className="secondary-btn" onClick={onAdd} disabled={disabled}>
          Add Education
        </button>
      </div>

      {items.map((item) => (
        <article className="entry-card" key={item.id}>
          <div className="grid-two">
            <label>
              Degree
              <input
                type="text"
                value={item.degree}
                onChange={(event) => onChange(item.id, "degree", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label>
              Institution
              <input
                type="text"
                value={item.institution}
                onChange={(event) => onChange(item.id, "institution", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label>
              Start Date
              <input
                type="month"
                value={item.startDate}
                onChange={(event) => onChange(item.id, "startDate", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label>
              End Date
              <input
                type="month"
                value={item.endDate}
                onChange={(event) => onChange(item.id, "endDate", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label className="full-width">
              Location
              <input
                type="text"
                value={item.location}
                onChange={(event) => onChange(item.id, "location", event.target.value)}
                disabled={disabled}
              />
            </label>
          </div>
          <label>
            Description
            <textarea
              rows={3}
              value={item.description}
              onChange={(event) => onChange(item.id, "description", event.target.value)}
              disabled={disabled}
            />
          </label>
          <button
            type="button"
            className="remove-btn"
            onClick={() => onRemove(item.id)}
            disabled={disabled || items.length === 1}
          >
            Remove Education
          </button>
        </article>
      ))}
    </section>
  );
}

function DynamicProjects({ items, onChange, onAdd, onRemove, disabled }) {
  return (
    <section className="form-section">
      <div className="section-header">
        <h3>Projects</h3>
        <button type="button" className="secondary-btn" onClick={onAdd} disabled={disabled}>
          Add Project
        </button>
      </div>

      {items.map((item) => (
        <article className="entry-card" key={item.id}>
          <div className="grid-two">
            <label>
              Project Name
              <input
                type="text"
                value={item.name}
                onChange={(event) => onChange(item.id, "name", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label>
              Project Link
              <input
                type="url"
                value={item.link}
                onChange={(event) => onChange(item.id, "link", event.target.value)}
                disabled={disabled}
              />
            </label>
            <label className="full-width">
              Tech Stack
              <input
                type="text"
                value={item.techStack}
                onChange={(event) => onChange(item.id, "techStack", event.target.value)}
                disabled={disabled}
              />
            </label>
          </div>
          <label>
            Description
            <textarea
              rows={4}
              value={item.description}
              onChange={(event) => onChange(item.id, "description", event.target.value)}
              disabled={disabled}
            />
          </label>
          <button
            type="button"
            className="remove-btn"
            onClick={() => onRemove(item.id)}
            disabled={disabled || items.length === 1}
          >
            Remove Project
          </button>
        </article>
      ))}
    </section>
  );
}

export default function ResumeForm({
  resume,
  onBasicFieldChange,
  onSummaryChange,
  onExperienceChange,
  onEducationChange,
  onProjectChange,
  onAddEntry,
  onRemoveEntry,
  duplicateSkills,
  capitalizationSuggestions,
  onSkillChange,
  onAddSkill,
  onRemoveSkill,
  onApplySkillSuggestion,
  disabled,
}) {
  return (
    <form className="panel-card form-panel" onSubmit={(event) => event.preventDefault()}>
      <h2>Resume Builder Form</h2>

      <section className="form-section">
        <h3>Basic Details</h3>
        <div className="grid-two">
          <label>
            Full Name
            <input
              type="text"
              value={resume.basics.fullName}
              onChange={(event) => onBasicFieldChange("fullName", event.target.value)}
              disabled={disabled}
              required
            />
          </label>
          <label>
            Professional Title
            <input
              type="text"
              value={resume.basics.title}
              onChange={(event) => onBasicFieldChange("title", event.target.value)}
              disabled={disabled}
              required
            />
          </label>
          <label>
            Date of Birth
            <input
              type="date"
              value={resume.basics.dob}
              onChange={(event) => onBasicFieldChange("dob", event.target.value)}
              disabled={disabled}
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={resume.basics.email}
              onChange={(event) => onBasicFieldChange("email", event.target.value)}
              disabled={disabled}
              required
            />
          </label>
          <label>
            Phone
            <input
              type="tel"
              value={resume.basics.phone}
              onChange={(event) => onBasicFieldChange("phone", event.target.value)}
              disabled={disabled}
            />
          </label>
          <label>
            Location
            <input
              type="text"
              value={resume.basics.location}
              onChange={(event) => onBasicFieldChange("location", event.target.value)}
              disabled={disabled}
            />
          </label>
          <label>
            LinkedIn
            <input
              type="url"
              value={resume.basics.linkedin}
              onChange={(event) => onBasicFieldChange("linkedin", event.target.value)}
              disabled={disabled}
            />
          </label>
          <label>
            Website
            <input
              type="url"
              value={resume.basics.website}
              onChange={(event) => onBasicFieldChange("website", event.target.value)}
              disabled={disabled}
            />
          </label>
        </div>
      </section>

      <section className="form-section">
        <h3>Professional Summary</h3>
        <label>
          Summary
          <textarea
            rows={6}
            value={resume.summary}
            onChange={(event) => onSummaryChange(event.target.value)}
            disabled={disabled}
            placeholder="Write a concise summary of your experience and impact."
          />
        </label>
      </section>

      <SkillsInput
        skills={resume.skills}
        duplicateSkills={duplicateSkills}
        capitalizationSuggestions={capitalizationSuggestions}
        onSkillChange={onSkillChange}
        onAddSkill={onAddSkill}
        onRemoveSkill={onRemoveSkill}
        onApplySuggestion={onApplySkillSuggestion}
        disabled={disabled}
      />

      <DynamicExperience
        items={resume.experience}
        onChange={(id, field, value) => onExperienceChange(id, field, value)}
        onAdd={() => onAddEntry("experience")}
        onRemove={(id) => onRemoveEntry("experience", id)}
        disabled={disabled}
      />

      <DynamicEducation
        items={resume.education}
        onChange={(id, field, value) => onEducationChange(id, field, value)}
        onAdd={() => onAddEntry("education")}
        onRemove={(id) => onRemoveEntry("education", id)}
        disabled={disabled}
      />

      <DynamicProjects
        items={resume.projects}
        onChange={(id, field, value) => onProjectChange(id, field, value)}
        onAdd={() => onAddEntry("projects")}
        onRemove={(id) => onRemoveEntry("projects", id)}
        disabled={disabled}
      />
    </form>
  );
}
