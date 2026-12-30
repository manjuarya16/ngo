import React, { useEffect, useState } from "react";
import { PageBreadcrumb } from "../../../components";
import ReactApexChart from "react-apexcharts";
import { beneficiaryService } from "@/store/beneficiaryStore";
import { API } from "@/config";
import { ApexOptions } from "apexcharts";

const BeneficiaryDashboard = () => {
  const [totalBeneficiaries, setTotalBeneficiaries] = useState(0);
  const [activeBeneficiaries, setActiveBeneficiaries] = useState(0);
  const [typeSeries, setTypeSeries] = useState([120, 35]); // mock initially
  const [statusSeries, setStatusSeries] = useState([15, 2, 1]); // mock initially
  
  const [inactiveBeneficiaries, setInactiveBeneficiaries] = useState(0);
  const [bplCount, setBplCount] = useState(0);
  const [genderCapturedCount, setGenderCapturedCount] = useState(0);
  const [maleCount, setMaleCount] = useState(0);
  const [femaleCount, setFemaleCount] = useState(0);
  const [enrolledCount, setEnrolledCount] = useState(0);

  const [trendSeries, setTrendSeries] = useState([{ name: "Enrollments", data: [0, 0, 0, 0, 0, 0] }]);
  const [ageSeries, setAgeSeries] = useState([{ name: "Beneficiaries", data: [0, 0, 0, 0, 0, 0] }]);
  const [ageDobCoverage, setAgeDobCoverage] = useState("");
  
  const [outcomeSeries, setOutcomeSeries] = useState([{ name: "Total Distributions", data: [] as number[] }]);
  const [outcomeOptions, setOutcomeOptions] = useState<ApexOptions>({
    chart: { type: "bar", height: 220, toolbar: { show: false } },
    plotOptions: { bar: { columnWidth: "45%", borderRadius: 2 } },
    dataLabels: { enabled: false },
    xaxis: { categories: [], labels: { style: { fontSize: "10px" } } },
    yaxis: { 
      title: { text: "Total Distributions", style: { fontSize: "10px" } }, 
      labels: { 
        style: { fontSize: "10px" },
        formatter: (val: number) => { return val % 1 === 0 ? val.toString() : val.toFixed(2); }
      } 
    },
    colors: ["#556ee6"],
  });

  const [trendOptions, setTrendOptions] = useState<ApexOptions>({
    chart: { type: "area", height: 220, toolbar: { show: false } },
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: 2 },
    xaxis: {
      categories: ["", "", "", "", "", ""],
      labels: { style: { fontSize: "10px" } }
    },
    yaxis: { labels: { style: { fontSize: "10px" } } },
    colors: ["#f1b44c"],
    fill: { type: "gradient", gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05, stops: [20, 100] } },
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch up to 1000 records to calculate accurate stats
        const data = await beneficiaryService.getBeneficiariesPaginated(1, 1000);
        setTotalBeneficiaries(data.total);
        setActiveBeneficiaries(data.active_count);
        
        let personCount = 0;
        let orgCount = 0;
        let activeCount = 0;
        let inactiveCount = 0;
        let reviewCount = 0;
        let bpl = 0;
        let genderCaptured = 0;
        let males = 0;
        let females = 0;
        let enrolled = 0; // fallback if API fails
        
        let ageCounts = [0, 0, 0, 0, 0, 0]; // 0-10, 11-20, 21-30, 31-40, 41-50, 51+
        let ageDobCoverage = "";

        
        try {
          const enrollmentsRes = await API.get('/beneficiary/enrollments/total');
          enrolled = enrollmentsRes.data?.count || 0;
        } catch (e) {
          console.error("Error fetching total enrollments", e);
        }

        // Fetch age band stats from dedicated backend endpoint (covers ALL beneficiaries)
        try {
          const ageBandRes = await API.get('/beneficiary/age-band-stats');
          if (ageBandRes.data?.success && ageBandRes.data?.data) {
            const abd = ageBandRes.data.data;
            ageCounts = abd.bands || ageCounts;
            ageDobCoverage = ` (${abd.total_with_dob} with DOB)`;
          }
        } catch (e) {
          console.error("Error fetching age band stats", e);
        }

        try {
          const listRes = await API.get('/beneficiarytracking');
          const records = listRes.data?.data || [];
          
          const itemTotals: Record<string, number> = {};
          const regex = /(?:^|,)\s*(.*?)\s*\(([\d.]+)\s*.*?\)/g;

          records.forEach((record: any) => {
            if (!record.subtypes) return;
            let match;
            while ((match = regex.exec(record.subtypes)) !== null) {
              const itemName = match[1].trim();
              const qty = Number(match[2]);
              if (itemName && !isNaN(qty)) {
                itemTotals[itemName] = (itemTotals[itemName] || 0) + qty;
              }
            }
          });

          const sortedItems = Object.entries(itemTotals)
            .map(([item_name, count]) => ({ item_name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

          const itemNames = sortedItems.map((d: any) => d.item_name);
          const counts = sortedItems.map((d: any) => d.count);

          setOutcomeOptions(prev => ({
            ...prev,
            xaxis: { ...prev.xaxis, categories: itemNames }
          }));
          setOutcomeSeries([{ name: "Total Distributions", data: counts }]);
        } catch (e) {
          console.error("Error fetching outcome stats from tracking", e);
        }

        try {
          const vulnRes = await API.get('/dashboard/vulnerabilities');
          if (vulnRes.data?.data) {
            const colors = ["bg-teal-600", "bg-orange-500", "bg-rose-500", "bg-purple-600", "bg-emerald-800", "bg-amber-600", "bg-emerald-500", "bg-gray-500", "bg-gray-400"];
            const data = vulnRes.data.data;
            const maxCount = Math.max(...data.map((d: any) => d.count), 1);
            
            const formattedData = data.map((d: any, idx: number) => ({
              title: d.title,
              count: d.count,
              color: colors[idx % colors.length],
              percent: (d.count / maxCount) * 100
            }));
            setVulnerabilityData(formattedData);
          }
        } catch (e) {
          console.error("Error fetching vulnerability data", e);
        }

        const months: string[] = [];
        const counts: number[] = [0, 0, 0, 0, 0, 0];
        const now = new Date();
        
        // Initialize last 6 months labels
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          months.push(d.toLocaleString('default', { month: 'short' }));
        }
        
        setTrendOptions(prev => ({
          ...prev,
          xaxis: { ...prev.xaxis, categories: months }
        }));

        if (data.data && Array.isArray(data.data)) {
          data.data.forEach((item: any) => {
            // Trend calculation
            const dateStr = item.created_at || item.registration_date;
            if (dateStr) {
              const date = new Date(dateStr);
              const diffMonths = (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth());
              if (diffMonths >= 0 && diffMonths < 6) {
                counts[5 - diffMonths]++;
              }
            }

            // Type counts
            const entityId = String(item.entity_type);
            const entityName = String(item.entity_type_name || "").toLowerCase();
            
            if (entityId === "265" || entityName === "person") {
              personCount++;
            } else if (entityId === "266" || entityName === "organization") {
              orgCount++;
            } else {
              // fallback if unassigned, count as Person for now or skip
              personCount++;
            }

            // Status counts
            const status = String(item.status || "").toLowerCase();
            if (["active", "a", "1"].includes(status)) {
              activeCount++;
            } else if (["inactive", "i", "0"].includes(status)) {
              inactiveCount++;
            } else {
              // treat everything else as under review
              reviewCount++;
            }

            // Extra metrics
            const bplVal = String(item.bpl_holder || "").toLowerCase();
            if (bplVal === "true" || bplVal === "yes" || bplVal === "1") {
              bpl++;
            }

            if (String(item.gender_id) === "129" || String(item.gender).toLowerCase() === "male") {
              males++;
              genderCaptured++;
            } else if (String(item.gender_id) === "130" || String(item.gender).toLowerCase() === "female") {
              females++;
              genderCaptured++;
            } else if (item.gender_id || item.gender) {
              genderCaptured++;
            }

            // Age Band Calculation is now done via dedicated API endpoint above

          });
        }
        
        setTrendSeries([{ name: "Enrollments", data: counts }]);
        
        setTypeSeries([personCount, orgCount]);
        setStatusSeries([activeCount, inactiveCount, reviewCount]);
        setBplCount(bpl);
        setGenderCapturedCount(genderCaptured);
        setMaleCount(males);
        setFemaleCount(females);
        setEnrolledCount(enrolled);
        setAgeSeries([{ name: "Beneficiaries", data: ageCounts }]);
        setAgeDobCoverage(ageDobCoverage);
      } catch (error) {
        console.error("Error fetching beneficiary stats", error);
      }
    };
    fetchStats();
  }, []);

  // --- MOCK DATA FOR CHARTS ---

  // 1. Status Chart (Donut)
  const statusOptions: ApexOptions = {
    chart: { type: "donut", height: 260 },
    labels: ["Active", "Inactive", "Under Review"],
    colors: ["#34c38f", "#f46a6a", "#f1b44c"],
    legend: { position: "bottom", fontSize: "12px" },
    dataLabels: { enabled: false },
  };
  // statusSeries is now state

  // 2. Person vs Organization (Pie)
  const typeOptions: ApexOptions = {
    chart: { type: "pie", height: 260 },
    labels: ["Person", "Organization"],
    colors: ["#556ee6", "#f46a6a"],
    legend: { position: "bottom", fontSize: "12px" },
    dataLabels: { enabled: false },
  };
  // typeSeries is now state

  // 3. Age Band Chart (Bar)
  const ageOptions: ApexOptions = {
    chart: { type: "bar", height: 260, toolbar: { show: false } },
    plotOptions: {
      bar: { borderRadius: 2, horizontal: true },
    },
    dataLabels: { enabled: false },
    xaxis: { categories: ["0-10", "11-20", "21-30", "31-40", "41-50", "51+"], labels: { style: { fontSize: "10px" } } },
    yaxis: { labels: { style: { fontSize: "10px" } } },
    colors: ["#34c38f"],
  };
  // ageSeries is now state

  // outcomeOptions and outcomeSeries are now in state

  // trendOptions and trendSeries are now in state

  const [vulnerabilityData, setVulnerabilityData] = useState<any[]>([]);

  // --- SUBCOMPONENTS FOR LAYOUT ---

  const SummaryCard = ({ title, value, subtitle, highlightClass = "" }: any) => (
    <div className={`card p-3 border-t-4 ${highlightClass || "border-gray-200 dark:border-gray-700"}`}>
      <h6 className="text-[10px] uppercase font-semibold text-gray-500 mb-2 truncate">{title}</h6>
      <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-1">{value}</h2>
      <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{subtitle}</p>
    </div>
  );

  const ChartCard = ({ title, badgeText, badgeColor, children }: any) => (
    <div className="card p-3 h-full flex flex-col">
      <div className="flex justify-between items-center mb-2">
        <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate">{title}</h4>
        {badgeText && (
          <span className={`px-1.5 py-0.5 text-[9px] font-semibold rounded border ${badgeColor}`}>
            {badgeText}
          </span>
        )}
      </div>
      <div className="flex-1 flex justify-center items-center">
        <div className="w-full">{children}</div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col w-full p-4 box-border">
      <div className="flex justify-between items-end mb-2 flex-shrink-0">
        <div>
          <h1 className="text-lg font-bold text-gray-800 dark:text-gray-100 leading-tight">Beneficiaries & Impact</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Beneficiary master, family, education, services rendered, and benefit distribution tracking.
          </p>
        </div>
      </div>

      {/* TOP SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3 flex-shrink-0">
        <SummaryCard 
          title="TOTAL BENEFICIARIES" 
          value={totalBeneficiaries} 
          subtitle="" 
          highlightClass="border-green-600"
        />
        <SummaryCard 
          title="ENROLLED IN PROJECTS" 
          value={enrolledCount} 
          subtitle="" 
          highlightClass="border-gray-800 dark:border-gray-300"
        />
        <SummaryCard 
          title="GENDER DATA CAPTURED" 
          value={`M: ${maleCount} | F: ${femaleCount}`} 
          subtitle="" 
          highlightClass="border-gray-800 dark:border-gray-300"
        />
      </div>

        {/* VULNERABILITY CARDS */}
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-3">Vulnerability Snapshot</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {vulnerabilityData.map((item, idx) => (
              <div key={idx} className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`w-2 h-2 rounded-sm ${item.color}`}></span>
                  <h5 className="font-semibold text-gray-700 dark:text-gray-300 text-[11px] uppercase tracking-wider">{item.title}</h5>
                </div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{item.count}</h2>
                <div className="w-full bg-gray-100 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.percent}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

      <div className="flex flex-col gap-3 mb-4">
        {/* MIDDLE CHARTS (ACTUAL) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <ChartCard title="Status" badgeText="ACTUAL" badgeColor="bg-gray-100 text-gray-600 border-gray-300">
            <ReactApexChart options={statusOptions} series={statusSeries} type="donut" height={260} />
          </ChartCard>
          <ChartCard title="Person vs Organization" badgeText="ACTUAL" badgeColor="bg-gray-100 text-gray-600 border-gray-300">
            <ReactApexChart options={typeOptions} series={typeSeries} type="pie" height={260} />
          </ChartCard>
          <ChartCard title={`Age band (recorded)${ageDobCoverage}`} badgeText="ACTUAL" badgeColor="bg-gray-100 text-gray-600 border-gray-300">
            <ReactApexChart options={ageOptions} series={ageSeries} type="bar" height={260} />
          </ChartCard>
        </div>

        {/* BOTTOM CHARTS (SCENARIO / ACTUAL) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <ChartCard title="Top 5 Distributed Benefit Items" badgeText="ACTUAL" badgeColor="bg-gray-100 text-gray-600 border-gray-300">
            <div className="text-gray-500 text-[10px] mb-2 truncate">
              Calculated from actual program distributions
            </div>
            <ReactApexChart options={outcomeOptions} series={outcomeSeries} type="bar" height={220} />
          </ChartCard>
          <ChartCard title="Enrollment trend" badgeText="ACTUAL" badgeColor="bg-gray-100 text-gray-600 border-gray-300">
            <div className="text-gray-500 text-[10px] mb-2 truncate">
              Last 6-month new-enrollment trend
            </div>
            <ReactApexChart options={trendOptions} series={trendSeries} type="area" height={220} />
          </ChartCard>
        </div>
      </div>
    </div>
  );
};

export default BeneficiaryDashboard;
