import avatar2 from "../../../assets/images/users/avatar-2.jpg";
import avatar3 from "../../../assets/images/users/avatar-3.jpg";
import avatar4 from "../../../assets/images/users/avatar-4.jpg";
import type {
  donationsDetailsItems,
  donationsStatistic,
} from "@/interface/donationInterface";

const donationsDetails: donationsDetailsItems[] = [
  {
    id: "#3001",
    requested_by: { name: "Alex Turner", image: avatar2 },
    subject: "Donation received",
    assignee: avatar2,
    priority: "Medium",
    status: "Closed",
    created_date: "10/08/2024",
    due_date: "15/08/2024",
  },
  {
    id: "#3002",
    requested_by: { name: "Emma Davis", image: avatar3 },
    subject: "Large donation pending",
    assignee: avatar3,
    priority: "High",
    status: "Open",
    created_date: "12/08/2024",
    due_date: "20/08/2024",
  },
];

const donationsStatistics: donationsStatistic[] = [
  {
    count: 245,
    icon: "mgc_money_dollar_circle_line",
    variant: "bg-primary/20",
    status: "Received",
  },
  {
    count: 56,
    icon: "mgc_money_dollar_box_line",
    variant: "bg-success/20",
    status: "Pending",
  },
  {
    count: 12,
    icon: "mgc_refund_line",
    variant: "bg-warning/20",
    status: "Refunded",
  },
  {
    count: 8,
    icon: "mgc_error_line",
    variant: "bg-danger/20",
    status: "Failed",
  },
];

export { donationsDetails, donationsStatistics };
