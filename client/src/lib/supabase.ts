// This file would contain Supabase client configuration
// For now, we'll use the API endpoints directly via fetch

export const MENA_COUNTRIES = [
  { value: "UAE", label: "United Arab Emirates" },
  { value: "Saudi Arabia", label: "Saudi Arabia" },
  { value: "Qatar", label: "Qatar" },
  { value: "Kuwait", label: "Kuwait" },
  { value: "Bahrain", label: "Bahrain" },
  { value: "Oman", label: "Oman" },
  { value: "Egypt", label: "Egypt" },
  { value: "Jordan", label: "Jordan" },
  { value: "Lebanon", label: "Lebanon" },
];

export const AEC_SKILLS = [
  "Revit",
  "AutoCAD",
  "3ds Max",
  "SketchUp",
  "Rhino",
  "Lumion",
  "V-Ray",
  "Grasshopper",
  "Dynamo",
  "Civil 3D",
  "Tekla",
  "ArchiCAD",
];

export const CULTURE_QUESTIONS = [
  {
    question: "When starting a new project, I prefer to:",
    options: [
      { text: "Explore innovative solutions and creative approaches", archetype: "innovator" },
      { text: "Collaborate with team members to gather diverse perspectives", archetype: "collaborator" },
      { text: "Analyze requirements thoroughly before proceeding", archetype: "analyst" }
    ]
  },
  {
    question: "In team meetings, I usually:",
    options: [
      { text: "Propose new ideas and challenge conventional thinking", archetype: "innovator" },
      { text: "Focus on building consensus and team harmony", archetype: "collaborator" },
      { text: "Ask detailed questions and review data carefully", archetype: "analyst" }
    ]
  },
  {
    question: "When facing a deadline, I:",
    options: [
      { text: "Find creative shortcuts and efficient solutions", archetype: "innovator" },
      { text: "Coordinate with team members to distribute workload", archetype: "collaborator" },
      { text: "Create a detailed plan and track progress systematically", archetype: "analyst" }
    ]
  },
  {
    question: "My ideal work environment is:",
    options: [
      { text: "Dynamic and flexible with room for experimentation", archetype: "innovator" },
      { text: "Collaborative with open communication and teamwork", archetype: "collaborator" },
      { text: "Structured with clear processes and quality standards", archetype: "analyst" }
    ]
  }
];
