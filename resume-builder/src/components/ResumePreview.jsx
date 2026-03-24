function splitList(items) {
  const safeItems = (items || []).filter(Boolean);
  const midpoint = Math.ceil(safeItems.length / 2);
  return [safeItems.slice(0, midpoint), safeItems.slice(midpoint)];
}

function formatMonth(value) {
  if (!value) {
    return "";
  }

  const [year, month] = String(value).split("-");
  if (!year || !month) {
    return value;
  }

  const date = new Date(Number(year), Number(month) - 1, 1);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(date);
}

function SectionTitle({ children }) {
  return <h3 className="preview-section-title">{children}</h3>;
}

function ExperienceSection({ items }) {
  if (!items.length) {
    return null;
  }

  return (
    <section className="preview-section">
      <SectionTitle>Experience</SectionTitle>
      {items.map((item) => (
        <article key={item.id} className="preview-entry">
          <header>
            <h4>{item.role || "Role"} </h4>
            <span>{item.company || "Company"}</span>
          </header>
          <p className="meta-line">
            {[item.location, formatMonth(item.startDate), formatMonth(item.endDate || "Present")]
              .filter(Boolean)
              .join(" | ")}
          </p>
          {item.description && <p>{item.description}</p>}
        </article>
      ))}
    </section>
  );
}

function EducationSection({ items }) {
  if (!items.length) {
    return null;
  }

  return (
    <section className="preview-section">
      <SectionTitle>Education</SectionTitle>
      {items.map((item) => (
        <article key={item.id} className="preview-entry">
          <header>
            <h4>{item.degree || "Degree"} </h4>
            <span>{item.institution || "Institution"}</span>
          </header>
          <p className="meta-line">
            {[item.location, formatMonth(item.startDate), formatMonth(item.endDate)].filter(Boolean).join(" | ")}
          </p>
          {item.description && <p>{item.description}</p>}
        </article>
      ))}
    </section>
  );
}

function ProjectsSection({ items }) {
  if (!items.length) {
    return null;
  }

  return (
    <section className="preview-section">
      <SectionTitle>Projects</SectionTitle>
      {items.map((item) => (
        <article key={item.id} className="preview-entry">
          <header>
            <h4>{item.name || "Project Name"} </h4>
            {item.link && (
              <a href={item.link} target="_blank" rel="noreferrer">
                {item.link}
              </a>
            )}
          </header>
          {item.techStack && <p className="meta-line">Tech: {item.techStack}</p>}
          {item.description && <p>{item.description}</p>}
        </article>
      ))}
    </section>
  );
}

export default function ResumePreview({ resume }) {
  const [experiencePageOne, experiencePageTwo] = splitList(resume.experience);
  const [projectsPageTwo, projectsPageThree] = splitList(resume.projects);
  const [educationPageTwo, educationPageThree] = splitList(resume.education);

  const showThirdPage = projectsPageThree.length > 0 || educationPageThree.length > 0;

  return (
    <section className="preview-wrapper">
      <h2>Live Resume Preview</h2>
      <div className="preview-container">
        <article className="resume-page">
          <header className="preview-header">
            <h1>{resume.basics.fullName || "Your Name"}</h1>
            <p>{resume.basics.title || "Professional Title"}</p>
            <p>
              {[resume.basics.email, resume.basics.phone, resume.basics.location].filter(Boolean).join(" | ")}
            </p>
            <p>
              {[resume.basics.linkedin, resume.basics.website].filter(Boolean).join(" | ")}
            </p>
          </header>

          <section className="preview-section">
            <SectionTitle>Professional Summary</SectionTitle>
            <p>{resume.summary || "Summary will appear here as you type."}</p>
          </section>

          {resume.skills.length > 0 && (
            <section className="preview-section">
              <SectionTitle>Skills</SectionTitle>
              <p>{resume.skills.join(" | ")}</p>
            </section>
          )}

          <ExperienceSection items={experiencePageOne} />
        </article>

        <article className="resume-page">
          <ExperienceSection items={experiencePageTwo} />
          <ProjectsSection items={projectsPageTwo} />
          <EducationSection items={educationPageTwo} />
        </article>

        {showThirdPage && (
          <article className="resume-page">
            <ProjectsSection items={projectsPageThree} />
            <EducationSection items={educationPageThree} />
          </article>
        )}
      </div>
    </section>
  );
}
