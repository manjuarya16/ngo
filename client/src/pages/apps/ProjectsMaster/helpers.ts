export const masterTypeConfig: Record<
  string,
  { label: string; icon: string; color: string; bg: string; gradient: string }
> = {
  type: {
    label: "Project Type",
    icon: "mgc_folder_line",
    color: "text-primary",
    bg: "bg-primary/10",
    gradient: "from-primary/80 to-primary/50",
  },
  category: {
    label: "Project Category",
    icon: "mgc_folder_star_line",
    color: "text-info",
    bg: "bg-info/10",
    gradient: "from-info/80 to-info/50",
  },
  budget_category: {
    label: "Budget Category",
    icon: "mgc_wallet_4_line",
    color: "text-success",
    bg: "bg-success/10",
    gradient: "from-success/80 to-success/50",
  },
};
