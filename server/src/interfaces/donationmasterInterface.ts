// All string fields correspond to VARCHAR columns in the database.

export interface DonationTypeDetails {
  id: number;
  parent_id: number | null;
  donation_name: string;
  type_name?: string;
  description: string;
  status: string;
  created_at: string;
}

export interface DonationMasterRow {
  id: number;
  parent_id: number | null;
  donation_name: string;
  description: string;
  status: string;
  created_at: string;
  updated_at?: string;
}

export interface DonationMasterPayload {
  id?: number | string;
  parent_id: number | string | null;
  donation_name: string;
  type_name?: string;
  description: string;
  status: string;
}

export interface AddCategoryTypeBody {
  category_id?: number | string | null;
  category_name?: string;
  category_description?: string;
  donation_name?: string;
  type_name?: string;
  type_names?: string[];
  code?: string;
  sort_order?: number | string;
  description?: string;
  status?: string;
}
