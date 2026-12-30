import { useEffect, useMemo, useState } from "react";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import {
  formatCurrency,
  statusBadgeClass,
} from "../components/shared/ProjectFormComponents";

type ActiveTab = "stockIn" | "stockOut" | "ledger" | "funds";

const fmtNumber = (value: unknown) =>
  Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const fmtDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-IN") : "-";

const inventoryKey = (row: {
  donation_item_id?: number | string;
  item_name?: string;
  item_kind?: string;
  unit?: string;
}) =>
  row.donation_item_id
    ? `donation-${row.donation_item_id}`
    : `item-${String(row.item_name || "").toLowerCase()}-${String(
        row.item_kind || "",
      ).toLowerCase()}-${String(row.unit || "").toLowerCase()}`;

const ProjectInventoryPage = () => {
  const { projectInventory, loading, fetchProjectInventory } =
    useProjectManagementStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>("stockIn");
  const [projectId, setProjectId] = useState<string>("");

  useEffect(() => {
    void fetchProjectInventory();
  }, [fetchProjectInventory]);

  useEffect(() => {
    const selected = projectInventory?.selectedProjectId || "";
    if (selected && selected !== projectId) {
      setProjectId(selected);
    }
  }, [projectInventory?.selectedProjectId, projectId]);

  const selectedProject = useMemo(
    () =>
      (projectInventory?.projects || []).find(
        (project) => project.project_id === projectId,
      ),
    [projectInventory?.projects, projectId],
  );

  const handleProjectChange = async (value: string) => {
    setProjectId(value);
    await fetchProjectInventory(value);
  };

  const stockInRows = projectInventory?.stockIn || [];
  const stockOutRows = projectInventory?.stockOut || [];
  const ledgerRows = projectInventory?.ledger || [
    ...stockInRows,
    ...stockOutRows,
  ];
  const fundRows = projectInventory?.funds || [];
  const currentQtyByItem = useMemo(() => {
    const totals = new Map<string, number>();
    ledgerRows.forEach((row) => {
      const qty = Number(row.quantity || 0);
      const signedQty = row.txn_type === "OUT" ? -qty : qty;
      const key = inventoryKey(row);
      totals.set(key, (totals.get(key) || 0) + signedQty);
    });
    return totals;
  }, [ledgerRows]);
  const ledgerRowsWithBalance = useMemo(() => {
    const balances = new Map<string, number>();
    const ascendingRows = [...ledgerRows].sort(
      (a, b) =>
        new Date(a.txn_date || "").getTime() -
          new Date(b.txn_date || "").getTime() || Number(a.id) - Number(b.id),
    );

    const rowsWithBalance = ascendingRows.map((row) => {
      const key = inventoryKey(row);
      const signedQty =
        row.txn_type === "OUT"
          ? -Number(row.quantity || 0)
          : Number(row.quantity || 0);
      const balanceAfter = (balances.get(key) || 0) + signedQty;
      balances.set(key, balanceAfter);
      return { ...row, balance_after: balanceAfter };
    });

    return rowsWithBalance.sort(
      (a, b) =>
        new Date(b.txn_date || "").getTime() -
          new Date(a.txn_date || "").getTime() || Number(b.id) - Number(a.id),
    );
  }, [ledgerRows]);
  const availableForRow = (row: {
    donation_item_id?: number | string;
    item_name?: string;
    item_kind?: string;
    unit?: string;
  }) => currentQtyByItem.get(inventoryKey(row)) || 0;
  const reservedUtilized =
    projectInventory?.fundSummary?.reserved_utilized ??
    Math.min(
      Number(projectInventory?.fundSummary?.total_received || 0),
      Number(projectInventory?.fundSummary?.total_spent || 0),
    );
  const generalFundUsed = projectInventory?.fundSummary?.general_fund_used || 0;

  return (
    <div>
      <PageBreadcrumb
        title="Project Inventory"
        name="Project Inventory"
        breadCrumbItems={["Apps", "Projects"]}
      />

      <div className="mt-6 card p-5 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Project-Specific Stock & Funds
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Restricted in-kind and monetary donations only
            </p>
          </div>
          <select
            value={projectId}
            onChange={(event) => void handleProjectChange(event.target.value)}
            className="form-select w-full md:w-80 text-sm"
          >
            {(projectInventory?.projects || []).map((project) => (
              <option key={project.project_id} value={project.project_id}>
                {project.project_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-4 mb-4 items-stretch">
        {/* Selected Project */}
        <div className="card border-l-4 border-blue-500 p-4 h-full flex flex-col justify-center">
          <p className="text-xs text-slate-500 mb-1">Selected Project</p>
          <p className="text-base font-bold text-slate-800 dark:text-white leading-snug break-words">
            {selectedProject?.project_name || "-"}
          </p>
        </div>
        {/* Restricted Stock In */}
        <div className="card border-l-4 border-green-500 p-4 h-full flex flex-col justify-center">
          <p className="text-xs text-slate-500 mb-1">Restricted Stock In</p>
          <p className="text-2xl font-bold text-slate-800 dark:text-white">{stockInRows.length}</p>
        </div>
        {/* Project Funds Balance */}
        <div className="card border-l-4 border-yellow-500 p-4 h-full flex flex-col justify-center">
          <p className="text-xs text-slate-500 mb-1">Project Funds Balance</p>
          <p className="text-xl font-bold text-slate-800 dark:text-white">
            {formatCurrency(projectInventory?.fundSummary?.balance)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Reserved used: {formatCurrency(reservedUtilized)}
          </p>
        </div>
        {/* General NGO Used */}
        <div className="card border-l-4 border-cyan-500 p-4 h-full flex flex-col justify-center">
          <p className="text-xs text-slate-500 mb-1">General NGO Used</p>
          <p className="text-xl font-bold text-slate-800 dark:text-white">{formatCurrency(generalFundUsed)}</p>
        </div>
      </div>

      <div className="card mb-4 p-5">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["stockIn", "Stock In", "mgc_arrow_down_circle_line"],
              ["stockOut", "Stock Out", "mgc_arrow_up_circle_line"],
              ["ledger", "Ledger", "mgc_file_check_line"],
              ["funds", "Project Funds", "mgc_bank_line"],
            ] as const
          ).map(([key, label, icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`btn text-sm font-medium flex items-center gap-2 whitespace-nowrap ${
                activeTab === key
                  ? "bg-primary text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
              }`}
            >
              <i className={`${icon} text-base`} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {loading && !projectInventory ? (
          <div className="flex justify-center items-center h-64">
            <Preloader />
          </div>
        ) : (
          <>
            {activeTab === "stockIn" && (
              <table className="table-fixed w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    {[
                      ["Date", "w-[11%]"],
                      ["Item", "w-[24%]"],
                      ["Type", "w-[14%]"],
                      ["Qty", "w-[11%]"],
                      ["Available", "w-[11%]"],
                      ["Donor", "w-[20%]"],
                      ["Ref", "w-[12%]"],
                    ].map(([label, width]) => (
                      <th
                        key={label}
                        className={`px-3 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 ${width}`}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {stockInRows.length ? (
                    stockInRows.map((row) => (
                      <tr key={row.id}>
                        <td className="px-3 py-4 text-sm truncate">
                          {fmtDate(row.txn_date)}
                        </td>
                        <td className="px-3 py-4 text-sm font-medium truncate">
                          {row.item_name || "-"}
                        </td>
                        <td className="px-3 py-4 text-sm truncate">
                          {row.item_kind || "-"}
                        </td>
                        <td className="px-3 py-4 text-sm truncate">
                          {fmtNumber(row.quantity)} {row.unit || ""}
                        </td>
                        <td className="px-3 py-4 text-sm font-semibold truncate">
                          {fmtNumber(availableForRow(row))} {row.unit || ""}
                        </td>
                        <td className="px-3 py-4 text-sm truncate">
                          {row.donor_name || "-"}
                        </td>
                        <td className="px-3 py-4 text-sm truncate">
                          {row.reference_no || "-"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No project-specific stock in found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {activeTab === "stockOut" && (
              <table className="table-fixed w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    {[
                      "Date",
                      "Item",
                      "Type",
                      "Qty",
                      "Available",
                      "Remarks",
                    ].map(
                      (label) => (
                        <th
                          key={label}
                          className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400"
                        >
                          {label}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {stockOutRows.length ? (
                    stockOutRows.map((row) => (
                      <tr key={row.id}>
                        <td className="px-3 py-4 text-sm truncate">
                          {fmtDate(row.txn_date)}
                        </td>
                        <td className="px-3 py-4 text-sm font-medium truncate">
                          {row.item_name || "-"}
                        </td>
                        <td className="px-3 py-4 text-sm truncate">
                          {row.item_kind || "-"}
                        </td>
                        <td className="px-3 py-4 text-sm truncate">
                          {fmtNumber(row.quantity)} {row.unit || ""}
                        </td>
                        <td className="px-3 py-4 text-sm font-semibold truncate">
                          {fmtNumber(availableForRow(row))} {row.unit || ""}
                        </td>
                        <td className="px-3 py-4 text-sm truncate">
                          {row.remarks || "-"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No project-specific stock out found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {activeTab === "funds" && (
              <table className="table-fixed w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    {[
                      ["Donor Name", "w-[19%]"],
                      ["Donation", "w-[15%]"],
                      ["Date", "w-[11%]"],
                      ["Amount", "w-[15%] text-end"],
                      ["Reserved Used", "w-[15%] text-end"],
                      ["Balance", "w-[15%] text-end"],
                      ["Status", "w-[10%]"],
                    ].map(([label, width]) => (
                      <th
                        key={label}
                        className={`px-3 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 ${width}`}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {fundRows.length ? (
                    fundRows.map((row) => (
                      <tr key={row.donation_id}>
                        <td className="px-3 py-4 text-sm font-medium truncate">
                          {row.donor_name || "-"}
                        </td>
                        <td className="px-3 py-4 text-sm text-primary font-semibold truncate">
                          {row.donation_no || `#${row.donation_id}`}
                        </td>
                        <td className="px-3 py-4 text-sm truncate">
                          {fmtDate(row.donation_date)}
                        </td>
                        <td className="px-3 py-4 text-sm font-semibold text-success text-end truncate">
                          {formatCurrency(row.amount)}
                        </td>
                        <td className="px-3 py-4 text-sm text-end truncate">
                          {formatCurrency(row.utilized)}
                        </td>
                        <td className="px-3 py-4 text-sm font-bold text-end truncate">
                          {formatCurrency(row.balance)}
                        </td>
                        <td className="px-3 py-4 text-sm whitespace-nowrap">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded text-xs font-semibold ${statusBadgeClass(
                              String(row.payment_status || "").toLowerCase(),
                            )}`}
                          >
                            {row.payment_status || "-"}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No project-specific funds found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {activeTab === "ledger" && (
              <table className="table-fixed w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    {[
                      ["Date", "w-[11%]"],
                      ["Item", "w-[25%]"],
                      ["Direction", "w-[13%]"],
                      ["Type", "w-[15%]"],
                      ["Qty", "w-[12%]"],
                      ["Balance After", "w-[12%]"],
                      ["Party / Ref", "w-[12%]"],
                    ].map(([label, width]) => (
                      <th
                        key={label}
                        className={`px-3 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 ${width}`}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {ledgerRowsWithBalance.length ? (
                    ledgerRowsWithBalance.map((row) => {
                      const isIn = row.txn_type === "IN";
                      return (
                        <tr key={`${row.txn_type}-${row.id}`}>
                          <td className="px-3 py-4 text-sm truncate">
                            {fmtDate(row.txn_date)}
                          </td>
                          <td className="px-3 py-4 text-sm font-medium truncate">
                            {row.item_name || "-"}
                          </td>
                          <td className="px-3 py-4 text-sm whitespace-nowrap">
                            <span
                              className={`inline-flex px-2.5 py-1 rounded text-xs font-semibold ${
                                isIn
                                  ? "bg-success/10 text-success"
                                  : "bg-danger/10 text-danger"
                              }`}
                            >
                              {isIn ? "Stock In" : "Stock Out"}
                            </span>
                          </td>
                          <td className="px-3 py-4 text-sm truncate">
                            {row.item_kind || "-"}
                          </td>
                          <td className="px-3 py-4 text-sm truncate">
                            {isIn ? "+" : "-"}
                            {fmtNumber(row.quantity)} {row.unit || ""}
                          </td>
                          <td className="px-3 py-4 text-sm font-semibold truncate">
                            {fmtNumber((row as any).balance_after)} {row.unit || ""}
                          </td>
                          <td className="px-3 py-4 text-sm truncate">
                            {row.donor_name || row.reference_no || row.remarks || "-"}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No project-specific inventory ledger found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProjectInventoryPage;
