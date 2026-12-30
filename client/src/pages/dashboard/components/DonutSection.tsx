import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { Users, UserCheck, Building2, User } from "lucide-react";
import { useDashboard } from "../useDashboard";
import {
  C,
  EmptyState,
  ErrorState,
  MiniStat,
  SectionHeader,
  Skel,
  formatCount,
  parseCount,
} from "./shared";

const buildDonutOptions = (labels: string[], colors: string[], centerLabel: string, centerValue: string): ApexOptions => ({
  chart: { type: "donut", toolbar: { show: false } },
  labels,
  colors,
  stroke: { width: 2, colors: ["#FFFFFF"] },
  dataLabels: { enabled: false },
  legend: {
    position: "bottom",
    fontSize: "12px",
    fontWeight: 700,
    labels: { colors: Array(labels.length).fill(C.text) },
  },
  plotOptions: {
    pie: {
      donut: {
        size: "70%",
        labels: {
          show: true,
          name: { show: true, fontSize: "12px", color: C.muted, offsetY: 20 },
          value: { show: true, fontSize: "28px", fontWeight: 800, color: C.ink, offsetY: -16 },
          total: {
            show: true,
            label: centerLabel,
            color: C.muted,
            formatter: () => centerValue,
          },
        },
      },
    },
  },
  tooltip: {
    y: {
      formatter: (value) => formatCount(Number(value)),
    },
  },
});

const DonutSection = () => {
  const { data, loading, error } = useDashboard();

  const beneficiaries = {
    total: parseCount(data?.beneficiaries?.total),
    active: parseCount(data?.beneficiaries?.active),
    inactive: parseCount(data?.beneficiaries?.inactive),
    pending: parseCount(data?.beneficiaries?.pending),
  };

  const donorBreakdown = {
    total: parseCount(data?.donors?.total),
    active: parseCount(data?.donors?.active),
    csrCorporate: parseCount(data?.donors?.csr_corporate),
    individual: parseCount(data?.donors?.individual),
  };

  const donorSeries = [
    donorBreakdown.active,
    donorBreakdown.csrCorporate,
    donorBreakdown.individual,
  ];
  const beneficiarySeries = [beneficiaries.active, beneficiaries.pending, beneficiaries.inactive];
  return (
    <section className="mb-7">
      <SectionHeader
        eyebrow="Distribution"
        title="Donor and beneficiary status"
        description="The donor card uses live donor rows from the donors API, while beneficiaries still use the dashboard summary response."
      />

      <div className="grid lg:grid-cols-2 gap-5">
        {error ? (
          <>
            <ErrorState title="Donor status" error={error} />
            <ErrorState title="Beneficiary status" error={error} />
          </>
        ) : (
          <>
            <div className="db-panel">
              <h3 className="db-card-title">Donor overview</h3>
              <p className="db-card-description mt-1.5 mb-4">
                Total donors with active, CSR corporate, and individual counts
              </p>

              {loading ? (
                <Skel className="h-80 w-full" />
              ) : donorBreakdown.total === 0 ? (
                <EmptyState title="No donors to display" description="Donor insights will appear once donor records exist." />
              ) : (
                <>
                  <ReactApexChart
                    options={buildDonutOptions(
                      ["Active Donors", "CSR Corporate", "Individual"],
                      [C.success, C.primary, C.warning],
                      "Total",
                      formatCount(donorBreakdown.total)
                    )}
                    series={donorSeries}
                    type="donut"
                    height={320}
                  />
                  <div className="grid sm:grid-cols-2 gap-3 mt-4">
                    <MiniStat label="Total Donors" value={formatCount(donorBreakdown.total)} icon={<Users size={16} />} />
                    <MiniStat label="Active Donors" value={formatCount(donorBreakdown.active)} icon={<UserCheck size={16} />} />
                    <MiniStat label="CSR Corporate Donors" value={formatCount(donorBreakdown.csrCorporate)} icon={<Building2 size={16} />} />
                    <MiniStat label="Individual Donors" value={formatCount(donorBreakdown.individual)} icon={<User size={16} />} />
                  </div>
                </>
              )}
            </div>
            <div className="db-panel">
              <h3 className="db-card-title">Beneficiary status</h3>
              <p className="db-card-description mt-1.5 mb-4">
                Active, pending, and inactive beneficiaries
              </p>

              {loading ? (
                <Skel className="h-80 w-full" />
              ) : beneficiaries.total === 0 ? (
                <EmptyState title="No beneficiaries registered" description="Add beneficiaries to see the status distribution." />
              ) : (
                <>
                  <ReactApexChart
                    options={buildDonutOptions(
                      ["Active", "Pending", "Inactive"],
                      [C.success, C.warning, C.violet],
                      "Registered",
                      formatCount(beneficiaries.total)
                    )}
                    series={beneficiarySeries}
                    type="donut"
                    height={320}
                  />
                  <div className="grid sm:grid-cols-3 gap-3 mt-4">
                    <MiniStat label="Active" value={formatCount(beneficiaries.active)} />
                    <MiniStat label="Pending" value={formatCount(beneficiaries.pending)} />
                    <MiniStat label="Inactive" value={formatCount(beneficiaries.inactive)} />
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

export default DonutSection;
