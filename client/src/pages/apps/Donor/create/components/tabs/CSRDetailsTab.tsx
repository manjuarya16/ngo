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
import type { Props } from "@/interface/donationInterface";

const CSRDetailsTab: React.FC<Props> = (props) => {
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
    const csr = formData.csr_details || {};
    const mou = formData.mou_details || {};
    const chCsr = handleNestedChange("csr_details");
    const chMou = handleNestedChange("mou_details");

    return (
      <div>
        <SectionCard title="CSR Compliance & Obligation">
          <div className="grid md:grid-cols-3 gap-4 mb-4">
            <Field label="CSR Registration No *" error={errors.csr_registration_number}>
              <Input
                name="csr_registration_number"
                value={csr.csr_registration_number}
                onChange={chCsr}
                placeholder="CSR00012345"
                disabled={isView}
                className={errors.csr_registration_number ? "border-red-500" : ""}
              />
            </Field>
            <Field label="CSR Committee Contact Person *" error={errors.csr_committee_contact}>
              <Input
                name="csr_committee_contact"
                value={csr.csr_committee_contact}
                onChange={chCsr}
                placeholder="Name of contact"
                disabled={isView}
                className={errors.csr_committee_contact ? "border-red-500" : ""}
              />
            </Field>
            <Field label="Committee Contact Email *" error={errors.csr_committee_email}>
              <Input
                name="csr_committee_email"
                type="email"
                value={csr.csr_committee_email}
                onChange={chCsr}
                placeholder="csr@corporate.com"
                disabled={isView}
                className={errors.csr_committee_email ? "border-red-500" : ""}
              />
            </Field>
            <Field label="Financial Year">
              <Input
                name="financial_year"
                value={csr.financial_year}
                onChange={chCsr}
                placeholder="2025-26"
                disabled={isView}
              />
            </Field>
            <Field label="Annual CSR Obligation Amount">
              <Input
                name="annual_csr_obligation"
                type="number"
                value={csr.annual_csr_obligation}
                onChange={chCsr}
                placeholder="Obligation in INR"
                disabled={isView}
              />
            </Field>
            <Field label="Budget Allocation (to this NGO)">
              <Input
                name="csr_budget_allocation"
                type="number"
                value={csr.csr_budget_allocation}
                onChange={chCsr}
                placeholder="Budget in INR"
                disabled={isView}
              />
            </Field>
            <Field label="Schedule VII Focus Area *" error={errors.schedule_vii_category}>
              <Select
                name="schedule_vii_category"
                value={csr.schedule_vii_category}
                onChange={chCsr}
                options={SCHEDULE_VII}
                placeholder="Select category"
                disabled={isView}
                className={errors.schedule_vii_category ? "border-red-500" : ""}
              />
            </Field>
            <Field label="Last CSR Report Received">
              <Input
                name="last_csr_report_received_date"
                type="date"
                value={csr.last_csr_report_received_date}
                onChange={chCsr}
                disabled={isView}
              />
            </Field>
            <Field label="Next CSR Report Due Date">
              <Input
                name="next_csr_report_due_date"
                type="date"
                value={csr.next_csr_report_due_date}
                onChange={chCsr}
                disabled={isView}
              />
            </Field>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Impact Assessment Required">
              <Select
                name="impact_assessment_required"
                value={csr.impact_assessment_required}
                onChange={chCsr}
                options={YES_NO}
                disabled={isView}
              />
            </Field>
            <Field label="CSR Remarks/Scope focus">
              <Textarea
                name="csr_remarks"
                value={csr.csr_remarks}
                onChange={chCsr}
                placeholder="Describe focus areas..."
                disabled={isView}
              />
            </Field>
          </div>
        </SectionCard>

        <SectionCard title="MOU Signoff Details">
          <div className="grid md:grid-cols-3 gap-4 mb-4">
            <Field label="MOU Reference Number *" error={errors.mou_reference_number}>
              <Input
                name="mou_reference_number"
                value={mou.mou_reference_number}
                onChange={chMou}
                placeholder="MOU-2026-001"
                disabled={isView}
                className={errors.mou_reference_number ? "border-red-500" : ""}
              />
            </Field>
            <Field label="MOU Date">
              <Input
                name="mou_date"
                type="date"
                value={mou.mou_date}
                onChange={chMou}
                disabled={isView}
              />
            </Field>
            <Field label="MOU Valid Till">
              <Input
                name="mou_valid_till"
                type="date"
                value={mou.mou_valid_till}
                onChange={chMou}
                disabled={isView}
              />
            </Field>
            <Field label="Reporting Frequency">
              <Select
                name="reporting_frequency"
                value={mou.reporting_frequency}
                onChange={chMou}
                options={[
                  { label: "Monthly", value: "Monthly" },
                  { label: "Quarterly", value: "Quarterly" },
                  { label: "Half-Yearly", value: "Half-Yearly" },
                  { label: "Yearly", value: "Yearly" },
                ]}
                disabled={isView}
              />
            </Field>
            <Field label="Next Report Due">
              <Input
                name="next_report_due_date"
                type="date"
                value={mou.next_report_due_date}
                onChange={chMou}
                disabled={isView}
              />
            </Field>
          </div>
          <Field label="MOU Focus Areas & Description">
            <Textarea
              name="mou_focus_areas"
              value={mou.mou_focus_areas}
              onChange={chMou}
              placeholder="Describe MOU obligations..."
              disabled={isView}
            />
          </Field>
        </SectionCard>
      </div>
    );
  };

  return render();
};

export default CSRDetailsTab;
