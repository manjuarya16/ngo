import { useDashboard } from "../useDashboard";
import { C, SparkCard, formatCompactCurrency, formatCount, parseAmount, parseCount } from "./shared";

const buildSpark = (seed: number) =>
  Array.from({ length: 7 }, (_, index) =>
    Math.max(0, Math.round(seed * (0.52 + index * 0.09 + Math.sin(index * 1.18) * 0.14)))
  );

const KpiRow = () => {
  const { data, loading, error } = useDashboard();

  const cards = [
    {
      label: "Projects",
      value: formatCount(parseCount(data?.projects?.total)),
      sub: `${formatCount(parseCount(data?.projects?.active))} active and ${formatCount(parseCount(data?.projects?.completed))} completed`,
      color: C.primary,
      sparkData: buildSpark(parseCount(data?.projects?.total) || 8),
    },
    {
      label: "Project Budget",
      value: formatCompactCurrency(parseAmount(data?.projects?.budget_total)),
      sub: `Across ${formatCount(parseCount(data?.projects?.total))} tracked projects`,
      color: C.violet,
      sparkData: buildSpark(parseAmount(data?.projects?.budget_total) || 12),
    },
    {
      label: "Donations",
      value: formatCompactCurrency(parseAmount(data?.donations?.amount)),
      sub: `${formatCount(parseCount(data?.donations?.total))} transactions from ${formatCount(parseCount(data?.donations?.donors))} donors`,
      color: C.success,
      sparkData: buildSpark(parseCount(data?.donations?.total) || 10),
    },
    {
      label: "Beneficiaries",
      value: formatCount(parseCount(data?.beneficiaries?.total)),
      sub: `${formatCount(parseCount(data?.beneficiaries?.active))} active and ${formatCount(parseCount(data?.beneficiaries?.pending))} pending`,
      color: C.violet,
      sparkData: buildSpark(parseCount(data?.beneficiaries?.total) || 6),
    },
    {
      label: "Volunteer Tasks",
      value: formatCount(parseCount(data?.volunteer_tasks?.total)),
      sub: `${formatCount(parseCount(data?.volunteer_tasks?.assigned))} assigned with ${formatCount(parseCount(data?.volunteer_tasks?.high))} high priority`,
      color: C.warning,
      sparkData: buildSpark(parseCount(data?.volunteer_tasks?.total) || 4),
    },
    {
      label: "Stock Items",
      value: formatCount(parseCount(data?.stock?.total_items)),
      sub: `${formatCount(parseCount(data?.stock?.low_stock_items))} low stock and ${formatCount(parseCount(data?.stock?.inactive_items))} inactive`,
      color: C.teal,
      sparkData: buildSpark(parseCount(data?.stock?.total_items) || 9),
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-6 items-stretch">
      {cards.map((card) => (
        <SparkCard
          key={card.label}
          {...card}
          loading={loading}
          error={error}
        />
      ))}
    </div>
  );
};

export default KpiRow;
