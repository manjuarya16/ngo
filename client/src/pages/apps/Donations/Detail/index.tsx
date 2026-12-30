import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageBreadcrumb } from "../../../../components";
import { useDonationStore } from "@/store/donationStore";
import { handleErrorResponse } from "@/utils/swalAlert";

const fmt = (val: unknown) => {
  const n = Number(val);
  return Number.isFinite(n)
    ? `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
    : "—";
};

const fmtDate = (val?: string | null) => {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return val;
  }
};

const Field = ({ label, value }: { label: string; value?: string | null }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
      {label}
    </p>
    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
      {value || "—"}
    </p>
  </div>
);

const Badge = ({ text, color }: { text?: string | null; color?: string }) => (
  <span
    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${color || "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}
  >
    {text || "—"}
  </span>
);

const statusColor = (s?: string | null) => {
  const v = String(s || "").toLowerCase();
  if (v === "received" || v === "success") return "bg-green-100 text-green-700";
  if (v === "pending") return "bg-yellow-100 text-yellow-700";
  if (v === "failed") return "bg-red-100 text-red-700";
  return "bg-slate-100 text-slate-600";
};

const isInKind = (category?: string | null) =>
  String(category || "")
    .toLowerCase()
    .includes("kind");

const SectionCard = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) => (
  <div className="card p-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
    <div className="mb-4">
      <h3 className="text-base font-bold text-slate-900 dark:text-white">
        {title}
      </h3>
      {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    {children}
  </div>
);

const DonationsDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getDonationById } = useDonationStore();

  const [donation, setDonation] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      try {
        setLoading(true);
        const data = await getDonationById(id);
        setDonation(data);
      } catch (err) {
        handleErrorResponse("Donation Details", "fetch", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary" />
      </div>
    );
  }

  if (!donation) {
    return (
      <div className="card p-6 text-center text-slate-500">
        Donation record not found.
      </div>
    );
  }

  const donations: any[] = donation.donations || [];
  const items: any[] = donation.donation_items || [];
  const payments: any[] = (donation.payment_transactions || []).filter(
    (p: any) => p.amount != null && Number(p.amount) > 0,
  );
  const receipts: any[] = donation.receipts || [];

  // Determine the primary donation row
  const primary = donations[0] || {};
  const category =
    primary.donation_category || donation.donation_category || "";
  const inkind = isInKind(category);

  // Monetary total from payment_transactions (only count Received/Success)
  const monetaryTotal = payments
    .filter((p: any) => {
      const status = (p.payment_status || "").toLowerCase();
      return status !== "processing" && status !== "failed";
    })
    .reduce((s: number, p: any) => s + Number(p.amount || 0), 0);

  // In-kind total qty
  const inkindTotal = items.reduce(
    (s: number, i: any) => s + Number(i.quantity || 0),
    0,
  );

  return (
    <div>
      <PageBreadcrumb
        title="Donation Detail"
        name="Donation Detail"
        breadCrumbItems={["Apps", "Donations", "Detail"]}
      />

      <div className="mt-6 space-y-5">
        {/* ── Header ── */}
        <div className="card p-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex flex-wrap justify-between items-start gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Receipt #{donation.receipt_no || primary.donation_number || "—"}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Donation Date:{" "}
                {fmtDate(primary.donation_date || donation.donation_date)}
              </p>
            </div>
            <div className="flex gap-2">
              {/* Only allow editing when donation is still in Processing state */}
              {((primary.status || donation.payment_status || "").toLowerCase() === "processing" || (payments || []).some((p: any) => p.payment_status?.toLowerCase() === "processing")) && (
                <button
                  onClick={() => navigate(`/apps/donations/edit/${id}`)}
                  className="btn btn-sm bg-primary/10 text-primary hover:bg-primary hover:text-white flex items-center gap-1.5"
                >
                  <i className="mgc_edit_line" /> Edit
                </button>
              )}
              <button
                onClick={() => navigate("/apps/donations")}
                className="btn btn-sm bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
              >
                Back to List
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mt-5 pt-5 border-t border-slate-100 dark:border-slate-700">
            <Field label="Donor Name" value={donation.donor_name} />
            <Field label="Organization" value={donation.organization} />
            <Field label="Donation Category" value={category} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                Payment Status
              </p>
              <Badge
                text={primary.status || donation.payment_status}
                color={statusColor(primary.status || donation.payment_status)}
              />
            </div>
            <Field
              label="Donation Type"
              value={primary.donation_type || donation.donation_type}
            />
            <Field
              label="Financial Year"
              value={primary.financial_year || donation.financial_year}
            />
            <Field
              label="Purpose"
              value={primary.purpose || donation.purpose}
            />
            <Field label="Project Linked" value={donation.project_linked} />
          </div>
        </div>

        {/* ── Summary stat cards ── */}
        <div
          className={`grid gap-4 ${inkind ? "grid-cols-2 md:grid-cols-3" : "grid-cols-2 md:grid-cols-2"}`}
        >
          {!inkind && (
            <div className="card p-5 border border-slate-200 dark:border-slate-700 bg-green-50 dark:bg-green-900/10">
              <p className="text-xs font-semibold uppercase text-green-700 dark:text-green-400 mb-1">
                Total Donated (Monetary)
              </p>
              <p className="text-2xl font-bold text-green-800 dark:text-green-300">
                {fmt(monetaryTotal)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {payments.length} payment transaction(s)
              </p>
            </div>
          )}
          {inkind && (
            <>
              <div className="card p-5 border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/10">
                <p className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-400 mb-1">
                  In-Kind Items
                </p>
                <p className="text-2xl font-bold text-blue-800 dark:text-blue-300">
                  {items.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Total qty: {inkindTotal}
                </p>
              </div>
            </>
          )}
          <div className="card p-5 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-semibold uppercase text-slate-500 mb-1">
              Donation Records
            </p>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
              {donations.length || 1}
            </p>
            <p className="text-xs text-slate-500 mt-1">Recorded entries</p>
          </div>
          <div className="card p-5 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-semibold uppercase text-slate-500 mb-1">
              Receipts Issued
            </p>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
              {receipts.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Receipt documents</p>
          </div>
        </div>

        {/* ── Donation History ── */}
        {donations.length > 0 && (
          <SectionCard
            title="Donation History"
            subtitle="All recorded donations for this donor"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-700 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    {[
                      "#",
                      "Donation No",
                      "Date",
                      "Category",
                      "Type",
                      "Amount",
                      "Payment Method",
                      "Status",
                      "Purpose",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {donations.map((d: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <td className="px-3 py-2.5 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-primary whitespace-nowrap">
                        {d.donation_number || "—"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {fmtDate(d.donation_date)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {d.donation_category || "—"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {d.donation_type || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-semibold whitespace-nowrap">
                        {isInKind(d.donation_category) ? (
                          <span className="text-blue-600 text-xs font-medium">
                            In-Kind
                          </span>
                        ) : (
                          fmt(d.amount)
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {d.payment_method || "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge text={d.status} color={statusColor(d.status)} />
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                        {d.purpose || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {!inkind && monetaryTotal > 0 && (
                  <tfoot className="bg-slate-50 dark:bg-slate-700 border-t border-slate-200 dark:border-slate-600">
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase"
                      >
                        Total
                      </td>
                      <td className="px-3 py-2.5 font-bold text-green-700 dark:text-green-400">
                        {fmt(monetaryTotal)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </SectionCard>
        )}

        {/* ── In-Kind Items ── */}
        {items.length > 0 && (
          <SectionCard
            title="In-Kind Items Donated"
            subtitle="Physical goods donated in this contribution"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-700 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    {[
                      "#",
                      "Item Name",
                      "Category",
                      "Quantity",
                      "Unit",
                      "Remarks",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {items.map((item: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <td className="px-3 py-2.5 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium">
                        <span className="flex items-center gap-1.5">
                          <i className="mgc_package_line text-blue-500" />
                          {item.item_name || "—"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">
                        {item.donation_category || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">
                        {item.quantity ?? "—"}
                      </td>
                      <td className="px-3 py-2.5">{item.unit || "—"}</td>
                      <td className="px-3 py-2.5 text-slate-500 text-xs">
                        {item.remarks || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-700 border-t border-slate-200 dark:border-slate-600">
                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase"
                    >
                      Total Items
                    </td>
                    <td className="px-3 py-2.5 font-bold text-blue-700 dark:text-blue-400">
                      {inkindTotal}
                    </td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </SectionCard>
        )}

        {/* ── Payment Transactions ── */}
        {!inkind && payments.length > 0 && (
          <SectionCard
            title="Payment Transactions"
            subtitle="All payment records for this donation"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-700 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    {[
                      "#",
                      "Date",
                      "Method",
                      "Amount",
                      "Ref / Cheque No",
                      "Status",
                      "Remarks",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {payments.map((p: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <td className="px-3 py-2.5 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {fmtDate(p.payment_date || p.transaction_date)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {p.payment_method || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-green-700 dark:text-green-400 whitespace-nowrap">
                        {p.amount != null ? fmt(p.amount) : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                        {p.transaction_ref || p.cheque_number || "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge
                          text={p.payment_status}
                          color={statusColor(p.payment_status)}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 text-xs">
                        {p.remarks || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {monetaryTotal > 0 && (
                  <tfoot className="bg-slate-50 dark:bg-slate-700 border-t border-slate-200 dark:border-slate-600">
                    <tr>
                      <td
                        colSpan={3}
                        className="px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase"
                      >
                        Total
                      </td>
                      <td className="px-3 py-2.5 font-bold text-green-700 dark:text-green-400">
                        {fmt(monetaryTotal)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </SectionCard>
        )}

        {/* ── Receipts ── */}
        {receipts.length > 0 && (
          <SectionCard
            title="Receipts Issued"
            subtitle="Acknowledgement receipts for this donation"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-700 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    {["#", "Receipt No", "Date", "Amount", "CSR", "Notes"].map(
                      (h) => (
                        <th
                          key={h}
                          className="px-3 py-2.5 text-left font-semibold whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {receipts.map((r: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40"
                    >
                      <td className="px-3 py-2.5 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-primary">
                        {r.receipt_number || r.invoice_number || "—"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {fmtDate(r.receipt_date)}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">
                        {r.amount != null ? fmt(r.amount) : "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        {r.receipt_for_csr ? (
                          <Badge text="CSR" color="bg-blue-100 text-blue-700" />
                        ) : (
                          <span className="text-slate-400 text-xs">No</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 text-xs">
                        {r.notes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        )}

        {/* ── Donor Contact Info ── */}
        {(donation.contact_kyc?.mobile || donation.contact_kyc?.email) && (
          <SectionCard title="Donor Contact">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Field label="Mobile" value={donation.contact_kyc?.mobile} />
              <Field label="Email" value={donation.contact_kyc?.email} />
              <Field label="City" value={donation.contact_kyc?.city} />
              <Field label="State" value={donation.contact_kyc?.state} />
              <Field
                label="PAN Number"
                value={donation.contact_kyc?.pan_number}
              />
              <Field
                label="KYC Status"
                value={donation.contact_kyc?.kyc_status}
              />
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
};

export default DonationsDetail;
