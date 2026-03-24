import { useMemo, useState } from "react";
import { buildResumeText, getResumeAnalytics, getResumeLengthStatus } from "../utils/analytics";

const ACRONYM_MAP = {
  ai: "AI",
  api: "API",
  aws: "AWS",
  ci: "CI",
  cd: "CD",
  css: "CSS",
  gcp: "GCP",
  html: "HTML",
  js: "JS",
  ml: "ML",
  sql: "SQL",
  ui: "UI",
  ux: "UX",
};

const createEntryId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const createExperience = () => ({
  id: createEntryId(),
  role: "",
  company: "",
  location: "",
  startDate: "",
  endDate: "",
  description: "",
});

const createEducation = () => ({
  id: createEntryId(),
  degree: "",
  institution: "",
  location: "",
  startDate: "",
  endDate: "",
  description: "",
});

const createProject = () => ({
  id: createEntryId(),
  name: "",
  link: "",
  description: "",
  techStack: "",
});

const makeResumeId = () => {
  const year = new Date().getFullYear();
  const serial = Math.floor(Math.random() * 9000 + 1000);
  return `RES-${year}-${serial}`;
};

const initialResume = {
  basics: {
    fullName: "",
    title: "",
    dob: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    website: "",
  },
  summary: "",
  skills: [""],
  experience: [createExperience()],
  education: [createEducation()],
  projects: [createProject()],
};

function toTitleCase(value) {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const lowered = word.toLowerCase();
      if (ACRONYM_MAP[lowered]) {
        return ACRONYM_MAP[lowered];
      }
      return lowered[0].toUpperCase() + lowered.slice(1);
    })
    .join(" ");
}

function hasSectionValue(entry) {
  return Object.values(entry).some(
    (value) => typeof value === "string" && value.trim().length > 0,
  );
}

export default function useResume() {
  const [resumeId] = useState(makeResumeId);
  const [resume, setResume] = useState(initialResume);
  const [lastEdited, setLastEdited] = useState(new Date());

  const markEdited = () => setLastEdited(new Date());

  const updateBasicField = (field, value) => {
    setResume((prev) => ({
      ...prev,
      basics: {
        ...prev.basics,
        [field]: value,
      },
    }));
    markEdited();
  };

  const updateSummary = (value) => {
    setResume((prev) => ({
      ...prev,
      summary: value,
    }));
    markEdited();
  };

  const updateSkill = (index, value) => {
    setResume((prev) => {
      const nextSkills = [...prev.skills];
      nextSkills[index] = value;
      return {
        ...prev,
        skills: nextSkills,
      };
    });
    markEdited();
  };

  const applySkillSuggestion = (index) => {
    setResume((prev) => {
      const nextSkills = [...prev.skills];
      nextSkills[index] = toTitleCase(nextSkills[index] ?? "");
      return {
        ...prev,
        skills: nextSkills,
      };
    });
    markEdited();
  };

  const addSkill = () => {
    setResume((prev) => ({
      ...prev,
      skills: [...prev.skills, ""],
    }));
    markEdited();
  };

  const removeSkill = (index) => {
    setResume((prev) => {
      if (prev.skills.length === 1) {
        return prev;
      }

      return {
        ...prev,
        skills: prev.skills.filter((_, itemIndex) => itemIndex !== index),
      };
    });
    markEdited();
  };

  const addEntry = (section) => {
    setResume((prev) => {
      const factories = {
        experience: createExperience,
        education: createEducation,
        projects: createProject,
      };

      return {
        ...prev,
        [section]: [...prev[section], factories[section]()],
      };
    });
    markEdited();
  };

  const removeEntry = (section, id) => {
    setResume((prev) => {
      if (prev[section].length === 1) {
        return prev;
      }

      return {
        ...prev,
        [section]: prev[section].filter((entry) => entry.id !== id),
      };
    });
    markEdited();
  };

  const updateEntry = (section, id, field, value) => {
    setResume((prev) => ({
      ...prev,
      [section]: prev[section].map((entry) =>
        entry.id === id
          ? {
              ...entry,
              [field]: value,
            }
          : entry,
      ),
    }));
    markEdited();
  };

  const duplicateSkills = useMemo(() => {
    const tracker = new Map();

    resume.skills.forEach((skill) => {
      const normalized = skill.trim().toLowerCase();
      if (!normalized) {
        return;
      }

      if (!tracker.has(normalized)) {
        tracker.set(normalized, {
          label: toTitleCase(skill),
          count: 1,
        });
      } else {
        tracker.get(normalized).count += 1;
      }
    });

    return Array.from(tracker.values())
      .filter((item) => item.count > 1)
      .map((item) => item.label);
  }, [resume.skills]);

  const capitalizationSuggestions = useMemo(() => {
    const suggestions = {};

    resume.skills.forEach((skill, index) => {
      const trimmed = skill.trim();
      if (!trimmed) {
        return;
      }

      const suggested = toTitleCase(trimmed);
      if (suggested !== trimmed) {
        suggestions[index] = suggested;
      }
    });

    return suggestions;
  }, [resume.skills]);

  const cleanResume = useMemo(
    () => ({
      ...resume,
      skills: resume.skills.filter((skill) => skill.trim().length > 0),
      experience: resume.experience.filter(hasSectionValue),
      education: resume.education.filter(hasSectionValue),
      projects: resume.projects.filter(hasSectionValue),
    }),
    [resume],
  );

  const analytics = useMemo(() => getResumeAnalytics(buildResumeText(cleanResume)), [cleanResume]);
  const lengthStatus = useMemo(() => getResumeLengthStatus(analytics.words), [analytics.words]);

  return {
    resumeId,
    resume,
    cleanResume,
    lastEdited,
    analytics,
    lengthStatus,
    duplicateSkills,
    capitalizationSuggestions,
    updateBasicField,
    updateSummary,
    updateSkill,
    applySkillSuggestion,
    addSkill,
    removeSkill,
    addEntry,
    removeEntry,
    updateEntry,
  };
}
