import React from "react";
import { showErrorAlert } from "@/utils/swalAlert";
import { Field, Input, Select, Textarea, SectionCard } from "../FormComponents";
import {
  ACCOUNT_TYPES,
  COMM_PREFS,
  DOCUMENT_TYPES,
  SCHEDULE_VII,
  STATUSES_GENERAL,
  YES_NO,
  emptyBankDraft,
  emptyDocumentDraft,
  hasBankDraftValue,
  isImageFile,
} from "../constants";
import type { Donation, Props } from "@/interface/donationInterface";

const ContactComplianceTab: React.FC<Props> = (props) => {
  const {
    formData,
    setFormData,
    errors,
    isView,
    handleChange,
    handleNestedChange,
    mergeOpts,
    selectedStateId,
    handleStateSelect,
    states,
    handleCitySelect,
    cities,
    bankDraft,
    setBankDraft,
    editingBankIndex,
    setEditingBankIndex,
    documentDraft,
    setDocumentDraft,
    editingDocumentIndex,
    setEditingDocumentIndex,
  } = props;

  const render = () => {
    const contact_kyc = formData.contact_kyc || {};
    const handleContactKycChange = handleNestedChange("contact_kyc");
    return (
      <SectionCard title="Contact & Compliance">
        <h6 className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-4">
          Contact Information
        </h6>
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <Field label="Email" required error={errors.email}>
            <Input
              name="email"
              type="email"
              value={contact_kyc.email}
              onChange={handleContactKycChange}
              placeholder="email@example.com"
              disabled={isView}
            />
          </Field>
          <Field label="Mobile" required error={errors.mobile}>
            <Input
              name="mobile"
              value={contact_kyc.mobile}
              onChange={handleContactKycChange}
              placeholder="+91 XXXXX XXXXX"
              disabled={isView}
            />
          </Field>
          <Field label="Alternate Mobile" error={errors.alternate_mobile}>
            <Input
              name="alternate_mobile"
              value={contact_kyc.alternate_mobile}
              onChange={handleContactKycChange}
              placeholder="+91 XXXXX XXXXX"
              disabled={isView}
            />
          </Field>
          {(formData.donor_profile?.donor_type?.toLowerCase() === "government" || formData.donor_profile?.donor_type?.toLowerCase() === "csr" || formData.donor_profile?.donor_type?.toLowerCase() === "governement") && (
            <Field label="Website">
              <Input
                name="website"
                value={contact_kyc.website}
                onChange={handleContactKycChange}
                placeholder="example.org"
                disabled={isView}
              />
            </Field>
          )}
          <Field label="Address" required error={errors.address}>
            <Input
              name="address"
              value={contact_kyc.address}
              onChange={handleContactKycChange}
              placeholder="Street address..."
              disabled={isView}
            />
          </Field>
          <Field label="State" required error={errors.state}>
            <select
              id="state"
              name="state"
              value={selectedStateId}
              onChange={handleStateSelect}
              disabled={isView}
              className="form-select w-full text-sm"
            >
              <option value="">Select State</option>
              {states.map((state: any) => (
                <option key={state.id} value={state.value}>
                  {state.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="City" required error={errors.city}>
            <select
              id="city"
              name="city"
              value={contact_kyc.city_id ? String(contact_kyc.city_id) : ""}
              onChange={handleCitySelect}
              disabled={isView || !selectedStateId}
              className="form-select w-full text-sm"
            >
              <option value="">Select City</option>
              {cities.map((city: any) => (
                <option key={city.id} value={city.value}>
                  {city.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Country" required error={errors.country}>
            <Input
              name="country"
              value={contact_kyc.country}
              onChange={handleContactKycChange}
              placeholder="Country"
              disabled={isView}
            />
          </Field>
          <Field label="Pincode" error={errors.pincode}>
            <Input
              name="pincode"
              value={contact_kyc.pincode}
              onChange={handleContactKycChange}
              placeholder="400001"
              disabled={isView}
            />
          </Field>
        </div>
        <h6 className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          KYC Details
        </h6>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="PAN Number" error={errors.pan_number}>
            <Input
              name="pan_number"
              value={contact_kyc.pan_number}
              onChange={handleContactKycChange}
              placeholder="AAACT2319H"
              disabled={isView}
            />
          </Field>
          <Field label="GST Number" error={errors.gst_number}>
            <Input
              name="gst_number"
              value={contact_kyc.gst_number}
              onChange={handleContactKycChange}
              placeholder="27AAACT2319H1Z4"
              disabled={isView}
            />
          </Field>
          <Field label="TAN Number" error={errors.tan_number}>
            <Input
              name="tan_number"
              value={contact_kyc.tan_number}
              onChange={handleContactKycChange}
              placeholder="AAAA0000A"
              disabled={isView}
            />
          </Field>
          <Field label="CIN Number">
            <Input
              name="cin_number"
              value={contact_kyc.cin_number}
              onChange={handleContactKycChange}
              placeholder="L22210MH1995PLC084781"
              disabled={isView}
            />
          </Field>
          <Field label="FCRA Registration No">
            <Input
              name="fcra_registration_no"
              value={contact_kyc.fcra_registration_no}
              onChange={handleContactKycChange}
              placeholder="FCRA Reg No"
              disabled={isView}
            />
          </Field>
          <Field label="KYC Status">
            <Select
              name="kyc_status"
              value={contact_kyc.kyc_status}
              onChange={handleContactKycChange}
              options={[
                { label: "Verified", value: "Verified" },
                { label: "Pending", value: "Pending" },
                { label: "Rejected", value: "Rejected" },
              ]}
              disabled={isView}
            />
          </Field>
        </div>
      </SectionCard>
    );
  };

  return render();
};

export default ContactComplianceTab;
