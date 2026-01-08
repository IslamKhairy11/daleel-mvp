import { useState, useEffect, useCallback } from "react";

export interface TutorialStep {
  id: string;
  target: string;
  title: string;
  content: string;
  position?: "top" | "bottom" | "left" | "right";
  action?: "click" | "none";
}

export interface TutorialConfig {
  id: string;
  name: string;
  steps: TutorialStep[];
}

const TALENT_TUTORIAL: TutorialConfig = {
  id: "talent-onboarding",
  name: "Talent Onboarding",
  steps: [
    {
      id: "welcome",
      target: "[data-tutorial='welcome']",
      title: "Welcome to Daleel.ai!",
      content: "Let's walk you through how to build your Career Digital Twin and get matched with the best opportunities in the AEC industry.",
      position: "bottom",
    },
    {
      id: "cv-upload",
      target: "[data-testid='cv-dropzone']",
      title: "Upload Your CV",
      content: "Start by uploading your CV. Our AI will automatically extract your professional information to save you time.",
      position: "bottom",
    },
    {
      id: "career-twin",
      target: "[data-tutorial='career-twin-section']",
      title: "Build Your Career Digital Twin",
      content: "Review and complete your profile. The more complete your profile, the better matches you'll receive.",
      position: "top",
    },
    {
      id: "progress",
      target: "[data-tutorial='progress-indicator']",
      title: "Track Your Progress",
      content: "This progress indicator shows how complete your profile is. Aim for 100% to unlock the best opportunities!",
      position: "bottom",
    },
    {
      id: "cultural-assessment",
      target: "[data-tutorial='cultural-assessment']",
      title: "Cultural Fit Assessment",
      content: "Complete the cultural assessment to help us match you with companies that align with your work style and values.",
      position: "top",
    },
    {
      id: "skill-verification",
      target: "[data-tutorial='skill-verification']",
      title: "Verify Your Skills",
      content: "Take practical assessments to verify your technical skills. Verified skills stand out to employers!",
      position: "top",
    },
  ],
};

const EMPLOYER_TUTORIAL: TutorialConfig = {
  id: "employer-onboarding",
  name: "Employer Onboarding",
  steps: [
    {
      id: "welcome",
      target: "[data-tutorial='employer-welcome']",
      title: "Welcome to Daleel.ai!",
      content: "Let's show you how to find and hire the best AEC talent using our AI-powered matching system.",
      position: "bottom",
    },
    {
      id: "dashboard-overview",
      target: "[data-tutorial='kpi-widgets']",
      title: "Your Dashboard",
      content: "Get a quick overview of your hiring pipeline with these KPI widgets showing active jobs, candidates, and upcoming interviews.",
      position: "bottom",
    },
    {
      id: "post-job",
      target: "[data-tutorial='post-job']",
      title: "Post a Job",
      content: "Create detailed job postings with required skills, experience levels, and cultural preferences for better matches.",
      position: "right",
    },
    {
      id: "ai-matches",
      target: "[data-tutorial='ai-matches']",
      title: "AI-Powered Matching",
      content: "Our deterministic AI scores candidates based on skills (40%), experience (30%), cultural fit (20%), and constraints (10%).",
      position: "left",
    },
    {
      id: "pipeline",
      target: "[data-tutorial='pipeline']",
      title: "Recruitment Pipeline",
      content: "Track candidates through your hiring process with our Kanban-style pipeline. Drag and drop to move candidates between stages.",
      position: "top",
    },
    {
      id: "interview-assistant",
      target: "[data-tutorial='interview-assistant']",
      title: "Interview Assistant",
      content: "Get AI-generated interview questions tailored to each candidate's profile and the job requirements.",
      position: "left",
    },
  ],
};

export function useTutorial(role: "talent" | "employer" | null) {
  const [isActive, setIsActive] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [hasSeenTutorial, setHasSeenTutorial] = useState(true);

  const tutorial = role === "employer" ? EMPLOYER_TUTORIAL : TALENT_TUTORIAL;
  const storageKey = `daleel_tutorial_${tutorial.id}_completed`;

  useEffect(() => {
    if (!role) return;
    const completed = localStorage.getItem(storageKey);
    if (!completed) {
      setHasSeenTutorial(false);
      setIsActive(true);
    }
  }, [role, storageKey]);

  const currentStep = tutorial.steps[currentStepIndex];
  const isLastStep = currentStepIndex === tutorial.steps.length - 1;
  const isFirstStep = currentStepIndex === 0;
  const progress = ((currentStepIndex + 1) / tutorial.steps.length) * 100;

  const nextStep = useCallback(() => {
    if (isLastStep) {
      completeTutorial();
    } else {
      setCurrentStepIndex((prev) => prev + 1);
    }
  }, [isLastStep]);

  const prevStep = useCallback(() => {
    if (!isFirstStep) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }, [isFirstStep]);

  const goToStep = useCallback((index: number) => {
    if (index >= 0 && index < tutorial.steps.length) {
      setCurrentStepIndex(index);
    }
  }, [tutorial.steps.length]);

  const completeTutorial = useCallback(() => {
    localStorage.setItem(storageKey, "true");
    setIsActive(false);
    setHasSeenTutorial(true);
  }, [storageKey]);

  const skipTutorial = useCallback(() => {
    localStorage.setItem(storageKey, "true");
    setIsActive(false);
    setHasSeenTutorial(true);
  }, [storageKey]);

  const restartTutorial = useCallback(() => {
    localStorage.removeItem(storageKey);
    setCurrentStepIndex(0);
    setIsActive(true);
    setHasSeenTutorial(false);
  }, [storageKey]);

  return {
    isActive,
    currentStep,
    currentStepIndex,
    totalSteps: tutorial.steps.length,
    isLastStep,
    isFirstStep,
    progress,
    hasSeenTutorial,
    nextStep,
    prevStep,
    goToStep,
    completeTutorial,
    skipTutorial,
    restartTutorial,
    tutorial,
  };
}
