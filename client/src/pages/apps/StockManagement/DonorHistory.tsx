import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../components";
import { useStockStore } from "@/store/stockStore";
import { fmtDate, fmtNumber, MovementTable } from "./components";
import { detectUnit } from "@/helpers";

const DonorHistory = () => {
  const navigate = useNavigate();
  const {
    stockDonors,
    donorHistory,
    loading,
    fetchStockDonors,
    fetchDonorHistory,
  } = useStockStore();

  const [selectedDonor, setSelectedDonor] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchStockDonors();
  }, []);

  const handleDonorSelect = (donorName: string) => {
    setSelectedDonor(donorName);
    if (donorName) fetchDonorHistory(donorName);
  };

  const filteredDonors = stockDonors.filter((d) =>
    d.donor_name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div>
      <PageBreadcrumb
        title="Donor Contribution History"
        name="Donor History"
        breadCrumbItems={["Apps", "Stock Management", "Donor History"]}
      />

      <div className="mt-6">
        {/* Donor List */}
        <div className="card p-6 mb-6">
          <h3 className="text-lg font-semibold mb-4">Select Donor</h3>
          <div className="mb-4">
            <input
              type="text"
              className="form-input"
              placeholder="Search donor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="overflow-x-hidden">
            <table className="table-fixed w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  {[
                    "Donor Name",
                    "Total Receipts",
                    "Last Donation Date",
                    "",
                  ].map((h) => (
                    <th key={h} className="text-left p-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredDonors.length ? (
                  filteredDonors.map((d) => (
                    <tr
                      key={d.donor_name}
                      onClick={() => handleDonorSelect(d.donor_name)}
                      className="border-b hover:bg-gray-50 cursor-pointer"
                    >
                      <td className="p-3 font-medium">{d.donor_name}</td>
                      <td className="p-3">{d.total_receipts}</td>
                      <td className="p-3">{fmtDate(d.last_date)}</td>
                      <td className="p-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDonorSelect(d.donor_name);
                          }}
                          className="btn btn-sm bg-info/20 text-info hover:bg-info hover:text-white"
                        >
                          View History
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-gray-500">
                      No donation receipts found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Donor History */}
        {selectedDonor && (
          <div className="card p-6">
            <h3 className="text-lg font-semibold mb-4">
              Contributions by{" "}
              <span className="text-info">{selectedDonor}</span>
            </h3>

            {loading ? (
              <div className="flex justify-center py-12">
                <Preloader />
              </div>
            ) : (
              <MovementTable
                headings={[
                  "Date",
                  "Item",
                  "Qty",
                  "Unit Cost",
                  "Total Cost",
                  "Invoice No",
                  "Remarks",
                ]}
                rows={donorHistory.map((row) => [
                  fmtDate(row.received_date),
                  `${row.item_code || ""} ${row.item_name || ""}`.trim(),
                  `${fmtNumber(row.qty)} ${row.unit && row.unit !== "Piece" && row.unit !== "Pcs" ? row.unit : detectUnit("", row.item_name || "")}`.trim(),
                  `Rs. ${fmtNumber(row.unit_cost)}`,
                  `Rs. ${fmtNumber(row.total_cost)}`,
                  row.invoice_no || "-",
                  row.remarks || "-",
                ])}
                columnClassNames={[
                  "w-28",
                  "max-w-[320px] truncate overflow-hidden",
                  "w-20",
                  "w-28",
                  "w-28",
                  "w-28",
                  "max-w-[200px] truncate overflow-hidden",
                ]}
              />
            )}
          </div>
        )}

        {/* Back Button */}
        <div className="mt-6">
          <button
            onClick={() => navigate("/apps/stock-management")}
            className="btn bg-gray-200 text-gray-700"
          >
            Back to Stock Management
          </button>
        </div>
      </div>
    </div>
  );
};

export default DonorHistory;
