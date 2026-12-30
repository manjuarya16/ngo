import type { UseFormRegister, FieldErrors } from "react-hook-form";
import type { VolunteerFormData } from "@/schemas/volunteerSchema";
import { SERVER_URL } from "@/config";
import {
  Field,
  SectionTitle,
  makeRenderSelect,
  makeRenderFieldErrors,
  makeInputCls,
} from "./components";
import { readonlyCls } from "./style";
import type { VolunteerMaster } from "@/interface/volunteerMasterInterface";

interface RegistrationTabProps {
  volunteerMasters: VolunteerMaster[];
  register: UseFormRegister<VolunteerFormData>;
  errors: FieldErrors<VolunteerFormData>;
  trigger: any;
  isEdit: boolean;
  nextCode: string;
  volunteerCode?: string;
  stateId?: number;
  states: Array<any>;
  cities: Array<any>;
  watchCityId: any;
  watchIdProofType?: string;
  branchOptions: Array<{ id: number | string; name: string }>;
  departmentOptions: Array<{ id: number | string; name: string }>;
  users: Array<any>;
  onStateChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onCityChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onNextTab: () => void;
  onCancel: () => void;
  existingIdProof?: string;
  existingAgreement?: string;
  existingPoliceVerification?: string;
}

const RegistrationTab = ({
  volunteerMasters,
  register,
  errors,
  trigger,
  isEdit,
  nextCode,
  volunteerCode,
  stateId,
  states,
  cities,
  watchCityId,
  watchIdProofType,
  branchOptions,
  departmentOptions,
  users,
  onStateChange,
  onCityChange,
  existingIdProof,
  existingAgreement,
  existingPoliceVerification,
}: RegistrationTabProps) => {
  const renderSelect = makeRenderSelect(register, errors);
  const renderFieldErrors = makeRenderFieldErrors(errors);
  const cls = makeInputCls(errors);

  const getIdNumberPlaceholder = (type?: string) => {
    const t = (type || "").toLowerCase().trim();
    if (t.includes("aadhaar")) return "12-digit Aadhaar Number (e.g. 123456789012)";
    if (t.includes("pan")) return "10-character PAN (e.g. ABCDE1234F)";
    if (t.includes("voter")) return "10-character Voter ID (e.g. ABC1234567)";
    if (t.includes("passport")) return "8-character Passport Number (e.g. A1234567)";
    if (t.includes("driving") || t.includes("licence") || t.includes("license")) return "Driving Licence No (e.g. MH1420110012345)";
    return "ID number";
  };

  const getIdNumberMaxLength = (type?: string) => {
    const t = (type || "").toLowerCase().trim();
    if (t.includes("aadhaar")) return 12;
    if (t.includes("pan")) return 10;
    if (t.includes("voter")) return 10;
    if (t.includes("passport")) return 8;
    if (t.includes("driving") || t.includes("licence") || t.includes("license")) return 20;
    return 50;
  };

  const handleViewFile = (e: React.MouseEvent<HTMLAnchorElement>, url: string) => {
    if (url.startsWith("data:")) {
      e.preventDefault();
      try {
        const arr = url.split(',');
        const mimeMatch = arr[0].match(/:(.*?);/);
        if (!mimeMatch) return;
        const mime = mimeMatch[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank');
      } catch (err) {
        console.error("Error viewing base64 file", err);
      }
    }
  };

  const getOptions = (type: string) =>
    volunteerMasters
      .filter((m) => m.master_type === type && m.is_active)
      .map((m) => ({ label: m.name, value: m.name }));

  return (
    <>
      {/* ── Basic Identity ── */}
      <SectionTitle title="Basic Identity" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="Volunteer Code (auto)">
          <input
            type="text"
            className={readonlyCls}
            readOnly
            {...register("volunteer_code")}
            value={isEdit ? volunteerCode || "" : nextCode}
          />
        </Field>
        <Field label="Volunteer Type">
          {renderSelect("volunteer_type", getOptions("volunteer_type"))}
          {renderFieldErrors("volunteer_type")}
        </Field>
        <Field label="Referral Source">
          {renderSelect("referral_source", getOptions("referral_source"))}
          {renderFieldErrors("referral_source")}
        </Field>
      </div>

      {/* ── Personal Details ── */}
      <SectionTitle title="Personal Details" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="First Name" required>
          <input
            type="text"
            className={cls("first_name")}
            placeholder="First name"
            {...register("first_name")}
            onKeyDown={(e) => {
              if (e.key === " ") e.preventDefault();
            }}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^a-zA-Z]/g, "");
            }}
            onPaste={(e) => {
              const text = e.clipboardData?.getData("text") || "";
              const cleaned = text.replace(/[^a-zA-Z]/g, "");
              e.preventDefault();
              const input = e.target as HTMLInputElement;
              input.value = cleaned;
              const evt = new Event("input", { bubbles: true });
              input.dispatchEvent(evt);
            }}
          />
          {renderFieldErrors("first_name")}
        </Field>
        <Field label="Last Name" required>
          <input
            type="text"
            className={cls("last_name")}
            placeholder="Last name"
            {...register("last_name")}
            onKeyDown={(e) => {
              if (e.key === " ") e.preventDefault();
            }}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^a-zA-Z]/g, "");
            }}
            onPaste={(e) => {
              const text = e.clipboardData?.getData("text") || "";
              const cleaned = text.replace(/[^a-zA-Z]/g, "");
              e.preventDefault();
              const input = e.target as HTMLInputElement;
              input.value = cleaned;
              const evt = new Event("input", { bubbles: true });
              input.dispatchEvent(evt);
            }}
          />
          {renderFieldErrors("last_name")}
        </Field>
        <Field label="Date of Birth">
          <input
            type="date"
            className={cls("date_of_birth")}
            {...register("date_of_birth")}
          />
          {renderFieldErrors("date_of_birth")}
        </Field>
        <Field label="Gender">
          {renderSelect("gender", getOptions("gender"))}
          {renderFieldErrors("gender")}
        </Field>
        <Field label="Blood Group">
          {renderSelect("blood_group", getOptions("blood_group"))}
          {renderFieldErrors("blood_group")}
        </Field>
        <Field label="Languages Known">
          <input
            type="text"
            className={cls("languages_known")}
            placeholder="e.g. Marathi, Hindi, English"
            {...register("languages_known")}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^a-zA-Z\s,]/g, "");
            }}
          />
          {renderFieldErrors("languages_known")}
        </Field>
        <div className="col-span-3 grid md:grid-cols-3 gap-4">
          <Field label="ID Proof Type" required>
            <select
              className={cls("id_proof_type")}
              {...register("id_proof_type")}
              onChange={(e) => {
                register("id_proof_type").onChange(e);
                trigger("id_number");
              }}
            >
              <option value="">Select ID Proof Type</option>
              <option value="Aadhaar card">Aadhaar card</option>
              <option value="Voter ID">Voter ID</option>
              <option value="Passport">Passport</option>
              <option value="Driving licence">Driving licence</option>
              <option value="College ID">College ID</option>
              <option value="Employee ID">Employee ID</option>
              <option value="PAN card">PAN card</option>
            </select>
            {renderFieldErrors("id_proof_type")}
          </Field>
          <Field label="ID Number" required>
            <input
              type="text"
              className={cls("id_number")}
              placeholder={getIdNumberPlaceholder(watchIdProofType)}
              maxLength={getIdNumberMaxLength(watchIdProofType)}
              {...register("id_number")}
              onInput={(e) => {
                const input = e.target as HTMLInputElement;
                const t = (watchIdProofType || "").toLowerCase().trim();
                if (t.includes("aadhaar")) {
                  input.value = input.value.replace(/[^0-9]/g, "");
                } else if (t.includes("pan") || t.includes("voter") || t.includes("passport")) {
                  input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
                }
              }}
            />
            {renderFieldErrors("id_number")}
          </Field>
          <Field label="ID Proof Photo" required={!isEdit}>
            <input
              type="file"
              className={cls("id_proof_file")}
              accept="image/*,application/pdf"
              {...register("id_proof_file" as any)}
            />
            {renderFieldErrors("id_proof_file")}
            {isEdit && existingIdProof && (
              <a
                href={existingIdProof.startsWith("data:") ? "#" : `${SERVER_URL}${existingIdProof}`}
                onClick={(e) => existingIdProof.startsWith("data:") ? handleViewFile(e, existingIdProof) : undefined}
                target="_blank"
                rel="noreferrer"
                className="text-blue-500 text-sm mt-1 block"
              >
                View uploaded ID proof
              </a>
            )}
          </Field>
        </div>
        <Field label="Nationality" required>
          {renderSelect("nationality", getOptions("nationality"))}
          {renderFieldErrors("nationality")}
        </Field>
        <Field label="Mother Tongue" required>
          <input
            type="text"
            className={cls("mother_tongue")}
            placeholder="e.g. Marathi, Hindi"
            {...register("mother_tongue")}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^a-zA-Z\s,]/g, "");
            }}
          />
          {renderFieldErrors("mother_tongue")}
        </Field>
        <Field label="Religion" required>
          {renderSelect("religion", getOptions("religion"))}
          {renderFieldErrors("religion")}
        </Field>
      </div>

      {/* ── Contact & Address ── */}
      <SectionTitle title="Contact & Address" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="Mobile" required>
          <input
            type="tel"
            className={cls("mobile")}
            placeholder="10-digit number"
            {...register("mobile")}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^0-9]/g, "");
            }}
          />
          {renderFieldErrors("mobile")}
        </Field>
        <Field label="Email" required>
          <input
            type="email"
            className={cls("email")}
            placeholder="Primary email"
            {...register("email")}
          />
          {renderFieldErrors("email")}
        </Field>
        {!isEdit && (
          <Field label="Password" required>
            <input
              type="password"
              className={cls("password")}
              placeholder="Min 8, Max 50 characters"
              maxLength={50}
              autoComplete="new-password"
              {...register("password" as any)}
            />
            {renderFieldErrors("password")}
          </Field>
        )}
        <Field label="WhatsApp Number">
          <input
            type="tel"
            className={cls("whatsapp_number")}
            placeholder="If different from mobile"
            {...register("whatsapp_number")}
          />
          {renderFieldErrors("whatsapp_number")}
        </Field>
        <Field label="Street">
          <input
            type="text"
            className={cls("address")}
            placeholder="House number, street, landmark"
            {...register("address" as any)}
          />
          {renderFieldErrors("address")}
        </Field>
        <Field label="State">
          <select
            className={cls("state_id")}
            value={stateId != null ? String(stateId) : ""}
            onChange={onStateChange}
          >
            <option value="">Select a state</option>
            {states.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.name}
              </option>
            ))}
          </select>
          {renderFieldErrors("state_id")}
        </Field>
        <Field label="City">
          <select
            className={cls("city_id")}
            value={watchCityId != null ? String(watchCityId) : ""}
            onChange={onCityChange}
          >
            <option value="">Select a city</option>
            {cities.length === 0 && (
              <option value="" disabled>
                No cities available
              </option>
            )}
            {cities.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name || c.city || c.id}
              </option>
            ))}
          </select>
          {renderFieldErrors("city_id")}
        </Field>
        <Field label="Pincode">
          <input
            type="text"
            className={cls("pincode")}
            placeholder="6 digits"
            {...register("pincode")}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^0-9]/g, "");
            }}
          />
          {renderFieldErrors("pincode")}
        </Field>

        <Field label="Country">
          <select
            className={cls("country")}
            {...register("country" as any)}
          >
            <option value="">Select Country</option>
            <option value="India">India</option>
            <option value="Other">Other</option>
          </select>
          {renderFieldErrors("country")}
        </Field>
        <Field label="Address Type">
          <select
            className={cls("address_type")}
            {...register("address_type" as any)}
          >
            <option value="home">Home</option>
            <option value="work">Work</option>
            <option value="other">Other</option>
          </select>
          {renderFieldErrors("address_type")}
        </Field>
        <Field label="Travel Radius (km)">
          <input
            type="text"
            className={cls("travel_radius_km")}
            placeholder="Max km willing to travel"
            {...register("travel_radius_km", { valueAsNumber: true })}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^0-9]/g, "");
            }}
          />
          {renderFieldErrors("travel_radius_km")}
        </Field>
      </div>

      {/* ── Professional Background ── */}
      <SectionTitle title="Professional Background" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="Occupation" required>
          {renderSelect("occupation", getOptions("occupation"))}
          {renderFieldErrors("occupation")}
        </Field>
        <Field label="Organisation / Institution">
          <input
            type="text"
            className={cls("organisation_institution")}
            placeholder="Employer or college name"
            {...register("organisation_institution")}
          />
          {renderFieldErrors("organisation_institution")}
        </Field>
        <Field label="Highest Qualification">
          {renderSelect("highest_qualification", getOptions("qualification"))}
          {renderFieldErrors("highest_qualification")}
        </Field>
        <Field label="Designation / Year of Study" required>
          <input
            type="text"
            className={cls("designation_year_of_study")}
            placeholder="e.g. Manager, 2nd year"
            {...register("designation_year_of_study")}
          />
          {renderFieldErrors("designation_year_of_study")}
        </Field>
        <Field label="Years of Experience" required>
          <input
            type="text"
            className={cls("years_of_experience")}
            placeholder="Number of years"
            {...register("years_of_experience", { valueAsNumber: true })}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^0-9]/g, "");
            }}
          />
          {renderFieldErrors("years_of_experience")}
        </Field>
        <Field label="Professional Licence / Reg. No." required>
          <input
            type="text"
            className={cls("professional_licence_no")}
            placeholder="License/registration number"
            {...register("professional_licence_no")}
            maxLength={100}
          />
          {renderFieldErrors("professional_licence_no")}
        </Field>
        <Field label="Professional Registration">
          <input
            type="text"
            className={cls("any_professional_registration")}
            placeholder="e.g. Bar Council, Medical Council"
            {...register("any_professional_registration")}
            maxLength={255}
          />
          {renderFieldErrors("any_professional_registration")}
        </Field>
        <Field label="Software / Digital Tools">
          <input
            type="text"
            className={cls("software_digital_tools")}
            placeholder="e.g. MS Office, Adobe Creative Suite"
            {...register("software_digital_tools")}
            maxLength={255}
          />
          {renderFieldErrors("software_digital_tools")}
        </Field>
        <Field label="Has Own Vehicle" required>
          {renderSelect("has_own_vehicle", getOptions("has_own_vehicle"))}
          {renderFieldErrors("has_own_vehicle")}
        </Field>
      </div>

      {/* ── Emergency Contact ── */}
      <SectionTitle title="Emergency Contact" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="Contact Name" required>
          <input
            type="text"
            className={cls("emergency_contact_name")}
            {...register("emergency_contact_name")}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^a-zA-Z\s]/g, "");
            }}
          />
          {renderFieldErrors("emergency_contact_name")}
        </Field>
        <Field label="Relationship">
          <input
            type="text"
            className={cls("emergency_contact_relation")}
            placeholder="e.g. Father, Spouse"
            {...register("emergency_contact_relation")}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^a-zA-Z\s]/g, "");
            }}
          />
          {renderFieldErrors("emergency_contact_relation")}
        </Field>
        <Field label="Contact Phone" required>
          <input
            type="tel"
            className={cls("emergency_contact_phone")}
            {...register("emergency_contact_phone")}
            onInput={(e) => {
              const input = e.target as HTMLInputElement;
              input.value = input.value.replace(/[^0-9]/g, "");
            }}
          />
          {renderFieldErrors("emergency_contact_phone")}
        </Field>
      </div>

      {/* ── Agreements & Compliance ── */}
      <SectionTitle title="Agreements & Compliance" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="Volunteer Agreement Signed">
          {renderSelect("agreement_signed", getOptions("agreement_signed"))}
          {renderFieldErrors("agreement_signed")}
        </Field>
        <Field label="Agreement Date">
          <input
            type="date"
            className={cls("agreement_date")}
            {...register("agreement_date")}
          />
          {renderFieldErrors("agreement_date")}
        </Field>
        <Field label="Agreement Document">
          <input
            type="file"
            className={cls("agreement_document")}
            accept=".pdf,.doc,.docx"
            {...register("agreement_document")}
          />
          {renderFieldErrors("agreement_document")}
          {isEdit && existingAgreement && (
            <div className="mt-2 text-sm text-blue-600 dark:text-blue-400">
              <a 
                href={existingAgreement.startsWith("data:") ? "#" : `${SERVER_URL}${existingAgreement}`} 
                onClick={(e) => existingAgreement.startsWith("data:") ? handleViewFile(e, existingAgreement) : undefined}
                target="_blank" 
                rel="noreferrer" 
                className="underline"
              >
                View Current File
              </a>
            </div>
          )}
        </Field>
        <Field label="Police Verification">
          {renderSelect("police_verification", getOptions("police_verification"))}
          {renderFieldErrors("police_verification")}
        </Field>
        <Field label="Police Verification Date" required>
          <input
            type="date"
            className={cls("police_verification_date")}
            {...register("police_verification_date")}
          />
          {renderFieldErrors("police_verification_date")}
        </Field>
        <Field label="Police Verification Document">
          <input
            type="file"
            className={cls("police_verification_file")}
            accept="image/*,application/pdf"
            {...register("police_verification_file" as any)}
          />
          {renderFieldErrors("police_verification_file")}
          {isEdit && existingPoliceVerification && (
            <div className="mt-2 text-sm text-blue-600 dark:text-blue-400">
              <a 
                href={existingPoliceVerification.startsWith("data:") ? "#" : `${SERVER_URL}${existingPoliceVerification}`} 
                onClick={(e) => existingPoliceVerification.startsWith("data:") ? handleViewFile(e, existingPoliceVerification) : undefined}
                target="_blank" 
                rel="noreferrer" 
                className="underline"
              >
                View Current File
              </a>
            </div>
          )}
        </Field>
        <Field label="Photo & Media Consent">
          {renderSelect("photo_media_consent", getOptions("photo_media_consent"))}
          {renderFieldErrors("photo_media_consent")}
        </Field>
        <Field label="POCSO / Child Safeguarding">
          {renderSelect("pocso_training", getOptions("pocso_training"))}
          {renderFieldErrors("pocso_training")}
        </Field>
        <Field label="NDA / Confidentiality Signed" required>
          {renderSelect("nda_confidentiality_signed", getOptions("nda_confidentiality_signed"))}
          {renderFieldErrors("nda_confidentiality_signed")}
        </Field>
      </div>

      {/* ── Enrolment & Status ── */}
      <SectionTitle title="Enrolment & Status" />
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="Branch">
          <select
            className={cls("branch_id")}
            {...register("branch_id", { valueAsNumber: true })}
          >
            <option value="">— select branch —</option>
            {branchOptions.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          {renderFieldErrors("branch_id")}
        </Field>
        <Field label="Department">
          <select
            className={cls("department_id")}
            {...register("department_id", { valueAsNumber: true })}
          >
            <option value="">— select department —</option>
            {departmentOptions.map((d: any) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          {renderFieldErrors("department_id")}
        </Field>
        <Field label="Joining Date" required={!isEdit}>
          <input
            type="date"
            className={isEdit ? readonlyCls : cls("joining_date")}
            readOnly={isEdit}
            {...register("joining_date")}
          />
          {renderFieldErrors("joining_date")}
        </Field>
        <Field label="Status" required>
          <select className={cls("status")} {...register("status")}>
            {getOptions("status").map((s) => (
              <option key={s.value} value={s.value}>
                {s.label.replace("_", " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
              </option>
            ))}
          </select>
          {renderFieldErrors("status")}
        </Field>
        <Field label="Exit Reason (if applicable)">
          <select className={cls("exit_reason")} {...register("exit_reason")}>
            <option value="">—</option>
            {getOptions("exit_reason").map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
          {renderFieldErrors("exit_reason")}
        </Field>
        <Field label="Exit Date (if applicable)">
          <input
            type="date"
            className={cls("exit_date")}
            {...register("exit_date")}
          />
          {renderFieldErrors("exit_date")}
        </Field>
        <Field label="Coordinator">
          <select
            className={cls("coordinator_user_id")}
            {...register("coordinator_user_id", {
              setValueAs: (v) => (v === "" ? null : Number(v)),
            })}
          >
            <option value="">Select Coordinator</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name || u.first_name || u.email}
              </option>
            ))}
          </select>
          {renderFieldErrors("coordinator_user_id")}
        </Field>
        <Field label="Coordinator Notes" colSpan={2}>
          <textarea
            className={cls("coordinator_notes")}
            rows={2}
            placeholder="Internal notes — strengths, concerns, observations"
            {...register("coordinator_notes")}
          />
          {renderFieldErrors("coordinator_notes")}
        </Field>
      </div>
    </>
  );
};

export default RegistrationTab;
