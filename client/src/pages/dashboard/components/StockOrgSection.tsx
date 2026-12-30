import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useDashboard } from "../useDashboard";
import {
  C,
  ErrorState,
  MiniStat,
  Pill,
  SectionHeader,
  Skel,
  StatTile,
  formatCompactCurrency,
  formatCount,
  parseAmount,
  parseCount,
  useChartColors,
} from "./shared";

const StockOrgSection = () => {
  const { data, loading, error } = useDashboard();
  const cc = useChartColors();

  const totalItems = parseCount(data?.stock?.total_items);
  const totalStock = parseAmount(data?.stock?.total_stock);
  const lowStock = parseCount(data?.stock?.low_stock_items);
  const inactiveItems = parseCount(data?.stock?.inactive_items);
  const activeItems = Math.max(totalItems - inactiveItems, 0);

  const branchesTotal = parseCount(data?.branches?.total);
  const branchesActive = parseCount(data?.branches?.active);
  const branchesInactive = parseCount(data?.branches?.inactive);
  const departmentsTotal = parseCount(data?.departments?.total);
  const departmentsActive = parseCount(data?.departments?.active);

  const stockOptions: ApexOptions = {
    chart: { type: "bar", toolbar: { show: false } },
    colors: [C.primary, C.success, C.warning, C.danger],
    plotOptions: {
      bar: {
        columnWidth: "52%",
        distributed: true,
        borderRadius: 10,
      },
    },
    dataLabels: {
      enabled: true,
      style: { colors: ["#FFFFFF"], fontWeight: 700 },
      formatter: (value) => formatCount(Number(value)),
    },
    xaxis: {
      categories: ["Total", "Active", "Low Stock", "Inactive"],
      labels: { style: { colors: Array(4).fill(cc.muted) } },
      axisTicks: { show: false },
      axisBorder: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: [cc.muted] },
      },
    },
    legend: { show: false },
    grid: { borderColor: cc.line, strokeDashArray: 4 },
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: (value) => `${formatCount(Number(value))} items`,
      },
    },
  };

  return (
    <section className="mb-7">
      <SectionHeader
        eyebrow="Resources"
        title="Stock and organisation structure"
        description="Inventory and organisational metrics are mapped to the exact stock, branch, and department keys from the summary response."
      />

      <div className="grid xl:grid-cols-[1.15fr_1fr] gap-5">
        {error ? (
          <>
            <ErrorState title="Stock management" error={error} />
            <ErrorState title="Organisation structure" error={error} />
          </>
        ) : (
          <>
            <div className="db-panel">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                  <h3 className="db-card-title">Stock management</h3>
                  <p className="db-card-description mt-1.5">
                    Total items, stock quantity, low stock alerts, and inactive inventory
                  </p>
                </div>
                <Pill variant={lowStock > 0 ? "warning" : "success"}>
                  {formatCount(lowStock)} low stock
                </Pill>
              </div>

              {loading ? (
                <div className="flex flex-col gap-4">
                  <Skel className="h-72 w-full" />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((item) => (
                      <Skel key={item} className="h-24 w-full" />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="db-highlight-card db-highlight-card-primary">
                    <p className="db-stat-label">Stock inventory summary</p>
                  
                    <p className="db-card-description mt-2">
                      Total stock items currently tracked across all branches and departments
                    </p>
                    <div className="mt-4">
                      <ReactApexChart
                        options={stockOptions}
                        series={[{ name: "Stock", data: [totalItems, activeItems, lowStock, inactiveItems] }]}
                        type="bar"
                        height={220}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <StatTile label="Total Items" value={formatCount(totalItems)} tone="primary" />
                    {/* <StatTile label="Stock Quantity" value={formatCompactCurrency(totalStock)} tone="teal" /> */}
                    <StatTile label="Active Items" value={formatCount(activeItems)} tone="success" />
                    <StatTile label="Inactive Items" value={formatCount(inactiveItems)} tone="danger" />
                  </div>
                </div>
              )}
            </div>

            <div className="db-panel">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                  <h3 className="db-card-title">Organisation structure</h3>
                  <p className="db-card-description mt-1.5">
                    Branch and department counts available from the current backend summary
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2, 3, 4, 5].map((item) => (
                    <Skel key={item} className="h-24 w-full" />
                  ))}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <MiniStat label="Total Departments" value={formatCount(departmentsTotal)} />
                    <MiniStat label="Active Departments" value={formatCount(departmentsActive)} />
                    <MiniStat label="Active Branches" value={formatCount(branchesActive)} />
                  </div>
                  <div
                    className="db-highlight-card db-highlight-card-warning mt-4">
                    <p className="db-stat-label">Stock value context</p>
                    <p className="db-highlight-value">
                      {formatCompactCurrency(totalStock)}
                    </p>
                    <p className="db-card-d escription mt-2">
                      Current stock quantity spread across {formatCount(totalItems)} inventory item types.
                    </p>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default StockOrgSection;
