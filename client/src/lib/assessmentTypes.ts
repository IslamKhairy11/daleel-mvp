export interface AssessmentType {
  id: string;
  name: string;
  shortName: string;
  description: string;
  duration: number; // in minutes
  disciplines: string[]; // which disciplines can take this assessment
  level: "L1" | "L2" | "L3";
  fileTypes: string[]; // accepted file extensions
  maxFileSize: number; // in MB
  icon: string; // lucide icon name
  instructions: string[];
  category: "software" | "coordination" | "design" | "management";
}

export const ASSESSMENT_TYPES: AssessmentType[] = [
  {
    id: "revit_L1",
    name: "Revit: Practical Modelling L1",
    shortName: "Revit L1",
    description: "Basic Revit modeling skills including walls, floors, doors, and windows",
    duration: 90,
    disciplines: ["mechanical", "electrical", "architectural", "structural"],
    level: "L1",
    fileTypes: [".rvt", ".rfa"],
    maxFileSize: 50,
    icon: "Box",
    instructions: [
      "Download the provided project files",
      "Complete the modeling tasks as specified",
      "Upload your completed Revit file before time expires",
      "Ensure all family components are properly placed and constrained"
    ],
    category: "software"
  },
  {
    id: "revit_L2",
    name: "Revit: Advanced Modelling L2",
    shortName: "Revit L2",
    description: "Advanced Revit skills including families, schedules, and complex geometry",
    duration: 120,
    disciplines: ["mechanical", "electrical", "architectural", "structural"],
    level: "L2",
    fileTypes: [".rvt", ".rfa"],
    maxFileSize: 100,
    icon: "Box",
    instructions: [
      "Download the provided project files with existing model",
      "Create custom parametric families as specified",
      "Generate schedules and quantity takeoffs",
      "Upload all completed files before time expires"
    ],
    category: "software"
  },
  {
    id: "autocad_L1",
    name: "AutoCAD: 2D Drafting L1",
    shortName: "AutoCAD L1",
    description: "Basic AutoCAD 2D drafting including layers, dimensions, and annotations",
    duration: 60,
    disciplines: ["mechanical", "electrical", "architectural", "structural"],
    level: "L1",
    fileTypes: [".dwg", ".dxf"],
    maxFileSize: 30,
    icon: "PenTool",
    instructions: [
      "Download the provided reference drawings",
      "Create the 2D floor plan as specified",
      "Apply proper layers, linetypes, and dimensions",
      "Upload your completed DWG file before time expires"
    ],
    category: "software"
  },
  {
    id: "autocad_L2",
    name: "AutoCAD: Advanced Drafting L2",
    shortName: "AutoCAD L2",
    description: "Advanced AutoCAD skills including blocks, attributes, and sheet sets",
    duration: 90,
    disciplines: ["mechanical", "electrical", "architectural", "structural"],
    level: "L2",
    fileTypes: [".dwg", ".dxf"],
    maxFileSize: 50,
    icon: "PenTool",
    instructions: [
      "Download the project package with multiple sheets",
      "Create dynamic blocks with attributes",
      "Set up sheet set with proper viewports",
      "Upload all files in a ZIP archive before time expires"
    ],
    category: "software"
  },
  {
    id: "bim_coordination_L1",
    name: "BIM Coordination: Clash Detection L1",
    shortName: "BIM Coordination L1",
    description: "Basic BIM coordination using Navisworks for clash detection and reporting",
    duration: 75,
    disciplines: ["mechanical", "electrical", "architectural", "structural"],
    level: "L1",
    fileTypes: [".nwd", ".nwc", ".pdf", ".xlsx"],
    maxFileSize: 100,
    icon: "GitMerge",
    instructions: [
      "Download the federated BIM model",
      "Perform clash detection between disciplines",
      "Generate a clash report with recommendations",
      "Upload your clash report and annotated viewpoints"
    ],
    category: "coordination"
  },
  {
    id: "bim_coordination_L2",
    name: "BIM Coordination: 4D/5D Planning L2",
    shortName: "BIM Coordination L2",
    description: "Advanced coordination including 4D scheduling and 5D cost integration",
    duration: 120,
    disciplines: ["architectural", "structural"],
    level: "L2",
    fileTypes: [".nwd", ".mpp", ".xlsx", ".pdf"],
    maxFileSize: 150,
    icon: "GitMerge",
    instructions: [
      "Download the project model and schedule data",
      "Link schedule activities to model elements",
      "Create 4D simulation with construction sequence",
      "Generate quantity takeoff for cost estimation"
    ],
    category: "coordination"
  },
  {
    id: "mep_design_L1",
    name: "MEP Design: HVAC Systems L1",
    shortName: "MEP Design L1",
    description: "Basic MEP design skills for HVAC ductwork and equipment placement",
    duration: 90,
    disciplines: ["mechanical"],
    level: "L1",
    fileTypes: [".rvt", ".dwg", ".pdf"],
    maxFileSize: 75,
    icon: "Wind",
    instructions: [
      "Download the architectural background model",
      "Design HVAC ductwork layout for the given floor",
      "Size ducts and place equipment per specifications",
      "Upload your completed MEP model"
    ],
    category: "design"
  },
  {
    id: "mep_design_L2",
    name: "MEP Design: Electrical Systems L1",
    shortName: "Electrical L1",
    description: "Basic electrical design including panel layouts and circuit sizing",
    duration: 90,
    disciplines: ["electrical"],
    level: "L1",
    fileTypes: [".rvt", ".dwg", ".pdf"],
    maxFileSize: 50,
    icon: "Zap",
    instructions: [
      "Download the floor plan with architectural elements",
      "Design electrical panel layout and circuiting",
      "Place outlets, switches, and lighting fixtures",
      "Generate panel schedule and upload all files"
    ],
    category: "design"
  },
  {
    id: "structural_analysis_L1",
    name: "Structural Analysis: Basic Calculations L1",
    shortName: "Structural L1",
    description: "Basic structural analysis including load calculations and member sizing",
    duration: 90,
    disciplines: ["structural"],
    level: "L1",
    fileTypes: [".pdf", ".xlsx", ".dwg"],
    maxFileSize: 30,
    icon: "Building",
    instructions: [
      "Download the structural layout and loading requirements",
      "Calculate dead and live loads for the structure",
      "Size beams and columns per provided code",
      "Upload calculation sheets and marked-up drawings"
    ],
    category: "design"
  },
  {
    id: "project_management_L1",
    name: "Project Management: Schedule Creation L1",
    shortName: "PM Scheduling L1",
    description: "Basic project scheduling using MS Project or similar tools",
    duration: 60,
    disciplines: ["mechanical", "electrical", "architectural", "structural"],
    level: "L1",
    fileTypes: [".mpp", ".xlsx", ".pdf"],
    maxFileSize: 20,
    icon: "Calendar",
    instructions: [
      "Review the project scope and deliverables",
      "Create a work breakdown structure (WBS)",
      "Develop a project schedule with dependencies",
      "Upload your schedule file and WBS document"
    ],
    category: "management"
  },
  {
    id: "navisworks_L1",
    name: "Navisworks: Model Review L1",
    shortName: "Navisworks L1",
    description: "Basic Navisworks skills for model aggregation and review",
    duration: 60,
    disciplines: ["mechanical", "electrical", "architectural", "structural"],
    level: "L1",
    fileTypes: [".nwd", ".nwf", ".pdf"],
    maxFileSize: 100,
    icon: "Layers",
    instructions: [
      "Download the discipline models provided",
      "Append models and set up viewpoints",
      "Create selection sets and search sets",
      "Export viewpoints and upload NWF file"
    ],
    category: "software"
  },
  {
    id: "dynamo_L1",
    name: "Dynamo: Visual Scripting L1",
    shortName: "Dynamo L1",
    description: "Basic Dynamo scripting for Revit automation tasks",
    duration: 75,
    disciplines: ["mechanical", "electrical", "architectural", "structural"],
    level: "L1",
    fileTypes: [".dyn", ".rvt", ".pdf"],
    maxFileSize: 30,
    icon: "Workflow",
    instructions: [
      "Download the Revit project and task requirements",
      "Create a Dynamo script to automate the given task",
      "Document your script with notes and groups",
      "Upload the Dynamo file and test results"
    ],
    category: "software"
  }
];

export function getAssessmentsForDiscipline(discipline: string): AssessmentType[] {
  return ASSESSMENT_TYPES.filter(a => a.disciplines.includes(discipline.toLowerCase()));
}

export function getAssessmentById(id: string): AssessmentType | undefined {
  return ASSESSMENT_TYPES.find(a => a.id === id);
}

export function getAssessmentsByCategory(category: AssessmentType["category"]): AssessmentType[] {
  return ASSESSMENT_TYPES.filter(a => a.category === category);
}

export function formatDuration(minutes: number): string {
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return `${minutes}m`;
}
