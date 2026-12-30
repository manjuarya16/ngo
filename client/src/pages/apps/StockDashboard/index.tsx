import React, { useEffect, useState } from "react";
import ReactApexChart from "react-apexcharts";
import { ApexOptions } from "apexcharts";
import { API } from "@/config";
import { PageBreadcrumb } from "../../../components";

const DashboardCard = ({ title, value, subtitle, subtitleColor = "text-gray-500 dark:text-gray-400", active = false, extraClass = "" }: any) => (
  <div className={`p-4 rounded-xl border ${active ? 'border-blue-200 bg-blue-50/30 dark:border-blue-800 dark:bg-blue-900/20' : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800'} shadow-sm flex flex-col h-full ${extraClass}`}>
    <h6 className="text-[10px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400 mb-2">{title}</h6>
    <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-1">{value}</h2>
    <p className={`text-[10px] ${subtitleColor} truncate mt-auto`}>{subtitle}</p>
  </div>
);

const ChartCard = ({ title, children, rightLabel }: any) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4 h-full flex flex-col">
    <div className="flex justify-between items-center mb-4">
      <h3 className="text-xs uppercase font-bold text-gray-700 dark:text-gray-300">{title}</h3>
      {rightLabel && <span className="text-[10px] text-gray-400">{rightLabel}</span>}
    </div>
    <div className="w-full flex-grow relative min-h-[200px]">
      {children}
    </div>
  </div>
);

const StockDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>({});

  const [trendCategories, setTrendCategories] = useState<string[]>([]);
  const [stockInSeries, setStockInSeries] = useState<number[]>([]);
  const [stockOutSeries, setStockOutSeries] = useState<number[]>([]);
  const [incomeSeries, setIncomeSeries] = useState<number[]>([]);
  const [expenseSeries, setExpenseSeries] = useState<number[]>([]);
  const [inKindDistributionSeries, setInKindDistributionSeries] = useState<number[]>([]);
  const [monetaryDistributionSeries, setMonetaryDistributionSeries] = useState<number[]>([]);

  const [stockBalanceSeries, setStockBalanceSeries] = useState<number[]>([]);
  const [fundBalanceSeries, setFundBalanceSeries] = useState<number[]>([]);

  const [categoryValuationLabels, setCategoryValuationLabels] = useState<string[]>([]);
  const [categoryValuationSeries, setCategoryValuationSeries] = useState<number[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await API.get("/stock-dashboard");
      if (res.data?.success) {
        const d = res.data.data;
        setData(d);

        if (d.monthlyTrend && Array.isArray(d.monthlyTrend)) {
          setTrendCategories(d.monthlyTrend.map((t: any) => t.month_name));
          setStockInSeries(d.monthlyTrend.map((t: any) => parseFloat(t.stock_in || 0)));
          setStockOutSeries(d.monthlyTrend.map((t: any) => parseFloat(t.stock_out || 0)));
          setIncomeSeries(d.monthlyTrend.map((t: any) => parseFloat(t.income || 0)));
          setExpenseSeries(d.monthlyTrend.map((t: any) => parseFloat(t.expense || 0)));
          setInKindDistributionSeries(d.monthlyTrend.map((t: any) => parseFloat(t.in_kind_distribution || t.stock_out || 0)));
          setMonetaryDistributionSeries(d.monthlyTrend.map((t: any) => parseFloat(t.monetary_distribution || 0)));
          setStockBalanceSeries(d.monthlyTrend.map((t: any) => parseFloat(t.stock_balance !== undefined ? t.stock_balance : (t.stock_in || 0))));
          setFundBalanceSeries(d.monthlyTrend.map((t: any) => parseFloat(t.fund_balance !== undefined ? t.fund_balance : (t.income || 0))));
        }

        if (d.categoryValuation && Array.isArray(d.categoryValuation) && d.categoryValuation.length > 0) {
          setCategoryValuationLabels(d.categoryValuation.map((c: any) => c.category));
          setCategoryValuationSeries(d.categoryValuation.map((c: any) => parseFloat(c.category_value)));
        } else {
          setCategoryValuationLabels([]);
          setCategoryValuationSeries([]);
        }
      }
    } catch (error) {
      console.error("Failed to fetch stock dashboard", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center font-medium text-gray-500">Loading inventory dashboard...</div>;
  }

  const consumablePct = data?.totalItems > 0 ? Math.round((data?.consumableCount / data?.totalItems) * 100) : 0;
  const nonConsumablePct = data?.totalItems > 0 ? Math.round((data?.nonConsumableCount / data?.totalItems) * 100) : 0;

  // -- Options for Charts --

  // 1. Stock In vs Stock Out (Bar)
  const stockInOutOptions: ApexOptions = {
    chart: { type: "bar", toolbar: { show: false }, fontFamily: 'inherit' },
    plotOptions: { bar: { columnWidth: "50%", borderRadius: 0 } },
    dataLabels: { enabled: false },
    xaxis: { categories: trendCategories, labels: { style: { fontSize: "10px", colors: "#9ca3af" } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { labels: { style: { fontSize: "10px", colors: "#9ca3af" } } },
    colors: ["#34c38f", "#f46a6a"], // Green and Red theme
    legend: { position: "bottom", horizontalAlign: 'center', markers: { radius: 0 }, fontSize: '11px' },
    grid: { borderColor: "#f3f4f6", strokeDashArray: 3 },
    noData: {
      text: "No stock movement data",
      align: "center",
      verticalAlign: "middle",
      style: { color: "#9ca3af", fontSize: "11px" }
    }
  };
  const stockInOutSeries = [
    { name: "Stock In", data: stockInSeries },
    { name: "Stock Out", data: stockOutSeries }
  ];

  // 2. Category-Wise Inventory Quantity (Donut)
  const categoryDonutOptions: ApexOptions = {
    chart: { type: "donut", fontFamily: 'inherit' },
    labels: categoryValuationLabels.length > 0 ? categoryValuationLabels : ["No Stock Items"],
    colors: ["#556ee6", "#34c38f", "#f1b44c", "#f46a6a", "#50a5f1", "#343a40"],
    legend: { position: "bottom", fontSize: "9px", markers: { radius: 0 } },
    dataLabels: { enabled: false },
    stroke: { width: 4, colors: ['#fff'] },
    plotOptions: { pie: { donut: { size: '65%' } } },
    tooltip: { y: { formatter: (value: number) => `${value.toLocaleString()} units` } },
    noData: {
      text: "No physical stock in catalogue",
      align: "center",
      verticalAlign: "middle",
      style: { color: "#9ca3af", fontSize: "11px" }
    }
  };

  // 3. Total Stock Quantity Trend (Running physical balance from backend)
  const stockValueTrendOptions: ApexOptions = {
    chart: { type: "line", toolbar: { show: false }, fontFamily: 'inherit', sparkline: { enabled: false } },
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: 3 },
    markers: { size: 4, strokeWidth: 0 },
    fill: { type: "solid", opacity: 0.08 },
    xaxis: { categories: trendCategories, labels: { style: { fontSize: "10px", colors: "#9ca3af" } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { labels: { style: { fontSize: "10px", colors: "#9ca3af" }, formatter: (value) => `${value.toLocaleString()} units` } },
    colors: ["#f1b44c"],
    grid: { borderColor: "#f3f4f6", strokeDashArray: 3 },
    legend: { show: false },
    tooltip: { y: { formatter: (value: number) => `${value.toLocaleString()} units` } },
    noData: {
      text: "No stock trend data",
      align: "center",
      verticalAlign: "middle",
      style: { color: "#9ca3af", fontSize: "11px" }
    }
  };
  const stockValueTrendSeries = [{ name: "Stock Qty", data: stockBalanceSeries }];

  // 4. In-kind distribution trend (quantity-based)
  const inKindDistributionTrendOptions: ApexOptions = {
    chart: { type: "bar", toolbar: { show: false }, fontFamily: 'inherit' },
    plotOptions: { bar: { columnWidth: "50%", borderRadius: 0 } },
    dataLabels: { enabled: false },
    xaxis: { categories: trendCategories, labels: { style: { fontSize: "10px", colors: "#9ca3af" } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { labels: { style: { fontSize: "10px", colors: "#9ca3af" }, formatter: (value) => `${value.toLocaleString()} units` } },
    colors: ["#34c38f"],
    grid: { borderColor: "#f3f4f6", strokeDashArray: 3 },
    legend: { show: false },
    tooltip: { y: { formatter: (value: number) => `${value.toLocaleString()} units` } },
    noData: {
      text: "No in-kind distributions",
      align: "center",
      verticalAlign: "middle",
      style: { color: "#9ca3af", fontSize: "11px" }
    }
  };
  const inKindDistributionTrendSeries = [{ name: "In-Kind Distribution", data: inKindDistributionSeries }];

  // 5. Fund amount distribution trend (money-based)
  const fundAmountTrendOptions: ApexOptions = {
    chart: { type: "bar", toolbar: { show: false }, fontFamily: 'inherit' },
    plotOptions: { bar: { columnWidth: "60%", borderRadius: 0 } },
    dataLabels: { enabled: false },
    xaxis: { categories: trendCategories, labels: { style: { fontSize: "10px", colors: "#9ca3af" } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { 
      labels: { 
        style: { fontSize: "10px", colors: "#9ca3af" }, 
        formatter: (value) => Math.abs(value) >= 1000 ? "₹" + (value / 1000).toLocaleString("en-IN", { maximumFractionDigits: 1 }) + "k" : "₹" + value.toLocaleString("en-IN")
      } 
    },
    colors: ["#556ee6"],
    grid: { borderColor: "#f3f4f6", strokeDashArray: 3 },
    legend: { show: false },
    tooltip: { shared: true, intersect: false, followCursor: true, y: { formatter: (value: number) => `₹${value.toLocaleString("en-IN")}` } },
    states: { hover: { filter: { type: 'none' } } },
    noData: {
      text: "No monetary distributions",
      align: "center",
      verticalAlign: "middle",
      style: { color: "#9ca3af", fontSize: "11px" }
    }
  };
  const fundAmountTrendSeries = [{ name: "Fund Amount", data: monetaryDistributionSeries }];

  // 6. Consumable vs Non-Consumable (Donut)
  const totalPhysicalItems = (data?.consumableCount || 0) + (data?.nonConsumableCount || 0);
  const consumableDonutSeries = totalPhysicalItems > 0
    ? [data?.consumableCount || 0, data?.nonConsumableCount || 0]
    : [];
  const consumableDonutLabels = totalPhysicalItems > 0
    ? ["Consumable", "Non-Consumable"]
    : ["No Data"];
  const consumableDonutOptions: ApexOptions = {
    chart: { type: "donut", fontFamily: 'inherit' },
    labels: consumableDonutLabels,
    colors: ["#34c38f", "#f1b44c"],
    legend: { position: "bottom", fontSize: "10px", markers: { radius: 0 } },
    dataLabels: { enabled: false },
    stroke: { width: 4, colors: ['#fff'] },
    plotOptions: { pie: { donut: { size: '65%' } } },
    noData: {
      text: "No items in catalogue",
      align: "center",
      verticalAlign: "middle",
      style: { color: "#9ca3af", fontSize: "11px" }
    }
  };

  // 7. Fund Balance Trend (Area)
  const fundBalanceTrendOptions: ApexOptions = {
    chart: { type: "area", toolbar: { show: false }, fontFamily: 'inherit' },
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: 2 },
    fill: { type: "gradient", gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05, stops: [0, 100] } },
    xaxis: { categories: trendCategories, labels: { style: { fontSize: "10px", colors: "#9ca3af" } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { 
      labels: { 
        style: { fontSize: "10px", colors: "#9ca3af" }, 
        formatter: (value) => Math.abs(value) >= 1000 ? "₹" + (value / 1000).toLocaleString("en-IN", { maximumFractionDigits: 1 }) + "k" : "₹" + value.toLocaleString("en-IN")
      } 
    },
    colors: ["#556ee6"], // Primary Blue Theme
    grid: { borderColor: "#f3f4f6", strokeDashArray: 3 },
    legend: { show: false },
    tooltip: { y: { formatter: (value: number) => `₹${value.toLocaleString("en-IN")}` } },
    noData: {
      text: "No fund balance history",
      align: "center",
      verticalAlign: "middle",
      style: { color: "#9ca3af", fontSize: "11px" }
    }
  };
  const fundBalanceTrendSeries = [{ name: "Balance", data: fundBalanceSeries }];

  // 8. Income vs Expense (Bar)
  const incomeExpenseOptions: ApexOptions = {
    chart: { type: "bar", toolbar: { show: false }, fontFamily: 'inherit' },
    plotOptions: { bar: { columnWidth: "60%", borderRadius: 0 } },
    dataLabels: { enabled: false },
    xaxis: { categories: trendCategories, labels: { style: { fontSize: "10px", colors: "#9ca3af" } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { 
      labels: { 
        style: { fontSize: "10px", colors: "#9ca3af" }, 
        formatter: (value) => Math.abs(value) >= 1000 ? "₹" + (value / 1000).toLocaleString("en-IN", { maximumFractionDigits: 1 }) + "k" : "₹" + value.toLocaleString("en-IN")
      } 
    },
    colors: ["#34c38f", "#f46a6a"], // Green and Red Theme
    legend: { position: "bottom", horizontalAlign: 'center', markers: { radius: 0 }, fontSize: '11px' },
    grid: { borderColor: "#f3f4f6", strokeDashArray: 3 },
    tooltip: { y: { formatter: (value: number) => `₹${value.toLocaleString("en-IN")}` } },
    noData: {
      text: "No income or expense data",
      align: "center",
      verticalAlign: "middle",
      style: { color: "#9ca3af", fontSize: "11px" }
    }
  };
  const incomeExpenseSeries = [
    { name: "Income", data: incomeSeries },
    { name: "Expense", data: expenseSeries }
  ];


  return (
    <div className="bg-[#f8f9fa] min-h-screen pb-10">
      <div className="pt-2 px-6">
        <PageBreadcrumb title="Stock Dashboard" name="Dashboard" breadCrumbItems={["Apps", "Stock Dashboard"]} />
      </div>

      <div className="px-6 mx-auto max-w-7xl space-y-10">

        {/* ======================================= */}
        {/* SECTION 1: STOCK OVERVIEW               */}
        {/* ======================================= */}
        <section>
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-800 font-serif">Stock Overview — All Key Points, One Page</h2>
            <p className="text-xs text-gray-500">Current inventory position, movement trends, and the items that need attention today — consolidated from every branch and category.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4 mb-6">
            <DashboardCard
              title="TOTAL ITEMS"
              value={data?.totalItems || 0}
              subtitle={`Across ${data?.totalCategories || 0} categories`}
            />
            <DashboardCard
              title="CURRENT STOCK"
              value={`${(data?.currentStock || 0).toLocaleString()} units`}
              subtitle="All branches"
            />
            <DashboardCard
              title="CONSUMABLE ITEMS"
              value={data?.consumableCount || 0}
              subtitle={`${consumablePct}% of catalogue`}
            />
            <DashboardCard
              title="NON-CONSUMABLE"
              value={data?.nonConsumableCount || 0}
              subtitle={`${nonConsumablePct}% of catalogue`}
            />
          </div>

          <div className="mb-4 mt-8">
            <h3 className="text-lg font-bold text-gray-800 font-serif">Inventory Composition & Flow</h3>
          </div>

          {/* Row 1 Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-4">
            <div className="lg:col-span-3">
              <ChartCard title="STOCK IN VS STOCK OUT" rightLabel="Last 6 months">
                <ReactApexChart options={stockInOutOptions} series={stockInOutSeries} type="bar" height="100%" className="min-h-[250px]" />
              </ChartCard>
            </div>
            <div className="lg:col-span-2">
              <ChartCard title="CATEGORY-WISE INVENTORY QUANTITY">
                <ReactApexChart options={categoryDonutOptions} series={categoryValuationSeries} type="donut" height="100%" className="min-h-[250px]" />
              </ChartCard>
            </div>
          </div>

          {/* Row 2: two columns - Quantity and In-Kind */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ChartCard title="TOTAL STOCK QUANTITY TREND">
              <ReactApexChart options={stockValueTrendOptions} series={stockValueTrendSeries} type="line" height="100%" className="min-h-[220px]" />
            </ChartCard>
            <ChartCard title="IN-KIND DISTRIBUTION TREND">
              <ReactApexChart options={inKindDistributionTrendOptions} series={inKindDistributionTrendSeries} type="bar" height="100%" className="min-h-[220px]" />
            </ChartCard>
          </div>

          {/* Row 3: two columns - Consumable donut and Fund amount */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <ChartCard title="CONSUMABLE VS NON-CONSUMABLE">
              <ReactApexChart options={consumableDonutOptions} series={consumableDonutSeries} type="donut" height="100%" className="min-h-[220px]" />
            </ChartCard>
            <ChartCard title="FUND AMOUNT TREND">
              <ReactApexChart options={fundAmountTrendOptions} series={fundAmountTrendSeries} type="bar" height="100%" className="min-h-[220px]" />
            </ChartCard>
          </div>
        </section>

        {/* ======================================= */}
        {/* SECTION 2: FUND SUMMARY                 */}
        {/* ======================================= */}
        <section className="mt-12 pt-8 border-t border-gray-200">
          <div className="mb-6 flex justify-between items-end">
            <h2 className="text-xl font-bold text-gray-800 font-serif">Fund Summary</h2>
            <span className="text-xs text-gray-500">Linked to stock purchases & distribution</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4 mb-6">
            <DashboardCard
              title="TOTAL FUND BALANCE"
              value={`₹${(data?.fundSummary?.total_fund_balance || 0).toLocaleString("en-IN")}`}
              subtitle={`Received: ₹${(data?.fundSummary?.total_received_all_time || 0).toLocaleString("en-IN")} | Spent: ₹${(data?.fundSummary?.total_spent_all_time || 0).toLocaleString("en-IN")}`}
              active={true}
              subtitleColor="text-blue-600 dark:text-blue-400"
            />
            <DashboardCard
              title="OPENING BALANCE"
              value={`₹${(data?.fundSummary?.opening_balance || 0).toLocaleString("en-IN")}`}
              subtitle="Before this month"
            />
            <DashboardCard
              title="INCOME (THIS MONTH)"
              value={`₹${(data?.fundSummary?.income_this_month || 0).toLocaleString("en-IN")}`}
              subtitle="Donations, CSR, grants"
            />
            <DashboardCard
              title="EXPENSES (THIS MONTH)"
              value={`₹${(data?.fundSummary?.expense_this_month || 0).toLocaleString("en-IN")}`}
              subtitle="Purchases, ops, travel"
              subtitleColor="text-red-500"
            />
            <DashboardCard
              title="STOCK-LINKED SPEND"
              value={`₹${(data?.fundSummary?.stock_linked_spend || 0).toLocaleString("en-IN")}`}
              subtitle="Purchases this month"
            />
            <DashboardCard
              title="DISTRIBUTION VALUE"
              value={`₹${(data?.fundSummary?.distribution_value || 0).toLocaleString("en-IN")}`}
              subtitle="Given out this month"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-3">
              <ChartCard title="FUND BALANCE TREND">
                <ReactApexChart options={fundBalanceTrendOptions} series={fundBalanceTrendSeries} type="area" height="100%" className="min-h-[250px]" />
              </ChartCard>
            </div>
            <div className="lg:col-span-2">
              <ChartCard title="INCOME VS EXPENSE">
                <ReactApexChart options={incomeExpenseOptions} series={incomeExpenseSeries} type="bar" height="100%" className="min-h-[250px]" />
              </ChartCard>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
};

export default StockDashboard;
