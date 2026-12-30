import type { ProjectMasterFormState } from "@/interface/projectMasterInterface";

export type { ProjectMasterFormState };
export type { ProjectMasterFormEntry } from "@/interface/projectMasterInterface";

// Only letters (a-z, A-Z) and single spaces between words
const NAME_REGEX = /^[a-zA-Z]+(\s[a-zA-Z]+)*$/;

export const validateName = (name: string): string | null => {
  if (!name || !name.trim()) return "Name is required";
  if (!NAME_REGEX.test(name.trim()))
    return "Name must contain only letters. No numbers, special characters, dots, or commas allowed.";
  return null;
};

export const validateProjectMasterForm = (
  data: ProjectMasterFormState,
): { isValid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};
  let isValid = true;

  if (
    !data.master_type ||
    !["type", "category", "budget_category"].includes(data.master_type)
  ) {
    errors.master_type = "Master type is required";
    isValid = false;
  }

  if (!data.entries || data.entries.length === 0) {
    errors.entries = "At least one entry is required";
    isValid = false;
  } else {
    data.entries.forEach((entry, index) => {
      const nameErr = validateName(entry.name);
      if (nameErr) {
        errors[`entries.${index}.name`] = nameErr;
        isValid = false;
      }
      if (!entry.status) {
        errors[`entries.${index}.status`] = "Status is required";
        isValid = false;
      }
    });
  }

  return { isValid, errors };
};
