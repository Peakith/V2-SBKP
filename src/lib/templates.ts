/**
 * Project phase templates.
 *
 * Studio Brutaal should never re-enter every phase by hand. Creating a project
 * with a template generates its `project_phases`; an admin can then edit them
 * per project. Phase names are Dutch to match the client-facing interface.
 */

export type ProjectTemplate = {
  key: string;
  label: string;
  description: string;
  phases: string[];
};

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    key: "film_production",
    label: "Film Production",
    description: "Klassieke filmproductie van strategie tot evaluatie.",
    phases: [
      "Strategie",
      "Concept",
      "Pre-productie",
      "Productie",
      "Post-productie",
      "Oplevering",
      "Evaluatie",
    ],
  },
  {
    key: "campaign",
    label: "Campagne",
    description: "Strategische campagne van ambitie tot impact.",
    phases: [
      "Ambitie",
      "Richting",
      "Concept",
      "Campagne-ontwikkeling",
      "Pre-productie",
      "Productie",
      "Post-productie",
      "Launch",
      "Impact",
    ],
  },
];

export function getTemplate(key: string): ProjectTemplate | undefined {
  return PROJECT_TEMPLATES.find((t) => t.key === key);
}

/** Project type options for the create-project form. */
export const PROJECT_TYPES: { value: string; label: string }[] = [
  { value: "brandfilm", label: "Brandfilm" },
  { value: "commercial", label: "Commercial" },
  { value: "campaign", label: "Campaign" },
  { value: "employer_branding", label: "Employer Branding" },
  { value: "recruitment", label: "Recruitment" },
  { value: "corporate_film", label: "Corporate Film" },
  { value: "social_campaign", label: "Social Campaign" },
  { value: "other", label: "Other" },
];
