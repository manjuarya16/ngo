export interface DropdownOption {
  id: number | string;
  label: string;
}

export const getDropdownLabel = (
  options: DropdownOption[],
  value: number | string | null | undefined,
): string => {
  if (value === null || value === undefined || value === "") return "-";
  const option = options.find((item) => String(item.id) === String(value));
  return option?.label ?? String(value);
};
