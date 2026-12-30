import { EditField } from "@/interface/organinizationInterfac";

// ── Basic Info ────────────────────────────────────────────────────────────────
export const basicInfoFields: EditField[] = [
  {
    label: "Organization Name",
    key: "name",
    type: "text",
    order: 1,
    className: "md:col-span-1",
    required: true,
    placeholder: "Enter organization name",
  },
  {
    label: "Organization Type",
    key: "ngo_type",
    type: "dropdown",
    order: 2,
    className: "md:col-span-1",
    required: true,
    options: [
      { label: "Select type", value: "" },
      { label: "Trust", value: "Trust" },
      { label: "Society", value: "Society" },
      { label: "Section 8 Company", value: "Section 8 Company" },
      { label: "NGO", value: "NGO" },
      { label: "Foundation", value: "Foundation" },
      { label: "Association", value: "Association" },
      { label: "Other", value: "Other" },
    ],
  },
  {
    label: "NGO Objective",
    key: "ngo_objective",
    type: "textarea",
    order: 3,
    className: "md:col-span-2",
    placeholder: "Enter NGO objective",
  },
];

// ── Legal & Compliance ────────────────────────────────────────────────────────
export const legalFields: EditField[] = [
  {
    label: "Registration Number",
    key: "registration_no",
    type: "text",
    order: 1,
    className: "md:col-span-1",
    required: true,
    placeholder: "Enter registration number",
  },
  {
    label: "Registration Date",
    key: "registration_date",
    type: "date",
    order: 2,
    className: "md:col-span-1",
  },
  {
    label: "Date of Establishment",
    key: "date_of_establishment",
    type: "date",
    order: 3,
    className: "md:col-span-1",
  },
  {
    label: "Registered Under Act",
    key: "registered_under_act",
    type: "text",
    order: 4,
    className: "md:col-span-1",
    placeholder: "e.g. Societies Registration Act 1860",
  },
];

// ── Contact & Location ────────────────────────────────────────────────────────
export const contactFields: EditField[] = [
  {
    label: "Email",
    key: "email",
    type: "email",
    order: 1,
    className: "md:col-span-1",
    placeholder: "Enter email address",
  },
  {
    label: "Phone",
    key: "phone",
    type: "tel",
    order: 2,
    className: "md:col-span-1",
    placeholder: "Enter 10-digit phone number",
  },
  {
    label: "Website URL",
    key: "website_url",
    type: "url",
    order: 3,
    className: "md:col-span-1",
    placeholder: "https://example.com",
  },
  {
    label: "Social Media Links",
    key: "social_media_links",
    type: "text",
    order: 4,
    className: "md:col-span-1",
    placeholder: "Facebook, Twitter, etc.",
  },
];

// ── Key Persons ───────────────────────────────────────────────────────────────
export const keyPersonFields: EditField[] = [
  {
    label: "Chief Executive / Director Name",
    key: "ceo_name",
    type: "text",
    order: 1,
    className: "md:col-span-1",
    placeholder: "Enter name",
  },
  {
    label: "CEO / Director Contact",
    key: "ceo_contact",
    type: "tel",
    order: 2,
    className: "md:col-span-1",
    placeholder: "Enter 10-digit phone number",
  },
  {
    label: "Chairperson Name",
    key: "chairperson_name",
    type: "text",
    order: 3,
    className: "md:col-span-1",
    placeholder: "Enter name",
  },
  {
    label: "Chairperson Contact",
    key: "chairperson_contact",
    type: "tel",
    order: 4,
    className: "md:col-span-1",
    placeholder: "Enter 10-digit phone number",
  },
];

// kept for backward-compat (no longer used directly in the edit form)
export const editFields = [...basicInfoFields, ...legalFields, ...contactFields];
export default editFields;
