import React, { useEffect, useState } from "react";
import { PageBreadcrumb } from "@/components";
import { useNavigate, useParams } from "react-router-dom";
import { getBeneficiaries } from "../../../../services/beneficiaryService";
import { useBeneficiaryTrackingStore } from "@/store/beneficiaryTrackingStore";
import { detectUnit } from "@/helpers";

const BeneficiaryTrackingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getBeneficiaryTrackingHistory } = useBeneficiaryTrackingStore();
  const [beneficiary, setBeneficiary] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      try {
        const [historyRes, beneficiariesRes] = await Promise.all([
          getBeneficiaryTrackingHistory(id as string),
          getBeneficiaries(),
        ]);

        const beneficiaryHistory = historyRes.data.data || [];
        setHistory(beneficiaryHistory);

        const beneficiaries = beneficiariesRes.data.data || [];
        const found = beneficiaries.find(
          (b: any) =>
            String(b.beneficiary_id) === String(id) ||
            String(b.id) === String(id) ||
            String(b.uuid) === String(id),
        );
        if (found) {
          setBeneficiary(found);
        } else if (beneficiaryHistory.length > 0) {
          setBeneficiary({
            beneficiary_id: beneficiaryHistory[0].beneficiary_id,
            beneficiary_code: beneficiaryHistory[0].beneficiary_code || "-",
            first_name: beneficiaryHistory[0].first_name || "-",
            middle_name: beneficiaryHistory[0].middle_name || "-",
            last_name: beneficiaryHistory[0].last_name || "-",
            village: beneficiaryHistory[0].village || "-",
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return <div className="p-6">Loading beneficiary tracking details...</div>;
  }

  if (!beneficiary) {
    return <div className="p-6">Beneficiary not found.</div>;
  }

  const totalDistributions = history.length;
  const totalBenefitsReceived = history.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0,
  );
  const lastDistributionDate = history[0]?.distribution_date || "-";

  return (
    <div>
      <PageBreadcrumb
        title="Beneficiary Tracking Detail"
        name="Beneficiary Tracking Detail"
        breadCrumbItems={["Apps", "Beneficiary Tracking", "Detail"]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <div className="card p-6 xl:col-span-3">
          <h2 className="text-xl font-semibold mb-4">
            Beneficiary Information
          </h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <p className="text-xs uppercase text-slate-500 mb-1">
                Beneficiary ID
              </p>
              <p className="font-semibold">
                {beneficiary.beneficiary_code || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500 mb-1">Name</p>
              <p className="font-semibold">
                {`${beneficiary.first_name || ""} ${beneficiary.last_name || ""}`.trim() ||
                  "-"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500 mb-1">
                Middle Name
              </p>
              <p className="font-semibold">{beneficiary.middle_name || "-"}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500 mb-1">Last Name</p>
              <p className="font-semibold">{beneficiary.last_name || "-"}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500 mb-1">
                Mobile Number
              </p>
              <p className="font-semibold">{beneficiary.mobile_no || "-"}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500 mb-1">Village</p>
              <p className="font-semibold">{beneficiary.village || "-"}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500 mb-1">Category</p>
              <p className="font-semibold">
                {beneficiary.category || beneficiary.caste_category || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500 mb-1">Gender</p>
              <p className="font-semibold">{beneficiary.gender || "-"}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500 mb-1">Age</p>
              <p className="font-semibold">
                {(beneficiary.age ?? beneficiary.age === 0)
                  ? beneficiary.age
                  : "-"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-semibold">Tracking History</h2>
            <p className="text-sm text-slate-500">
              All distributions for this beneficiary.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center text-sm text-slate-600">
            <div className="bg-slate-50 p-3 rounded-lg">
              <p className="text-xs uppercase mb-1">Total Distributions</p>
              <p className="font-semibold">{totalDistributions}</p>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg">
              <p className="text-xs uppercase mb-1">Total Benefits Received</p>
              <p className="font-semibold">{totalBenefitsReceived}</p>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg">
              <p className="text-xs uppercase mb-1">Last Distribution Date</p>
              <p className="font-semibold">{lastDistributionDate}</p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-100 text-slate-900">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Distribution Date</th>
                <th className="px-4 py-3">Benefit Type / Item</th>
                <th className="px-4 py-3">Qty / Amt</th>
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3">Provided By</th>
                <th className="px-4 py-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {history.length > 0 ? (
                history.map((item, index) => (
                  <tr key={item.tracking_id || index}>
                    <td className="px-4 py-4 font-medium text-slate-900">
                      {index + 1}
                    </td>
                    <td className="px-4 py-4">{item.distribution_date}</td>
                    <td className="px-4 py-4">
                      <div className="font-semibold">
                        {item.benefit_category_name || item.benefit_category_id}
                      </div>
                      <div className="text-sm text-slate-500">
                        {item.benefit_item_name || item.benefit_item_id}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {(() => {
                        const unitVal = item.unit && item.unit !== "Piece" && item.unit !== "Pcs"
                          ? item.unit
                          : detectUnit(
                              item.benefit_category_name || item.benefit_category_id || "",
                              item.benefit_item_name || item.benefit_item_id || "",
                            );
                        return unitVal === "INR" ? `₹${Number(item.quantity || 0).toLocaleString("en-IN")}` : item.quantity;
                      })()}
                    </td>
                    <td className="px-4 py-4">
                      {item.unit && item.unit !== "Piece" && item.unit !== "Pcs"
                        ? item.unit
                        : detectUnit(
                            item.benefit_category_name ||
                              item.benefit_category_id ||
                              "",
                            item.benefit_item_name ||
                              item.benefit_item_id ||
                              "",
                          )}
                    </td>
                    <td className="px-4 py-4">
                      {item.distributed_by ? item.distributed_by : "NGO Staff"}
                    </td>
                    <td className="px-4 py-4">{item.remarks || "-"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    className="px-4 py-6 text-center text-slate-500"
                    colSpan={7}
                  >
                    No distribution history available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          className="btn bg-slate-200"
          onClick={() => navigate("/apps/beneficiary-tracking")}
        >
          Back to List
        </button>
      </div>
    </div>
  );
};

export default BeneficiaryTrackingDetail;
