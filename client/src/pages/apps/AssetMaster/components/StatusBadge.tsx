const StatusBadge = ({ status }: { status: string }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${status === "A" ? "bg-success/15 text-success" : "bg-danger/15 text-danger"}`}>
    {status === "A" ? "Active" : "Inactive"}
  </span>
);

export default StatusBadge;
