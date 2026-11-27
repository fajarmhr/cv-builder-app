import type { ResumeData, TemplateConfig } from "@/types/resume";

/** Résumé output palette aligned with the app theme (navy ink / clay accent). */
export const SAMPLE_CONFIG: TemplateConfig = {
  primaryColor: "#1b2230",
  accentColor: "#a3585c",
  fontFamily: "source-sans-3",
  headerFontFamily: "merriweather",
  fontSize: "medium",
  lineSpacing: "normal",
};

/** Fictional résumé used to show how templates look with a full set of sections. */
export const SAMPLE_RESUME: ResumeData = {
  id: "preview",
  title: "Preview",
  templateId: "ats-001",
  templateConfig: SAMPLE_CONFIG,
  uploadedFile: null,
  personalInfo: {
    name: "Maya Santoso",
    title: "Product Designer",
    email: "maya.santoso@example.com",
    phone: "",
    address: "Bandung, Indonesia",
    linkedin: "",
    website: "portfolio.example.com",
    photoUrl: "",
  },
  summary:
    "Product designer focused on public services and transport. I turn field research into clear digital tools for people navigating unfamiliar systems.",
  workExperience: [
    {
      id: "w1",
      company: "Harbourline Studio",
      positions: [
        {
          id: "w1p1",
          title: "Senior Product Designer",
          startDate: "2022-03",
          endDate: "",
          isCurrent: true,
          description: "",
          bullets: [
            "Redesigned a ferry booking flow after observing how passengers planned transfers at three terminals.",
            "Built a shared set of accessible form components with engineering and operations teams.",
          ],
        },
      ],
    },
    {
      id: "w2",
      company: "Sela Civic Lab",
      positions: [
        {
          id: "w2p1",
          title: "Interaction Designer",
          startDate: "2018-06",
          endDate: "2022-02",
          isCurrent: false,
          description: "",
          bullets: [
            "Prototyped a multilingual service directory and tested it with library staff and first-time visitors.",
          ],
        },
      ],
    },
  ],
  education: [
    {
      id: "e1",
      institution: "Bandung Institute of Technology",
      degree: "Bachelor of Design",
      fieldOfStudy: "Visual Communication Design",
      startDate: "2014-09",
      endDate: "2018-05",
      gpa: "3.8",
    },
  ],
  skills: [
    { id: "s1", name: "User research", level: "" },
    { id: "s2", name: "Interaction design", level: "" },
    { id: "s3", name: "Accessible prototyping", level: "" },
    { id: "s4", name: "Design systems", level: "" },
  ],
  certifications: [],
  languages: [
    { id: "l1", language: "Indonesian", proficiency: "Native" },
    { id: "l2", language: "English", proficiency: "Professional" },
  ],
  projects: [
    {
      id: "p1",
      name: "Station access guide",
      description: "Designed a route guide that shows step-free entrances, lifts, and transfer times before passengers travel.",
      url: "",
      technologies: ["Figma", "HTML", "CSS"],
      startDate: "2022-01",
      endDate: "2022-08",
    },
  ],
  awards: [],
  references: [],
  customSections: [],
  sectionOrder: [
    "personalInfo",
    "summary",
    "workExperience",
    "education",
    "skills",
    "projects",
    "languages",
  ],
  hiddenSections: [],
  createdAt: "2024-03-12T00:00:00.000Z",
  updatedAt: "2024-03-12T00:00:00.000Z",
};
