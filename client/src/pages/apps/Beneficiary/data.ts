// images
import avatar2 from '../../../assets/images/users/avatar-2.jpg'
import avatar3 from '../../../assets/images/users/avatar-3.jpg'
import avatar4 from '../../../assets/images/users/avatar-4.jpg'
import avatar5 from '../../../assets/images/users/avatar-5.jpg'

export interface beneficiaryDetailsItems {
  id: string;
  requested_by: {
    name: string;
    image: string;
  };
  subject: string;
  assignee: string;
  priority: string;
  status: string;
  created_date: string;
  due_date: string;
}

export interface beneficiaryStatistic {
  count: number;
  icon: string;
  variant: string;
  status: string;
}

const beneficiaryDetails: beneficiaryDetailsItems[] = [
  {
    id: "#1020",
    requested_by: {
      name: "Lindsay Walton",
      image: avatar2,
    },
    subject: "Beneficiary record updated",
    assignee: avatar2,
    priority: "Medium",
    status: "Closed",
    created_date: "13/08/2024",
    due_date: "30/08/2024",
  },
  {
    id: "#1254",
    requested_by: {
      name: "Jhon Maryo",
      image: avatar3,
    },
    subject: "New beneficiary registration",
    assignee: avatar3,
    priority: "High",
    status: "Open",
    created_date: "01/04/2024",
    due_date: "21/05/2024",
  },
  {
    id: "#1256",
    requested_by: {
      name: "Jerry Geiger",
      image: avatar4,
    },
    subject: "Beneficiary verification pending",
    assignee: avatar4,
    priority: "Low",
    status: "Open",
    created_date: "28/07/2024",
    due_date: "28/07/2024",
  },
];

const beneficiaryStatistics: beneficiaryStatistic[] = [
  {
    count: 152,
    icon: "mgc_user_3_line",
    variant: "bg-primary/20",
    status: "Active",
  },
  {
    count: 48,
    icon: "mgc_user_add_line",
    variant: "bg-success/20",
    status: "New",
  },
  {
    count: 28,
    icon: "mgc_user_remove_line",
    variant: "bg-warning/20",
    status: "Inactive",
  },
  {
    count: 12,
    icon: "mgc_user_voice_line",
    variant: "bg-danger/20",
    status: "Under Review",
  },
];

export { beneficiaryDetails, beneficiaryStatistics };
