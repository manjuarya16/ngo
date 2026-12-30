import React, { useEffect } from "react";
import { showErrorAlert } from "@/utils/swalAlert";
import { Field, Input, Select, Textarea, SectionCard } from "../FormComponents";
import useUserStore from "@/store/userStore";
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

const DonorProfileTab: React.FC<Props> = (props) => {
  const {
    formData,
    setFormData,
    errors,
    isView,
    handleChange,
    handleNestedChange,
    mergeOpts,
    sourceAcquisitionOptions,
    industrySectorOptions,
    preferredCauseOptions,
    donationTypeOptions,
  } = props;

  const { users, fetchUsers } = useUserStore();

  useEffect(() => {
    fetchUsers(1, 200);
  }, []);

  const userOptions = (users || []).map((u: any) => ({
    label: u.name,
    value: u.name,
  }));

  const render = () => {
    const dp = formData.donor_profile || {};
    const ch = handleNestedChange("donor_profile");
    return (
      <SectionCard title="Donor Profile">
        <h6 className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-4">
          Basic Information
        </h6>
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <Field label="Donor Code" required error={errors.donor_id}>
            <Input
              name="donor_id"
              value={dp.donor_id}
              onChange={ch}
              placeholder="Auto generated"
              disabled
            />
          </Field>
          <Field label="Donor Name" required error={errors.donor_name}>
            <Input
              name="donor_name"
              value={formData.donor_name}
              onChange={handleChange}
              placeholder="Enter Donor Name"
              disabled={isView}
            />
          </Field>

          <Field label="Donor Type" required error={errors.donor_type}>
            <Select
              name="donor_type"
              value={dp.donor_type}
              onChange={ch}
              options={donationTypeOptions}
              placeholder="Select Donor Type"
              disabled={isView}
            />
          </Field>
          <Field label="Source Acquisition" required error={errors.source_acquisition}>
            <Select
              name="source_acquisition"
              value={formData.source_acquisition}
              onChange={handleChange}
              options={sourceAcquisitionOptions}
              placeholder="Select Source"
              disabled={isView}
            />
          </Field>
          {(dp.donor_type?.toLowerCase() === "government" || dp.donor_type?.toLowerCase() === "csr" || dp.donor_type?.toLowerCase() === "governement") && (
            <Field label="Industry Sector" error={errors.industry_sector}>
              <Select
                name="industry_sector"
                value={formData.industry_sector}
                onChange={handleChange}
                options={industrySectorOptions}
                placeholder="Select Industry"
                disabled={isView}
              />
            </Field>
          )}
          <Field label="Preferred Cause" required error={errors.preferred_cause}>
            <Select
              name="preferred_cause"
              value={formData.preferred_cause}
              onChange={handleChange}
              options={preferredCauseOptions}
              placeholder="Select Cause"
              disabled={isView}
            />
          </Field>
          <Field label="Communication Preference">
            <Select
              name="communication_preference"
              value={dp.communication_preference}
              onChange={ch}
              options={mergeOpts(COMM_PREFS, "communication_preference")}
              placeholder="Select Preference"
              disabled={isView}
            />
          </Field>
          <Field label="Relationship Manager">
            <Select
              name="relationship_manager"
              value={dp.relationship_manager}
              onChange={ch}
              options={userOptions}
              placeholder="Select Relationship Manager"
              disabled={isView}
            />
          </Field>
          <Field label="Donor Since">
            <Input
              name="donor_since"
              type="date"
              value={dp.donor_since}
              onChange={ch}
              max={new Date().toISOString().slice(0, 10)}
              disabled={isView}
            />
          </Field>
          <Field label="Status">
            <Select
              name="status"
              value={dp.status}
              onChange={ch}
              options={STATUSES_GENERAL}
              placeholder="Select Status"
              disabled={isView}
            />
          </Field>

        </div>
        <Field label="Internal Notes">
          <Input
            name="internal_notes"
            value={dp.internal_notes}
            onChange={ch}
            placeholder="Important CSR partner..."
            disabled={isView}
          />
        </Field>
      </SectionCard>
    );
  };

  return render();
};

export default DonorProfileTab;
