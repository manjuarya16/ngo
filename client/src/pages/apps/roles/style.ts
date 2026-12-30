export const AVATAR_COLORS = [
  { bg: "#E6F1FB", color: "#185FA5" },
  { bg: "#EAF3DE", color: "#3B6D11" },
  { bg: "#FAEEDA", color: "#854F0B" },
  { bg: "#E1F5EE", color: "#0F6E56" },
  { bg: "#FBEAF0", color: "#993556" },
  { bg: "#EEEDFE", color: "#534AB7" },
];

export const LEVEL_STYLES: Record<number, { bg: string; color: string }> = {
  0: { bg: "#E6F1FB", color: "#185FA5" },
  1: { bg: "#EAF3DE", color: "#3B6D11" },
  2: { bg: "#FAEEDA", color: "#854F0B" },
  3: { bg: "#E1F5EE", color: "#0F6E56" },
  4: { bg: "#FBEAF0", color: "#993556" },
};

// ✅ Correct
export const BRANCH_STYLES = {
  HQ: {
    bg: "#E6F1FB",
    color: "#185FA5",
    border: "#B5D4F4",
    icon: "mgc_building_1_line",
  },
  Region: {
    bg: "#FAEEDA",
    color: "#854F0B",
    border: "#FAC775",
    icon: "mgc_map_line",
  },
  Field: {
    bg: "#EAF3DE",
    color: "#3B6D11",
    border: "#C0DD97",
    icon: "mgc_location_line",
  },
} as const;
