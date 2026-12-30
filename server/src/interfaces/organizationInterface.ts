export interface OrganizationDetails {
  id: number;
  org_id: string;

  name: string;
  ngo_type: string;
  category_id: string;

  registration_no: string;
  date_of_establishment: string;
  ngo_objective: string;

  email: string;
  phone: string;
  website_url: string;
  social_media_links: string;

  address: string;
  city: string;
  district: string;
  state: string;
  registration_state: string;
  pincode: string;
  country: string;

  logo: string;

  branch_id: number;
  primary_branch_id: string;

  status: boolean;

  created_by: number;
  updated_by: number;
  deleted_by: number | null;

  created_at: string;
  updated_at: string;
}

export interface UpdateOrganizationRequest {
  name: string;
  ngo_type: string;
  category_id: string;

  registration_no: string;
  date_of_establishment: string;
  ngo_objective: string;

  email: string;
  phone: string;
  website_url: string;
  social_media_links: string;

  address: string;
  city: string;
  district: string;
  state: string;
  registration_state: string;
  pincode: string;
  country: string;

  logo: string;

  branch_id: number;
  primary_branch_id: string;

  updated_by: number;
}
