import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "@/components";
import { useAssetStore } from "@/store/assetStore";
import {
  formatCurrency,
  formatDate,
  assetConditionColor,
} from "./components/helpers.tsx";
import type { AssetCondition, HistoryData } from "@/interface/assetInterface";

const ItemHistory = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { fetchAssetItemHistory } = useAssetStore();
  const [data, setData] = useState<HistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"donors" | "projects" | "ledger">(
    "donors",
  );

  useEffect(() => {
    if (id) {
      setLoading(true);
      fetchAssetItemHistory(id)
        .then((res) => {
          if (res) {
            setData(res);
          }
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [id, fetchAssetItemHistory]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Preloader />
      </div>
    );
  }

  if (!data || !data.item) {
    return (
      <div className="card p-8 text-center">
        <i className="mgc_alert_line text-5xl text-red-500 block mb-4" />
        <h4 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
          Item Not Found
        </h4>
        <p className="text-slate-500 mt-1">
          The requested asset item history could not be retrieved.
        </p>
        <button
          type="button"
          onClick={() => navigate("/apps/asset-management")}
          className="btn btn-primary mt-4"
        >
          Go Back
        </button>
      </div>
    );
  }

  const { item, donorHistory, projectHistory, ledger } = data;

  // Calculate quick stats
  const totalReceived = donorHistory.reduce(
    (sum, dh) => sum + Number(dh.qty || 0),
    0,
  );
  const totalIssued = projectHistory.reduce(
    (sum, ph) => sum + Number(ph.qty || 0),
    0,
  );
  const remaining = Number(item.current_qty || 0);

  return (
    <div className="space-y-6">
      <PageBreadcrumb
        title="Asset Item Tracking"
        name="Asset Item Tracking"
        breadCrumbItems={["Home", "Asset Management", "Item Tracking"]}
      />

      <div className="flex items-center gap-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Tracking: {item.name}{" "}
          <span className="text-primary text-sm font-semibold font-mono">
            ({item.code})
          </span>
        </h2>
      </div>

      {/* Item Overview & Details Card */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-2 space-y-4">
          <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 border-b pb-2">
            Item Specifications
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                Item Code
              </p>
              <p className="font-mono font-medium text-slate-900 dark:text-white mt-0.5">
                {item.code}
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                Category
              </p>
              <p className="font-medium text-slate-900 dark:text-white mt-0.5">
                {item.category_name || "—"}
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                Base Unit
              </p>
              <p className="font-medium text-slate-900 dark:text-white mt-0.5">
                {item.unit || "Nos"}
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                Location
              </p>
              <p className="font-medium text-slate-900 dark:text-white mt-0.5">
                {item.location || "—"}
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                Condition
              </p>
              <span
                className={`inline-block px-2.5 py-0.5 rounded text-xs font-medium mt-1 ${assetConditionColor[item.condition as AssetCondition] || "bg-gray-100 text-gray-700"}`}
              >
                {item.condition || "Good"}
              </span>
            </div>
            <div>
              <p className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                Status
              </p>
              <span
                className={`inline-flex px-2.5 py-1 rounded text-xs font-medium mt-0.5 ${item.status === "Inactive" || item.status === "I" ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"}`}
              >
                {item.status === "Inactive" || item.status === "I"
                  ? "Inactive"
                  : "Active"}
              </span>
            </div>
          </div>
        </div>

        {/* Total Quantity Statistics Card */}
        <div className="card p-6 flex flex-col justify-between">
          <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 border-b pb-2 mb-4">
            Quantity Tracking Summary
          </h4>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Total Quantity Received
              </span>
              <span className="text-lg font-bold text-slate-900 dark:text-white">
                {totalReceived.toLocaleString("en-IN")} {item.unit || "Nos"}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Total Quantity Issued
              </span>
              <span className="text-lg font-bold text-amber-600">
                {totalIssued.toLocaleString("en-IN")} {item.unit || "Nos"}
              </span>
            </div>
            <div className="border-t pt-3 flex justify-between items-center">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Current Quantity in Stock
              </span>
              <span className="text-xl font-extrabold text-green-600">
                {remaining.toLocaleString("en-IN")} {item.unit || "Nos"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation for History Details */}
      <div className="card">
        <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 px-5 py-3">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("donors")}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-2 ${
                activeTab === "donors"
                  ? "bg-primary text-white"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              <i className="mgc_user_heart_line text-base" /> Donor & Donations
              History ({donorHistory.length})
            </button>
            <button
              onClick={() => setActiveTab("projects")}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-2 ${
                activeTab === "projects"
                  ? "bg-primary text-white"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              <i className="mgc_project_line text-base" /> Project Allocation
              History ({projectHistory.length})
            </button>
            <button
              onClick={() => setActiveTab("ledger")}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-2 ${
                activeTab === "ledger"
                  ? "bg-primary text-white"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              <i className="mgc_file_check_line text-base" /> Transaction Ledger
              ({ledger.length})
            </button>
          </div>
        </div>

        <div className="p-5">
          {activeTab === "donors" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-900/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Donor Code
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Donor Name
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Donation No.
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Invoice / Receipt
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Qty Received
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Unit Value
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Est. Total Value
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Remarks
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {donorHistory.length > 0 ? (
                    donorHistory.map((dh) => {
                      const qty = Number(dh.qty || 0);
                      const unitCost = Number(dh.unit_cost || 0);
                      return (
                        <tr
                          key={dh.asset_in_id}
                          className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20"
                        >
                          <td className="px-4 py-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                            {formatDate(dh.received_date)}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap font-mono text-xs font-semibold text-slate-500">
                            {dh.donor_code || "—"}
                          </td>
                          <td className="px-4 py-4 text-slate-900 dark:text-white font-medium">
                            {dh.donor_name || dh.vendor_donor_name || "—"}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            {dh.donation_no ? (
                              <span
                                onClick={() =>
                                  navigate(
                                    `/apps/donations/edit/${dh.donation_id}`,
                                  )
                                }
                                className="text-primary hover:underline cursor-pointer font-medium"
                              >
                                {dh.donation_no}
                              </span>
                            ) : (
                              <span className="text-slate-400">
                                Direct Entry / Purchase
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                            {dh.invoice_no || "—"}
                          </td>
                          <td className="px-4 py-4 text-right font-semibold text-slate-900 dark:text-white">
                            {qty.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-4 text-right text-slate-600 dark:text-slate-300">
                            {formatCurrency(unitCost)}
                          </td>
                          <td className="px-4 py-4 text-right font-semibold text-primary">
                            {formatCurrency(qty * unitCost)}
                          </td>
                          <td
                            className="px-4 py-4 text-slate-500 max-w-[200px] truncate"
                            title={dh.remarks}
                          >
                            {dh.remarks || "—"}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-8 text-center text-slate-400"
                      >
                        <i className="mgc_user_heart_line text-3xl block mb-2 opacity-40" />
                        No donation or receipt history recorded
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "projects" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-900/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Issue Date
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Project Code
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Project Name
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Issued To
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Qty Issued
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Est. Unit Cost
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Purpose
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Remarks
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {projectHistory.length > 0 ? (
                    projectHistory.map((ph) => {
                      return (
                        <tr
                          key={ph.asset_out_id}
                          className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20"
                        >
                          <td className="px-4 py-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                            {formatDate(ph.issue_date)}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap font-mono text-xs font-semibold text-slate-500">
                            {ph.project_code || "—"}
                          </td>
                          <td className="px-4 py-4 text-slate-900 dark:text-white font-medium">
                            {ph.project_id ? (
                              <span
                                onClick={() =>
                                  navigate(
                                    `/apps/projects/detail/${ph.project_id}`,
                                  )
                                }
                                className="text-primary hover:underline cursor-pointer font-medium"
                              >
                                {ph.project_name || "—"}
                              </span>
                            ) : (
                              ph.project_name || "—"
                            )}
                          </td>
                          <td className="px-4 py-4 text-slate-800 dark:text-slate-200 font-medium">
                            {ph.issued_to || "—"}
                          </td>
                          <td className="px-4 py-4 text-right font-semibold text-amber-600">
                            {Number(ph.qty || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-4 text-right text-slate-600 dark:text-slate-300">
                            {formatCurrency(ph.unit_cost)}
                          </td>
                          <td className="px-4 py-4 text-slate-700 dark:text-slate-300">
                            {ph.purpose || "—"}
                          </td>
                          <td
                            className="px-4 py-4 text-slate-500 max-w-[200px] truncate"
                            title={ph.remarks}
                          >
                            {ph.remarks || "—"}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-8 text-center text-slate-400"
                      >
                        <i className="mgc_project_line text-3xl block mb-2 opacity-40" />
                        No project asset allocations recorded
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "ledger" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-900/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Date & Time
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Txn Type
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Stock Balance
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-xs text-slate-500 uppercase tracking-wider">
                      Activity / Remarks
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {ledger.length > 0 ? (
                    ledger.map((entry) => {
                      const isIN = entry.txn_type?.toUpperCase() === "IN";
                      return (
                        <tr
                          key={entry.id}
                          className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20"
                        >
                          <td className="px-4 py-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                            {new Date(entry.txn_datetime).toLocaleString(
                              "en-IN",
                            )}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-center">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded text-xs font-semibold ${
                                isIN
                                  ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                                  : "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400"
                              }`}
                            >
                              {entry.txn_type}
                            </span>
                          </td>
                          <td
                            className={`px-4 py-4 text-right font-bold ${isIN ? "text-green-600" : "text-amber-600"}`}
                          >
                            {isIN ? "+" : "-"}
                            {Number(entry.qty).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-4 text-right font-semibold text-slate-950 dark:text-white">
                            {Number(entry.balance_after).toLocaleString(
                              "en-IN",
                            )}
                          </td>
                          <td className="px-4 py-4 text-slate-600 dark:text-slate-300 font-medium">
                            {entry.remarks || "—"}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-slate-400"
                      >
                        <i className="mgc_file_check_line text-3xl block mb-2 opacity-40" />
                        No ledger transactions found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ItemHistory;
