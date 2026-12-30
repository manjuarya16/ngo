// Image upload validation constants
export const IMAGE_UPLOAD = {
  REQUIRED_WIDTH: 400,
  REQUIRED_HEIGHT: 100,
  TOLERANCE_WIDTH: 50,
  TOLERANCE_HEIGHT: 20,
};

// Form field character limits
export const MAX_FIELD_LIMITS: Record<string, number> = {
  registration_no: 100,
  registered_under_act: 100,
  ceo_name: 100,
  chairperson_name: 100,
  ngo_objective: 400,
  street: 100,
  name: 100,
};

// Address type options
export const ADDRESS_TYPES = [
  { value: "home", label: "Home" },
  { value: "office", label: "Office" },
];

// Form state initial values
export const INITIAL_FORM_DATA = {
  id: "",
  name: "",
  ngo_type: "",
  registration_no: "",
  registration_date: "",
  date_of_establishment: "",
  registered_under_act: "",
  ngo_objective: "",
  email: "",
  phone: "",
  website_url: "",
  social_media_links: "",
  ceo_name: "",
  ceo_contact: "",
  chairperson_name: "",
  chairperson_contact: "",
  street: "",
  state_id: undefined,
  city_id: undefined,
  postal_code: "",
  country: "",
  address_type: "home",
  logo: "",
  branch_id: "",
  updated_by: 1,
};

// Postal code validation
export const POSTAL_CODE = {
  MAX_LENGTH: 6,
  ERROR_MESSAGE: "Postal code must be exactly 6 digits",
};

// Updated by user ID (default)
export const DEFAULT_UPDATED_BY = 1;
