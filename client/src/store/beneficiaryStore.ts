import { API } from "@/config";
import type {
  BeneficiaryData,
  PersonalInfo,
  FamilyMember,
  Document,
  EducationDetails,
  BankDetails,
  ProgramEnrollment,
} from "@/interface/beneficiaryInterface";

/**
 * Beneficiary Service - All API calls for beneficiary management
 * Mirrors the backend service endpoints
 */

export const beneficiaryService = {
  // ==================== BENEFICIARY MAIN ====================

  /**
   * Get all beneficiaries
   */
  getBeneficiaries: async () => {
    try {
      const response = await API.get("/beneficiary/get-list");
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching beneficiaries:", error);
      throw error;
    }
  },

  /**
   * Get beneficiaries paginated
   */
  getBeneficiariesPaginated: async (
    page: number,
    limit: number,
    search?: string,
    status?: string,
  ) => {
    try {
      const offset = (page - 1) * limit;
      let url = `/beneficiary/get-list-paginated?limit=${limit}&offset=${offset}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (status && status !== "All") url += `&status=${status}`;
      const response = await API.get(url);
      return {
        data: response.data.data || [],
        total: response.data.total || 0,
        active_count: response.data.active_count ?? 0,
        inactive_count: response.data.inactive_count ?? 0,
        under_review_count: response.data.under_review_count ?? 0,
      };
    } catch (error) {
      console.error("Error fetching beneficiaries paginated:", error);
      throw error;
    }
  },

  /**
   * Get beneficiary by ID (UUID)
   */
  getBeneficiaryById: async (id: string) => {
    try {
      const response = await API.get(`/beneficiary/getBeneficiaryById/${id}`);
      const d = response.data.data || {};

      // Map backend field names (gender_id, marital_status_id, etc.) to frontend shape
      const mapped = {
        ...d,
        // normalize image/logo fields to `photo_url` used by the UI
        photo_url: d.photo_url ?? d.logo ?? d.logo_url ?? d.profile_img ?? null,
        beneficiary_id:
          d.beneficiary_id ??
          (typeof d.id === "number" ? d.id : undefined) ??
          d.beneficiary_id,
        date_of_birth: d.date_of_birth ?? d.dob ?? null,
        gender: d.gender_id ?? d.gender ?? null,
        marital_status: d.marital_status_id ?? d.marital_status ?? null,
        blood_group: d.blood_group_id ?? d.blood_group ?? null,
        caste_category: d.caste_category_id ?? d.caste_category ?? null,
        religion: d.religion_name ?? d.religion ?? null,
        mother_tongue: d.mother_tongue_name ?? d.mother_tongue ?? null,
        vulnerability_type:
          d.vulnerability_type_id ?? d.vulnerability_type ?? null,
        nationality: d.nationality_name ?? d.nationality ?? null,
        id_type: d.id_type_id ?? d.id_type ?? null,
        state_id: d.state_id ?? null,
        city_id: d.city_id ?? null,
      };

      return mapped;
    } catch (error) {
      console.error("Error fetching beneficiary:", error);
      throw error;
    }
  },

  /**
   * Add new beneficiary
   */
  addBeneficiary: async (data: PersonalInfo) => {
    try {
      // Convert frontend personal info keys to backend expected keys (append _id where required)
      const payload: any = {
        ...data,
        dob: (data as any).date_of_birth ?? (data as any).dob ?? null,
        gender_id: (data as any).gender ?? null,
        blood_group_id: (data as any).blood_group ?? null,
        marital_status_id: (data as any).marital_status ?? null,
        caste_category_id: (data as any).caste_category ?? null,
        mother_tongue: (data as any).mother_tongue ?? null,
        vulnerability_type_id: (data as any).vulnerability_type ?? null,
        nationality: (data as any).nationality ?? null,
        // Additional optional mappings
        languages_known: (data as any).languages_known ?? null,
        id_type_id: (data as any).id_type ?? null,
        id_number: (data as any).id_number ?? null,
        address_line1: (data as any).address_line1 ?? null,
        address_line2: (data as any).address_line2 ?? null,
        taluka: (data as any).taluka ?? null,
        pincode: (data as any).pincode ?? null,
        // Removed fields not present in current UI: latitude, longitude, BPL, housing, water, toilet, monthly_income
        // Preserve existing image if backend returns it as `logo`
        photo_url: (data as any).photo_url ?? (data as any).logo ?? null,
      };

      // Remove duplicate frontend keys that the backend doesn't expect (optional)
      // Remove frontend-only date field after mapping
      delete payload.date_of_birth;
      delete payload.gender;
      delete payload.id_type;
      delete payload.id_number;
      delete payload.blood_group;
      delete payload.marital_status;
      delete payload.caste_category;
      delete payload.vulnerability_type;

      // If client didn't provide a beneficiary_code, don't send it so backend generates it.
      if (
        !payload.beneficiary_code ||
        String(payload.beneficiary_code).trim() === ""
      ) {
        delete payload.beneficiary_code;
      }

      const response = await API.post("/beneficiary/add", payload);
      return response.data.data || response.data;
    } catch (error) {
      console.error("Error adding beneficiary:", error);
      throw error;
    }
  },

  /**
   * Update beneficiary
   */
  updateBeneficiary: async (id: string, data: PersonalInfo) => {
    try {
      const payload: any = {
        beneficiary_id: id,
        ...data,
        dob: (data as any).date_of_birth ?? (data as any).dob ?? null,
        gender_id: (data as any).gender ?? null,
        blood_group_id: (data as any).blood_group ?? null,
        marital_status_id: (data as any).marital_status ?? null,
        caste_category_id: (data as any).caste_category ?? null,
        mother_tongue: (data as any).mother_tongue ?? null,
        vulnerability_type_id: (data as any).vulnerability_type ?? null,
        nationality: (data as any).nationality ?? null,
        // Additional optional mappings for update
        languages_known: (data as any).languages_known ?? null,
        id_type_id: (data as any).id_type ?? null,
        id_number: (data as any).id_number ?? null,
        address_line1: (data as any).address_line1 ?? null,
        address_line2: (data as any).address_line2 ?? null,
        taluka: (data as any).taluka ?? null,
        pincode: (data as any).pincode ?? null,
        // Removed fields not present in current UI
        // Preserve existing image if backend uses `logo`
        photo_url: (data as any).photo_url ?? (data as any).logo ?? null,
      };

      delete payload.gender;
      delete payload.blood_group;
      delete payload.marital_status;
      delete payload.caste_category;
      delete payload.vulnerability_type;

      if (
        !payload.beneficiary_code ||
        String(payload.beneficiary_code).trim() === ""
      ) {
        delete payload.beneficiary_code;
      }

      const response = await API.put("/beneficiary/update", payload);
      return response.data;
    } catch (error) {
      console.error("Error updating beneficiary:", error);
      throw error;
    }
  },

  /**
   * Delete beneficiary
   */
  deleteBeneficiary: async (id: string) => {
    try {
      const response = await API.delete(`/beneficiary/delete/${id}`);
      return response.data;
    } catch (error) {
      console.error("Error deleting beneficiary:", error);
      throw error;
    }
  },

  // ==================== DROPDOWN VALUES ====================

  /**
   * Get dropdown values by parent ID (category)
   */
  getDropdownValues: async (parentId: number) => {
    try {
      const response = await API.get(`/beneficiary/dropdown/${parentId}`);
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching dropdown values:", error);
      throw error;
    }
  },

  // ==================== FAMILY DETAILS ====================

  /**
   * Create family member details
   */
  createFamilyDetails: async (
    data: FamilyMember & { beneficiary_id: number },
  ) => {
    try {
      const response = await API.post("/beneficiary/family-details", data);
      return response.data.data;
    } catch (error) {
      console.error("Error creating family details:", error);
      throw error;
    }
  },

  /**
   * Get family members by beneficiary ID
   */
  getFamilyDetailsByBeneficiaryId: async (beneficiaryId: number) => {
    try {
      const response = await API.get(
        `/beneficiary/family-details/${beneficiaryId}`,
      );
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching family details:", error);
      throw error;
    }
  },

  /**
   * Get family member by ID
   */
  getFamilyDetailById: async (id: string) => {
    try {
      const response = await API.get(
        `/beneficiary/family-details/detail/${id}`,
      );
      return response.data.data;
    } catch (error) {
      console.error("Error fetching family detail:", error);
      throw error;
    }
  },

  /**
   * Update family member details
   */
  updateFamilyDetails: async (id: string, data: Partial<FamilyMember>) => {
    try {
      const response = await API.put(`/beneficiary/family-details/${id}`, data);
      return response.data.data;
    } catch (error) {
      console.error("Error updating family details:", error);
      throw error;
    }
  },

  /**
   * Delete family member details
   */
  deleteFamilyDetails: async (id: string) => {
    try {
      const response = await API.delete(`/beneficiary/family-details/${id}`);
      return response.data;
    } catch (error) {
      console.error("Error deleting family details:", error);
      throw error;
    }
  },

  // ==================== EDUCATION DETAILS ====================

  /**
   * Create education details
   */
  createEducationDetails: async (
    data: EducationDetails & { beneficiary_id: number },
  ) => {
    try {
      const dAny = data as any;
      const payload: any = {
        beneficiary_id: data.beneficiary_id,
        education_status: data.education_status ?? null,
        current_class_grade: data.current_class_grade ?? null,
        school_institution_name:
          data.school_institution_name ?? dAny.school_name ?? null,
        school_type: data.school_type ?? null,
        distance_from_home_km: data.distance_from_home_km ?? null,
        dropout_reason: data.dropout_reason ?? null,
        scholarship_received: data.scholarship_received ?? null,
        scholarship_amount: data.scholarship_amount ?? null,
        education_notes: dAny.education_notes ?? null,
        occupation_status: data.occupation_status ?? null,
        occupation_work_type:
          dAny.occupation_work_type ?? dAny.occupation_type ?? null,
        monthly_income: dAny.monthly_income ?? null,
        skill_training_received: dAny.skill_training_received ?? null,
        skill_type: dAny.skill_type ?? dAny.skill_training ?? null,
        land_owned_acres: dAny.land_owned_acres ?? null,
        schemes_availing: dAny.schemes_availing ?? null,
        bank_account_linked: dAny.bank_account_linked ?? null,
        bank_name: dAny.bank_name ?? null,
        account_number_masked: dAny.account_number_masked ?? null,
        status: data.status ?? null,
      };

      const response = await API.post(
        "/beneficiary/education-details",
        payload,
      );
      return response.data.data;
    } catch (error) {
      console.error("Error creating education details:", error);
      throw error;
    }
  },

  /**
   * Get education details by beneficiary ID
   */
  getEducationDetailsByBeneficiaryId: async (beneficiaryId: number) => {
    try {
      const response = await API.get(
        `/beneficiary/education-details/${beneficiaryId}`,
      );
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching education details:", error);
      throw error;
    }
  },

  /**
   * Get education detail by ID
   */
  getEducationDetailById: async (id: number) => {
    try {
      const response = await API.get(
        `/beneficiary/education-details/detail/${id}`,
      );
      return response.data.data;
    } catch (error) {
      console.error("Error fetching education detail:", error);
      throw error;
    }
  },

  /**
   * Update education details
   */
  updateEducationDetails: async (
    id: string | number,
    data: Partial<EducationDetails>,
  ) => {
    try {
      const dAny = data as any;
      const payload: any = {
        beneficiary_id: data.beneficiary_id ?? null,
        education_status: data.education_status ?? null,
        current_class_grade: data.current_class_grade ?? null,
        school_institution_name:
          data.school_institution_name ?? dAny.school_name ?? null,
        school_type: data.school_type ?? null,
        distance_from_home_km: data.distance_from_home_km ?? null,
        dropout_reason: data.dropout_reason ?? null,
        scholarship_received: data.scholarship_received ?? null,
        scholarship_amount: data.scholarship_amount ?? null,
        education_notes: dAny.education_notes ?? null,
        occupation_status: data.occupation_status ?? null,
        occupation_work_type:
          dAny.occupation_work_type ?? dAny.occupation_type ?? null,
        monthly_income: dAny.monthly_income ?? null,
        skill_training_received: dAny.skill_training_received ?? null,
        skill_type: dAny.skill_type ?? dAny.skill_training ?? null,
        land_owned_acres: dAny.land_owned_acres ?? null,
        schemes_availing: dAny.schemes_availing ?? null,
        bank_account_linked: dAny.bank_account_linked ?? null,
        bank_name: dAny.bank_name ?? null,
        account_number_masked: dAny.account_number_masked ?? null,
        status: data.status ?? null,
      };

      const response = await API.put(
        `/beneficiary/education-details/${id}`,
        payload,
      );
      return response.data.data;
    } catch (error) {
      console.error("Error updating education details:", error);
      throw error;
    }
  },

  /**
   * Delete education details
   */
  deleteEducationDetails: async (id: string | number) => {
    try {
      const response = await API.delete(`/beneficiary/education-details/${id}`);
      return response.data;
    } catch (error) {
      console.error("Error deleting education details:", error);
      throw error;
    }
  },

  // ==================== DOCUMENT DETAILS ====================

  /**
   * Create document details
   */
  createDocumentDetails: async (
    data: Partial<Document> & { beneficiary_id: number },
  ) => {
    try {
      const payload: any = {
        beneficiary_id: data.beneficiary_id,
        document_type: data.document_type ?? null,
        document_number: data.document_number ?? null,
        file_name: data.file_name ?? data.file?.name ?? null,
        file_url: data.file_url ?? null,
        file_type: data.file_type ?? data.file?.type ?? null,
        file_size: data.file_size ?? data.file?.size ?? null,
        file_path: data.file_path ?? null,
        thumbnail_url: data.thumbnail_url ?? null,
        pf: data.pf ?? null,
        status: data.status ?? null,
      };

      const response = await API.post("/beneficiary/documents", payload);
      return response.data.data;
    } catch (error) {
      console.error("Error creating document details:", error);
      throw error;
    }
  },

  /**
   * Get documents by beneficiary ID
   */
  getDocumentDetailsByBeneficiaryId: async (beneficiaryId: number) => {
    try {
      const response = await API.get(`/beneficiary/documents/${beneficiaryId}`);
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching document details:", error);
      throw error;
    }
  },

  /**
   * Get document by ID
   */
  getDocumentDetailById: async (id: string) => {
    try {
      const response = await API.get(`/beneficiary/documents/detail/${id}`);
      return response.data.data;
    } catch (error) {
      console.error("Error fetching document detail:", error);
      throw error;
    }
  },

  /**
   * Update document details
   */
  updateDocumentDetails: async (id: string, data: Partial<Document>) => {
    try {
      const payload: any = {
        beneficiary_id: data.beneficiary_id ?? null,
        document_type: data.document_type ?? null,
        document_number: data.document_number ?? null,
        file_name: data.file_name ?? data.file?.name ?? null,
        file_url: data.file_url ?? null,
        file_type: data.file_type ?? data.file?.type ?? null,
        file_size: data.file_size ?? data.file?.size ?? null,
        file_path: data.file_path ?? null,
        thumbnail_url: data.thumbnail_url ?? null,
        pf: data.pf ?? null,
        status: data.status ?? null,
      };

      const response = await API.put(`/beneficiary/documents/${id}`, payload);
      return response.data.data;
    } catch (error) {
      console.error("Error updating document details:", error);
      throw error;
    }
  },

  /**
   * Delete document details
   */
  deleteDocumentDetails: async (id: string) => {
    try {
      const response = await API.delete(`/beneficiary/documents/${id}`);
      return response.data;
    } catch (error) {
      console.error("Error deleting document details:", error);
      throw error;
    }
  },

  // ==================== BANK DETAILS ====================

  /**
   * Create bank details
   */
  createBankDetails: async (data: BankDetails & { beneficiary_id: number }) => {
    try {
      const response = await API.post("/beneficiary/bank-details", data);
      return response.data.data;
    } catch (error) {
      console.error("Error creating bank details:", error);
      throw error;
    }
  },

  /**
   * Get bank details by beneficiary ID
   */
  getBankDetailsByBeneficiaryId: async (beneficiaryId: number) => {
    try {
      const response = await API.get(
        `/beneficiary/bank-details/${beneficiaryId}`,
      );
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching bank details:", error);
      throw error;
    }
  },

  /**
   * Get bank detail by ID
   */
  getBankDetailById: async (id: number) => {
    try {
      const response = await API.get(`/beneficiary/bank-details/detail/${id}`);
      return response.data.data;
    } catch (error) {
      console.error("Error fetching bank detail:", error);
      throw error;
    }
  },

  /**
   * Update bank details
   */
  updateBankDetails: async (
    id: string | number,
    data: Partial<BankDetails>,
  ) => {
    try {
      const response = await API.put(`/beneficiary/bank-details/${id}`, data);
      return response.data.data;
    } catch (error) {
      console.error("Error updating bank details:", error);
      throw error;
    }
  },

  /**
   * Delete bank details
   */
  deleteBankDetails: async (id: string | number) => {
    try {
      const response = await API.delete(`/beneficiary/bank-details/${id}`);
      return response.data;
    } catch (error) {
      console.error("Error deleting bank details:", error);
      throw error;
    }
  },

  // ==================== PROGRAM ENROLLMENTS ====================

  /**
   * Get program enrollments by beneficiary id (numeric)
   */
  getProgramEnrollmentsByBeneficiaryId: async (
    beneficiaryId: number,
  ): Promise<ProgramEnrollment[]> => {
    try {
      const response = await API.get(
        `/beneficiary/enrollments/${beneficiaryId}`,
      );
      return response.data.data || [];
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        "Unable to load program enrollments. Please refresh and try again.";
      console.error(
        "[Program Enrollment] Failed to fetch enrollments for beneficiary",
        beneficiaryId,
        ":",
        msg,
      );
      throw error;
    }
  },

  /**
   * Create a program enrollment
   */
  createProgramEnrollment: async (
    data: ProgramEnrollment & { beneficiary_id: number | string },
  ): Promise<ProgramEnrollment> => {
    try {
      const response = await API.post(`/beneficiary/enrollments`, data);
      return response.data.data || response.data;
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        "Failed to add program enrollment. Please check the details and try again.";
      console.error("[Program Enrollment] Failed to create enrollment:", msg);
      throw error;
    }
  },

  /**
   * Update a program enrollment by id
   */
  updateProgramEnrollment: async (
    id: string | number,
    data: Partial<ProgramEnrollment>,
  ): Promise<ProgramEnrollment> => {
    try {
      const response = await API.put(`/beneficiary/enrollments/${id}`, data);
      return response.data.data || response.data;
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        "Failed to update program enrollment. Please check the details and try again.";
      console.error(
        "[Program Enrollment] Failed to update enrollment ID",
        id,
        ":",
        msg,
      );
      throw error;
    }
  },

  /**
   * Delete a program enrollment by id
   */
  deleteProgramEnrollment: async (id: string | number) => {
    try {
      const response = await API.delete(`/beneficiary/enrollments/${id}`);
      return response.data;
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        "Failed to remove program enrollment. Please try again.";
      console.error(
        "[Program Enrollment] Failed to delete enrollment ID",
        id,
        ":",
        msg,
      );
      throw error;
    }
  },
};
