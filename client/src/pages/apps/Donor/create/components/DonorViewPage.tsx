import { useNavigate } from "react-router-dom";
import type { Donation } from "@/interface/donationInterface";
import { isImageFile } from "./constants";

/* ── helpers ── */
const val = (v: any) => (v && String(v).trim() !== "" ? String(v) : null);
const fmt = (v: any) => val(v) ?? "—";

const Badge = ({
  text,
  color,
}: {
  text: string;
  color: "blue" | "green" | "yellow" | "red" | "purple" | "slate";
}) => {
  const map: Record<string, string> = {
    blue: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    green:
      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    yellow:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
    red: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    purple:
      "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    slate:
      "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
  };
  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${map[color]}`}
    >
      {text}
    </span>
  );
};

const InfoRow = ({ label, value }: { label: string; value: any }) => (
  <div className="flex flex-col gap-0.5">
    <span className="text-xs text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wide">
      {label}
    </span>
    <span className="text-sm text-slate-800 dark:text-slate-200 font-medium break-words">
      {fmt(value)}
    </span>
  </div>
);

const Section = ({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
}) => (
  <div className="card mb-4">
    <div className="flex items-center gap-2 px-5 py-3.5 border-b border-gray-100 dark:border-gray-700">
      <i className={`${icon} text-primary text-base`} />
      <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
        {title}
      </h3>
    </div>
    <div className="px-5 py-4">{children}</div>
  </div>
);

const Grid = ({
  cols = 3,
  children,
}: {
  cols?: number;
  children: React.ReactNode;
}) => (
  <div
    className={`grid grid-cols-1 sm:grid-cols-2 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-x-6 gap-y-4`}
  >
    {children}
  </div>
);

const Divider = ({ label }: { label: string }) => (
  <div className="flex items-center gap-3 my-4">
    <div className="flex-1 h-px bg-gray-100 dark:bg-gray-700" />
    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider whitespace-nowrap">
      {label}
    </span>
    <div className="flex-1 h-px bg-gray-100 dark:bg-gray-700" />
  </div>
);

const statusColor = (s: string) => {
  const l = (s || "").toLowerCase();
  if (l === "active") return "green";
  if (l === "inactive") return "red";
  if (l === "pending") return "yellow";
  return "slate";
};

const kycColor = (s: string) => {
  const l = (s || "").toLowerCase();
  if (l === "verified") return "green";
  if (l === "rejected") return "red";
  return "yellow";
};

/* ─────────────────────────────── Main Component ─────────────────────────── */
const DonorViewPage = ({
  formData,
  editId,
}: {
  formData: Donation;
  editId?: string;
}) => {
  const navigate = useNavigate();
  const dp = formData.donor_profile || {};
  const ck = formData.contact_kyc || {};
  const bd = formData.bank_details || {};
  const csr = formData.csr_details || {};
  const mou = formData.mou_details || {};
  const docs = formData.documents || [];
  const accounts: any[] = bd.bank_accounts || [];

  const donorType = val(dp.donor_type);
  const status = val(dp.status);
  const kycStatus = val(ck.kyc_status);
  const isCsr = donorType?.toLowerCase() === "csr";

  return (
    <div>
      {/* ── Hero Header ── */}
      <div className="card mb-4 overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-primary via-blue-500 to-indigo-500" />
        <div className="px-6 py-5 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <i className="mgc_user_3_line text-primary text-2xl" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                {fmt(formData.donor_name)}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                {val(dp.donor_id) && (
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                    {dp.donor_id}
                  </span>
                )}
                {donorType && (
                  <Badge text={donorType} color="blue" />
                )}
                {status && (
                  <Badge
                    text={status}
                    color={statusColor(status) as any}
                  />
                )}
                {kycStatus && (
                  <Badge
                    text={`KYC: ${kycStatus}`}
                    color={kycColor(kycStatus) as any}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate(`/apps/donor/edit/${editId}`)}
              className="btn bg-primary/10 text-primary text-sm hover:bg-primary hover:text-white flex items-center gap-2"
            >
              <i className="mgc_edit_line" /> Edit
            </button>
            <button
              type="button"
              onClick={() => navigate("/apps/donor")}
              className="btn border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300"
            >
              <i className="mgc_arrow_left_line me-1" /> Back
            </button>
          </div>
        </div>

        {/* Quick stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-gray-100 dark:divide-gray-700 border-t border-gray-100 dark:border-gray-700">
          {[
            {
              icon: "mgc_calendar_line",
              label: "Donor Since",
              value: fmt(dp.donor_since),
            },
            {
              icon: "mgc_group_line",
              label: "Relationship Manager",
              value: fmt(dp.relationship_manager),
            },
            {
              icon: "mgc_mail_line",
              label: "Email",
              value: fmt(ck.email),
            },
            {
              icon: "mgc_phone_line",
              label: "Mobile",
              value: fmt(ck.mobile),
            },
          ].map((item) => (
            <div key={item.label} className="px-5 py-3 flex items-center gap-3">
              <i
                className={`${item.icon} text-slate-400 dark:text-slate-500 text-base flex-shrink-0`}
              />
              <div className="min-w-0">
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {item.label}
                </p>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                  {item.value}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Donor Profile ── */}
      <Section icon="mgc_user_2_line" title="Donor Profile">
        <Grid>
          <InfoRow label="Donor Name" value={formData.donor_name} />
          <InfoRow label="Alias / Short Name" value={dp.alias_name} />
          <InfoRow label="Donor Type" value={dp.donor_type} />
          <InfoRow label="Source Acquisition" value={formData.source_acquisition} />
          {formData.industry_sector && <InfoRow label="Industry Sector" value={formData.industry_sector} />}
          <InfoRow label="Preferred Cause" value={formData.preferred_cause} />
          <InfoRow label="Communication Preference" value={dp.communication_preference} />
          <InfoRow label="Relationship Manager" value={dp.relationship_manager} />
          <InfoRow label="Donor Since" value={dp.donor_since} />
          <InfoRow label="Status" value={dp.status} />
          <InfoRow label="Tags" value={dp.tags} />
        </Grid>
        {val(dp.internal_notes) && (
          <>
            <Divider label="Internal Notes" />
            <p className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 rounded-lg px-4 py-3">
              {dp.internal_notes}
            </p>
          </>
        )}
      </Section>

      {/* ── Contact & KYC ── */}
      <Section icon="mgc_contacts_line" title="Contact & Compliance">
        <Divider label="Contact Information" />
        <Grid>
          <InfoRow label="Email" value={ck.email} />
          <InfoRow label="Mobile" value={ck.mobile} />
          <InfoRow label="Alternate Mobile" value={ck.alternate_mobile} />
          <InfoRow label="Website" value={ck.website} />
          <InfoRow label="Address" value={ck.address} />
          <InfoRow label="City" value={ck.city} />
          <InfoRow label="State" value={ck.state} />
          <InfoRow label="Country" value={ck.country} />
          <InfoRow label="Pincode" value={ck.pincode} />
        </Grid>
        <Divider label="KYC Details" />
        <Grid>
          <InfoRow label="PAN Number" value={ck.pan_number} />
          <InfoRow label="GST Number" value={ck.gst_number} />
          <InfoRow label="TAN Number" value={ck.tan_number} />
          <InfoRow label="CIN Number" value={ck.cin_number} />
          <InfoRow label="FCRA Registration No" value={ck.fcra_registration_no} />
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wide">
              KYC Status
            </span>
            {kycStatus ? (
              <Badge text={kycStatus} color={kycColor(kycStatus) as any} />
            ) : (
              <span className="text-sm text-slate-800 dark:text-slate-200 font-medium">—</span>
            )}
          </div>
        </Grid>
      </Section>

      {/* ── Bank & Financial ── */}
      <Section icon="mgc_bank_line" title="Bank & Financial Details">
        {accounts.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4 italic">
            No bank accounts on record
          </p>
        ) : (
          <div className="space-y-3">
            {accounts.map((acc: any, i: number) => (
              <div
                key={i}
                className={`rounded-lg border ${acc.primary ? "border-primary/30 bg-primary/5 dark:bg-primary/10" : "border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-slate-800"} p-4`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <i className="mgc_bank_line text-primary" />
                    <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                      {fmt(acc.bank_name)}
                    </span>
                  </div>
                  {acc.primary && <Badge text="Primary" color="blue" />}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  <InfoRow label="Branch" value={acc.branch || acc.branch_name} />
                  <InfoRow label="Account Holder" value={acc.account_holder_name} />
                  <InfoRow label="Account Number" value={acc.account_number} />
                  <InfoRow label="IFSC Code" value={acc.ifsc_code} />
                  <InfoRow label="Account Type" value={acc.account_type} />
                  <InfoRow label="UPI ID" value={acc.upi_id} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* ── Documents ── */}
      <Section icon="mgc_file_check_line" title="Documents">
        {docs.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4 italic">
            No documents uploaded
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {docs.map((doc: any, i: number) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-lg border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-slate-800 p-3"
              >
                {doc.file_url && isImageFile(doc.file_name, doc.file_url) ? (
                  <img
                    src={doc.file_url}
                    alt={doc.file_name}
                    className="h-10 w-10 object-cover rounded border border-gray-200 flex-shrink-0"
                  />
                ) : (
                  <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <i className="mgc_file_line text-primary text-lg" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-200 truncate">
                    {fmt(doc.document_type)}
                  </p>
                  {doc.file_url ? (
                    <a
                      href={doc.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-primary hover:underline truncate block"
                    >
                      {doc.file_name || "View file"}
                    </a>
                  ) : (
                    <p className="text-xs text-slate-400 truncate">
                      {doc.file_name || "—"}
                    </p>
                  )}
                  {doc.upload_date && (
                    <p className="text-xs text-slate-400">{doc.upload_date}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* ── CSR & MOU (only if CSR donor) ── */}
      {isCsr && (
        <Section icon="mgc_certificate_line" title="CSR & MOU Details">
          <Divider label="CSR Compliance" />
          <Grid>
            <InfoRow label="CSR Registration No" value={csr.csr_registration_number} />
            <InfoRow label="Committee Contact" value={csr.csr_committee_contact} />
            <InfoRow label="Committee Email" value={csr.csr_committee_email} />
            <InfoRow label="Financial Year" value={csr.financial_year} />
            <InfoRow label="Annual CSR Obligation" value={csr.annual_csr_obligation ? `₹${Number(csr.annual_csr_obligation).toLocaleString("en-IN")}` : null} />
            <InfoRow label="Budget Allocation" value={csr.csr_budget_allocation ? `₹${Number(csr.csr_budget_allocation).toLocaleString("en-IN")}` : null} />
            <InfoRow label="Schedule VII Category" value={csr.schedule_vii_category} />
            <InfoRow label="Last CSR Report Received" value={csr.last_csr_report_received_date} />
            <InfoRow label="Next CSR Report Due" value={csr.next_csr_report_due_date} />
          </Grid>
          {val(csr.csr_remarks) && (
            <>
              <Divider label="CSR Remarks" />
              <p className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 rounded-lg px-4 py-3">
                {csr.csr_remarks}
              </p>
            </>
          )}

          <Divider label="MOU Details" />
          <Grid>
            <InfoRow label="MOU Reference No" value={mou.mou_reference_number} />
            <InfoRow label="MOU Valid Till" value={mou.mou_valid_till} />
            <InfoRow label="Reporting Frequency" value={mou.reporting_frequency} />
            <InfoRow label="Next Report Due" value={mou.next_report_due_date} />
            <InfoRow label="MOU File" value={mou.mou_file} />
          </Grid>
          {val(mou.mou_focus_areas) && (
            <>
              <Divider label="MOU Focus Areas" />
              <p className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 rounded-lg px-4 py-3">
                {mou.mou_focus_areas}
              </p>
            </>
          )}
        </Section>
      )}

      {/* ── Footer actions ── */}
      <div className="flex justify-between items-center bg-white dark:bg-gray-900 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800 mt-2">
        <button
          type="button"
          onClick={() => navigate("/apps/donor")}
          className="btn border border-gray-300 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300"
        >
          <i className="mgc_arrow_left_line me-1" /> Back to Donors
        </button>
        <button
          type="button"
          onClick={() => navigate(`/apps/donor/edit/${editId}`)}
          className="btn bg-primary text-white text-sm flex items-center gap-2"
        >
          <i className="mgc_edit_line" /> Edit Donor
        </button>
      </div>
    </div>
  );
};

export default DonorViewPage;
