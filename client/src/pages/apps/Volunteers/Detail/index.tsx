import { PageBreadcrumb } from "../../../../components";
import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useVolunteerStore } from "@/store/volunteerStore";
import { useBranchStore, useDepartmentStore } from "@/store";
import { SERVER_URL } from "@/config";

/* ── Status badge classes ── */
const statusPill: Record<string, string> = {
  active:
    "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  inactive: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
  on_hold:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  exited: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

/* ── Avatar color helper ── */
const avatarColors = [
  "bg-blue-500",
  "bg-green-500",
  "bg-purple-500",
  "bg-orange-500",
  "bg-pink-500",
  "bg-teal-500",
  "bg-indigo-500",
  "bg-rose-500",
];
const getAvatarColor = (id?: number) =>
  !id ? "bg-gray-400" : avatarColors[id % avatarColors.length];

/* ── Read-only field ── */
const Field = ({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode;
}) => (
  <div>
    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
    <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
      {value === true ? "Yes" : value === false ? "No" : value || "—"}
    </div>
  </div>
);

/* ── Section card ── */
const Section = ({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: string;
  children: React.ReactNode;
}) => (
  <div className="card p-6">
    <div className="flex justify-between items-center mb-6">
      <p className="card-title">{title}</p>
      {icon && (
        <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700 w-9 h-9">
          <i className={icon}></i>
        </div>
      )}
    </div>
    <div className="grid md:grid-cols-2 gap-6">{children}</div>
  </div>
);

/* ── Main component ── */
const VolunteersDetail = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");
  const { selectedVolunteer: v, loading, clearSelected, fetchVolunteerById } = useVolunteerStore();
  const { branches, getBranches } = useBranchStore();
  const { departments, fetchDepartments } = useDepartmentStore();

  useEffect(() => {
    clearSelected();
    getBranches();
    fetchDepartments();
    if (id) {
      fetchVolunteerById(Number(id));
    }
    return () => clearSelected();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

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

  const branchDisplay = (() => {
    if (v?.branch_name) return v.branch_name;
    if (!v?.branch_id) return "";
    const b = branches.find((br: any) => br.id === Number(v.branch_id));
    return b?.name || "";
  })();

  const departmentDisplay = (() => {
    if (v?.department_name) return v.department_name;
    if (!v?.department_id) return "";
    const d = departments.find(
      (dep: any) => dep.id === Number(v.department_id),
    );
    return d?.name || "";
  })();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-2 text-gray-400">
          <i className="mgc_loading_4_line text-3xl animate-spin"></i>
          <span className="text-sm">Loading volunteer…</span>
        </div>
      </div>
    );
  }

  if (!v) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-2 text-gray-400">
          <i className="mgc_user_3_line text-4xl"></i>
          <span className="text-sm">Volunteer not found.</span>
        </div>
      </div>
    );
  }

  const initials =
    ((v.first_name || "")[0] || "") + ((v.last_name || "")[0] || "");

  return (
    <>
      <PageBreadcrumb
        title="Volunteer Detail"
        name="Volunteer Detail"
        breadCrumbItems={["Apps", "Volunteers", "Detail"]}
      />

      <div className="grid lg:grid-cols-4 gap-6">
        {/* ── LEFT: Profile card ── */}
        <div className="col-span-1">
          <div className="card p-6 flex flex-col items-center gap-4">
            {/* Replace the initials div with this */}
            {v.profile_img ? (
              <img
                src={v.profile_img}
                alt={`${v.first_name} ${v.last_name}`}
                className="w-24 h-24 rounded-full object-cover"
              />
            ) : (
              <div
                className={`w-24 h-24 rounded-full flex items-center justify-center text-white text-2xl font-bold ${getAvatarColor(v.id)}`}
              >
                {initials.toUpperCase() || "?"}
              </div>
            )}

            <p className="text-base font-semibold text-gray-800 dark:text-gray-200">
              {v.first_name} {v.last_name}
            </p>
            {v.volunteer_code && (
              <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                {v.volunteer_code}
              </span>
            )}
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                statusPill[v.status || ""] ||
                "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              {(v.status || "unknown")
                .replace("_", " ")
                .replace(/\b\w/g, (l) => l.toUpperCase())}
            </span>
          </div>
        </div>

        {/* ── RIGHT: Detail cards ── */}
        <div className="lg:col-span-3 space-y-6">
          {/* Basic Identity */}
          <Section title="Basic Identity" icon="mgc_user_3_line">
            <Field label="Volunteer Code" value={v.volunteer_code} />
            <Field label="Volunteer Type" value={v.volunteer_type} />
            <Field label="Referral Source" value={v.referral_source} />
            <Field label="ID Number" value={v.id_number} />
            <Field 
              label="ID Proof Document" 
              value={v.id_proof_file ? (
                <a 
                  href={v.id_proof_file.startsWith("data:") ? "#" : `${SERVER_URL}${v.id_proof_file}`}
                  onClick={(e) => v.id_proof_file?.startsWith("data:") ? handleViewFile(e, v.id_proof_file) : undefined}
                  target="_blank" rel="noreferrer" className="text-blue-500 underline"
                >
                  View Document
                </a>
              ) : "No"} 
            />
            <Field label="Nationality" value={v.nationality} />
            <Field label="Religion" value={v.religion} />
            <Field
              label="Status"
              value={v.status
                ?.replace("_", " ")
                .replace(/\b\w/g, (l) => l.toUpperCase())}
            />
          </Section>

          {/* Personal Details */}
          <Section title="Personal Details" icon="mgc_user_3_line">
            <Field label="First Name" value={v.first_name} />
            <Field label="Last Name" value={v.last_name} />
            <Field
              label="Date of Birth"
              value={
                v.date_of_birth
                  ? new Date(v.date_of_birth).toLocaleDateString("en-IN")
                  : undefined
              }
            />
            <Field label="Gender" value={v.gender} />
            <Field label="Blood Group" value={v.blood_group} />
            <Field label="Mother Tongue" value={v.mother_tongue} />
            <Field label="Languages Known" value={v.languages_known} />
          </Section>

          {/* Contact & Address */}
          <Section title="Contact & Address" icon="mgc_location_line">
            <Field label="Mobile" value={v.mobile} />
            <Field label="Email" value={v.email} />
            <Field label="WhatsApp" value={v.whatsapp_number} />
            <Field label="Address" value={v.address} />
            <Field label="State" value={(v as any).state_name ?? v.state} />
            <Field label="City" value={(v as any).city_name ?? v.city} />
            <Field label="Country" value={v.country} />
            <Field label="Pincode" value={v.pincode} />
            <Field
              label="Travel Radius"
              value={
                v.travel_radius_km ? `${v.travel_radius_km} km` : undefined
              }
            />
          </Section>

          {/* Professional */}
          <Section title="Professional Background" icon="mgc_building_2_line">
            <Field label="Occupation" value={v.occupation} />
            <Field
              label="Organisation / Institution"
              value={v.organisation_institution}
            />
            <Field
              label="Highest Qualification"
              value={v.highest_qualification}
            />
            <Field label="Designation / Year of Study" value={v.designation_year_of_study} />
            <Field label="Years of Experience" value={v.years_of_experience ? `${v.years_of_experience} yrs` : undefined} />
            <Field label="Licence No." value={v.professional_licence_no} />
            <Field label="Registration" value={v.any_professional_registration} />
            <Field label="Software / Digital Tools" value={v.software_digital_tools} />
            <Field label="Has Own Vehicle" value={v.has_own_vehicle} />
          </Section>

          {/* Emergency Contact */}
          <Section title="Emergency Contact">
            <Field label="Contact Name" value={v.emergency_contact_name} />
            <Field label="Relationship" value={v.emergency_contact_relation} />
            <Field label="Phone" value={v.emergency_contact_phone} />
          </Section>

          {/* Agreements */}
          <Section title="Agreements & Compliance">
            <Field label="Agreement Signed" value={v.agreement_signed} />
            <Field
              label="Agreement Date"
              value={
                v.agreement_date
                  ? new Date(v.agreement_date).toLocaleDateString("en-IN")
                  : undefined
              }
            />
            <Field
              label="Agreement Document"
              value={v.agreement_document ? (
                <a 
                  href={v.agreement_document.startsWith("data:") ? "#" : `${SERVER_URL}${v.agreement_document}`}
                  onClick={(e) => v.agreement_document?.startsWith("data:") ? handleViewFile(e, v.agreement_document) : undefined}
                  target="_blank" rel="noreferrer" className="text-blue-500 underline"
                >
                  View Document
                </a>
              ) : "No"}
            />
            <Field label="Police Verification" value={v.police_verification} />
            <Field
              label="Police Verification Date"
              value={
                v.police_verification_date
                  ? new Date(v.police_verification_date).toLocaleDateString("en-IN")
                  : undefined
              }
            />
            <Field
              label="Police Verification Document"
              value={v.police_verification_file ? (
                <a 
                  href={v.police_verification_file.startsWith("data:") ? "#" : `${SERVER_URL}${v.police_verification_file}`}
                  onClick={(e) => v.police_verification_file?.startsWith("data:") ? handleViewFile(e, v.police_verification_file) : undefined}
                  target="_blank" rel="noreferrer" className="text-blue-500 underline"
                >
                  View Document
                </a>
              ) : "No"}
            />
            <Field
              label="Photo & Media Consent"
              value={v.photo_media_consent}
            />
            <Field
              label="POCSO / Child Safeguarding"
              value={v.pocso_training}
            />
            <Field label="NDA Signed" value={v.nda_confidentiality_signed} />
          </Section>

          {/* Enrolment */}
          <Section title="Enrolment & Status">
            <Field
              label="Joining Date"
              value={
                v.joining_date
                  ? new Date(v.joining_date).toLocaleDateString("en-IN")
                  : undefined
              }
            />
            <Field label="Branch" value={branchDisplay} />
            <Field label="Department" value={departmentDisplay} />
            <Field label="Coordinator" value={v.coordinator_name} />
            <Field label="Exit Reason" value={v.exit_reason} />
            <Field
              label="Exit Date"
              value={
                v.exit_date
                  ? new Date(v.exit_date).toLocaleDateString("en-IN")
                  : undefined
              }
            />
            <Field label="Coordinator Notes" value={v.coordinator_notes} />
          </Section>

          {/* Skills & Availability (conditionally shown) */}
          {(v.primary_skill_area ||
            v.specific_skills ||
            v.available_days ||
            v.preferred_shift) && (
            <Section title="Skills & Availability" icon="mgc_puzzle_line">
              <Field label="Primary Skill Area" value={v.primary_skill_area} />
              <Field label="Specific Skills" value={v.specific_skills} />
              <Field label="Proficiency Level" value={v.proficiency_level} />
              <Field label="Can Train Others" value={v.can_train_others} />
              <Field
                label="First Aid Certified"
                value={v.first_aid_certified}
              />
              <Field label="Driving Licence" value={v.driving_licence} />
              <Field label="Available Days" value={v.available_days} />
              <Field label="Preferred Shift" value={v.preferred_shift} />
              <Field
                label="Max Hours/Week"
                value={
                  v.max_hours_per_week
                    ? `${v.max_hours_per_week} hrs`
                    : undefined
                }
              />
              <Field
                label="Travel Outstation"
                value={v.willing_to_travel_outstation}
              />
              <Field label="Emergencies" value={v.available_for_emergencies} />
              <Field label="Remote Work" value={v.can_work_remotely} />
              <Field
                label="Unavailable Periods"
                value={v.unavailable_periods}
              />
              <Field
                label="Preferred Work Type"
                value={v.preferred_work_type}
              />
              <Field
                label="Preferred Cause Area"
                value={v.preferred_cause_area}
              />
              <Field label="Motivation" value={v.motivation} />
            </Section>
          )}

          {/* Bottom buttons */}
          <div className="flex justify-start gap-3">
            <button
              onClick={() => navigate("/apps/volunteers")}
              className="inline-flex items-center rounded-md bg-slate-200 dark:bg-slate-700 px-4 py-2 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-slate-300"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default VolunteersDetail;
