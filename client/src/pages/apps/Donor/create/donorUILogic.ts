import type { Donation } from "@/interface/donationInterface";
import { tabSchemas } from "@/schemas/donorSchema";

/**
 * Validate current tab using schema
 */
export const validateDonorTab = (
  activeTab: number,
  formData: Donation,
  setErrors: (errors: Record<string, string>) => void,
): { valid: boolean; firstError: string | null } => {
  const errs: Record<string, string> = {};
  try {
    const schema = tabSchemas[activeTab as keyof typeof tabSchemas];
    if (schema) {
      schema.parse(formData);
    }
  } catch (error: unknown) {
    const issues = (error as any)?.issues || (error as any)?.errors || [];
    if (Array.isArray(issues)) {
      issues.forEach((err: any) => {
        // Use only the last segment as key so "contact_kyc.mobile" → "mobile"
        const fullPath = err.path.join(".");
        const leafKey = err.path[err.path.length - 1] ?? fullPath;
        let msg = err.message;
        if (
          msg.toLowerCase().includes("expected string") ||
          msg.toLowerCase().includes("required") ||
          msg.toLowerCase().includes("invalid input") ||
          msg.toLowerCase().includes("received null") ||
          msg.toLowerCase().includes("received undefined")
        ) {
          const friendlyName = String(leafKey)
            .split("_")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
          msg = `${friendlyName} is required`;
        }
        if (!errs[leafKey]) errs[leafKey] = msg;
      });
    }
  }
  setErrors(errs);
  const firstError = Object.values(errs)[0] ?? null;
  return { valid: Object.keys(errs).length === 0, firstError };
};

/**
 * Get tab-specific data from form
 */
export const getDonorTabData = (tabIndex: number, formData: Donation): any => {
  switch (tabIndex) {
    case 0: // Donor Profile
      return {
        donor_id: formData.donor_profile?.donor_id || "DON-AUTO",
        donor_name: formData.donor_name,
        alias_name: formData.donor_profile?.alias_name,
        donor_type: formData.donor_profile?.donor_type,
        source_acquisition: formData.source_acquisition,
        industry_sector: formData.industry_sector,
        preferred_cause: formData.preferred_cause,
        communication_preference:
          formData.donor_profile?.communication_preference,
        relationship_manager: formData.donor_profile?.relationship_manager,
        donor_since: formData.donor_profile?.donor_since,
        status: formData.donor_profile?.status,
        tags: formData.donor_profile?.tags,
        internal_notes: formData.donor_profile?.internal_notes,
      };
    case 1: // Contact & Compliance
      return {
        email: formData.contact_kyc?.email,
        mobile: formData.contact_kyc?.mobile,
        alternate_mobile: formData.contact_kyc?.alternate_mobile,
        website: formData.contact_kyc?.website,
        address: formData.contact_kyc?.address,
        city_id: formData.contact_kyc?.city_id,
        city: formData.contact_kyc?.city,
        state_id: formData.contact_kyc?.state_id,
        state: formData.contact_kyc?.state,
        country: formData.contact_kyc?.country,
        pincode: formData.contact_kyc?.pincode,
        pan_number: formData.contact_kyc?.pan_number,
        gst_number: formData.contact_kyc?.gst_number,
        tan_number: formData.contact_kyc?.tan_number,
        cin_number: formData.contact_kyc?.cin_number,
        fcra_registration_no: formData.contact_kyc?.fcra_registration_no,
        kyc_status: formData.contact_kyc?.kyc_status,
      };
    case 2: {
      // Bank & Financial Details
      const accounts = formData.bank_details?.bank_accounts || [];
      const primaryAccount =
        accounts.find((account: any) => account.primary) || accounts[0];
      const secondaryAccounts = accounts
        .filter((account: any) => account !== primaryAccount)
        .map((account: any) => ({
          ...account,
          branch: account.branch || account.branch_name || "",
          primary: false,
        }));

      if (primaryAccount) {
        return {
          bank_name: primaryAccount.bank_name,
          branch_name: primaryAccount.branch || primaryAccount.branch_name,
          account_holder_name: primaryAccount.account_holder_name,
          account_number: primaryAccount.account_number,
          ifsc_code: primaryAccount.ifsc_code,
          account_type: primaryAccount.account_type,
          upi_id: primaryAccount.upi_id,
          primary_account: true,
          bank_accounts: secondaryAccounts,
        };
      }

      return {
        bank_name: formData.bank_details?.bank_name,
        branch_name: formData.bank_details?.branch_name,
        account_holder_name: formData.bank_details?.account_holder_name,
        account_number: formData.bank_details?.account_number,
        ifsc_code: formData.bank_details?.ifsc_code,
        account_type: formData.bank_details?.account_type,
        upi_id: formData.bank_details?.upi_id,
        primary_account: formData.bank_details?.primary_account,
        bank_accounts: formData.bank_details?.bank_accounts || [],
      };
    }
    case 3: // Documents
      return (formData.documents || []).map((doc: any) => ({
        ...doc,
        file_url: doc.file_url || doc.file_name || "",
      }));
    case 4: // CSR Details
      return {
        csr_details: formData.csr_details || {},
        mou_details: formData.mou_details || {},
      };
    default:
      return {};
  }
};

/**
 * Merge static and database dropdown options
 */
export const mergeDropdownOptions = (staticOpts: any[], dbItems: any[]) => {
  const mapped = dbItems.map((item) => ({
    label: item.label,
    value: item.value,
  }));
  return [...staticOpts, ...mapped];
};

/**
 * Build dropdown options from donation_master by root category name
 */
export const buildMasterOptions = (
  masters: any[],
  rootCategoryName: string,
): { label: string; value: string }[] => {
  const active = masters.filter(
    (item) => !item.deleted_at && String(item.status || "A") !== "D",
  );
  const root = active.find(
    (item) =>
      item.parent_id === null &&
      String(item.type_name || item.donation_name || "").toLowerCase() ===
        rootCategoryName.toLowerCase(),
  );
  if (!root) return [];
  return active
    .filter((item) => Number(item.parent_id) === Number(root.id))
    .map((item) => ({
      label: String(item.type_name || item.donation_name || ""),
      value: String(item.type_name || item.donation_name || ""),
    }));
};
