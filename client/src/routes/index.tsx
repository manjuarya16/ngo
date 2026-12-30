/* eslint-disable react-refresh/only-export-components */
import React from "react";
import { Navigate, Route, RouteProps } from "react-router-dom";

// components
import PrivateRoute from "./PrivateRoute";
import TicketsApp from "../pages/apps/Tickets";

import BranchApp from "../pages/apps/branch";
const BranchCreate = React.lazy(() => import("../pages/apps/branch/create"));
const BranchEdit = React.lazy(() => import("../pages/apps/branch/Edit"));
const BranchDetail = React.lazy(() => import("../pages/apps/branch/Detail"));

// Users
const UsersApp = React.lazy(() => import("../pages/apps/Users"));
const UserManagement = React.lazy(
  () => import("../pages/apps/Users/UserManagement"),
);
const RoleManagement = React.lazy(
  () => import("../pages/apps/roles/RoleManagement"),
);
const BranchManagement = React.lazy(
  () => import("../pages/apps/branches/BranchManagement"),
);
const DepartmentManagement = React.lazy(
  () => import("../pages/apps/Department/DepartmentManagement"),
);
const AccessManagement = React.lazy(
  () => import("../pages/apps/AccessManagement"),
);
const Profile = React.lazy(() => import("../pages/apps/Profile"));
const SubscriptionApp = React.lazy(() => import("../pages/apps/Subscription"));
const PaymentDetailsApp = React.lazy(
  () => import("../pages/apps/PaymentDetails"),
);
const BookDemo = React.lazy(() => import("../pages/public/BookDemo"));
const StartTrial = React.lazy(() => import("../pages/public/StartTrial"));

// Management Create/Edit Forms
const BranchCreateForm = React.lazy(
  () => import("../pages/apps/branches/create"),
);
const BranchEditForm = React.lazy(() => import("../pages/apps/branches/edit"));
const UserCreateForm = React.lazy(() => import("../pages/apps/Users/create"));
const UserEditForm = React.lazy(() => import("../pages/apps/Users/edit"));
const RoleCreateForm = React.lazy(() => import("../pages/apps/roles/create"));
const RoleEditForm = React.lazy(() => import("../pages/apps/roles/edit"));
const ChangePasswordForm = React.lazy(() => import("../pages/apps/Users/change-password"));
// Department routes removed (reverted)
const DepartmentCreateForm = React.lazy(
  () => import("../pages/apps/Department/create"),
);
const DepartmentEditForm = React.lazy(
  () => import("../pages/apps/Department/edit"),
);
const UserViewForm = React.lazy(() => import("../pages/apps/Users/view"));
const RoleViewForm = React.lazy(() => import("../pages/apps/roles/view"));
const DepartmentViewForm = React.lazy(
  () => import("../pages/apps/Department/view"),
);
const BranchViewForm = React.lazy(() => import("../pages/apps/branches/view"));
// NGO Modules
const BeneficiaryApp = React.lazy(() => import("../pages/apps/Beneficiary"));
const BeneficiaryCreate = React.lazy(
  () => import("../pages/apps/Beneficiary/BeneficiaryCreate"),
);
const BeneficiaryDetail = React.lazy(
  () => import("../pages/apps/Beneficiary/Detail/BeneficiaryDetail"),
);

const BeneficiaryDashboard = React.lazy(
  () => import("../pages/apps/BeneficiaryDashboard"),
);

const BeneficiaryMasterApp = React.lazy(
  () => import("../pages/apps/BeneficiaryMaster"),
);
const BeneficiaryMasterCreate = React.lazy(
  () => import("../pages/apps/BeneficiaryMaster/create"),
);
const BeneficiaryMasterDetail = React.lazy(
  () => import("../pages/apps/BeneficiaryMaster/Detail"),
);
const BeneficiaryTrackingApp = React.lazy(
  () => import("../pages/apps/BeneficiaryTracking"),
);
const BeneficiaryTrackingCreate = React.lazy(
  () => import("../pages/apps/BeneficiaryTracking/create"),
);
const BeneficiaryTrackingDetail = React.lazy(
  () => import("../pages/apps/BeneficiaryTracking/Detail"),
);
const DonationsApp = React.lazy(() => import("../pages/apps/Donations"));
const DonationsCreate = React.lazy(
  () => import("../pages/apps/Donations/create"),
);
const DonationsDetail = React.lazy(
  () => import("../pages/apps/Donations/Detail"),
);
const DonationsDashboard = React.lazy(
  () => import("../pages/apps/Donations/Dashboard"),
);

const DonorApp = React.lazy(() => import("../pages/apps/Donor"));
const DonorCreate = React.lazy(() => import("../pages/apps/Donor/create"));

const DonationsMasterApp = React.lazy(
  () => import("../pages/apps/DonationsMaster"),
);
const DonationsMasterCreate = React.lazy(
  () => import("../pages/apps/DonationsMaster/create"),
);
const DonationsMasterDetail = React.lazy(
  () => import("../pages/apps/DonationsMaster/Detail"),
);
const DonationsMasterSubCategory = React.lazy(
  () => import("../pages/apps/DonationsMaster/SubCategoryPage"),
);
const StockManagementApp = React.lazy(
  () => import("../pages/apps/StockManagement"),
);
const AssetManagementApp = React.lazy(
  () => import("../pages/apps/AssetManagement"),
);
const StockDashboard = React.lazy(() => import("../pages/apps/StockDashboard"));
const StockReports = React.lazy(() => import("../pages/apps/StockReports"));
const VolunteerRoster = React.lazy(() => import("../pages/apps/VolunteerReports/Roster"));
const VolunteerAssignments = React.lazy(() => import("../pages/apps/VolunteerReports/Assignments"));
const AttendanceSummary = React.lazy(() => import("../pages/apps/VolunteerReports/AttendanceSummary"));
const DailyLog = React.lazy(() => import("../pages/apps/VolunteerReports/DailyLog"));
const NewRegistrationReport = React.lazy(() => import("../pages/apps/BeneficiaryReports/NewRegistrationReport"));
const ProgramEnrollmentReport = React.lazy(() => import("../pages/apps/BeneficiaryReports/ProgramEnrollmentReport"));
const BenefitDistributionReport = React.lazy(() => import("../pages/apps/BeneficiaryReports/BenefitDistributionReport"));
const BenefitHistoryReport = React.lazy(() => import("../pages/apps/BeneficiaryReports/BenefitHistoryReport"));
const MonthlyDistributionReport = React.lazy(() => import("../pages/apps/BeneficiaryReports/MonthlyDistributionReport"));
const ItemWiseDistributionReport = React.lazy(() => import("../pages/apps/BeneficiaryReports/ItemWiseDistributionReport"));
const AssetForm = React.lazy(
  () => import("../pages/apps/AssetManagement/AssetForm"),
);
const AssetItemHistory = React.lazy(
  () => import("../pages/apps/AssetManagement/ItemHistory"),
);
const AssetsDashboard = React.lazy(
  () => import("../pages/apps/AssetManagement/Dashboard"),
);
const AssetReports = React.lazy(
  () => import("../pages/apps/AssetManagement/Reports"),
);
const TransactionLedger = React.lazy(() => import("../pages/apps/FinanceReports/TransactionLedger"));
const AssetMasterApp = React.lazy(() => import("../pages/apps/AssetMaster"));
const VolunteerMasterApp = React.lazy(() => import("../pages/apps/VolunteerMaster"));
const StockManagementCreateItem = React.lazy(
  () => import("../pages/apps/StockManagement/CreateItem"),
);
const StockManagementItemDetail = React.lazy(
  () => import("../pages/apps/StockManagement/StockItemDetail"),
);
const StockManagementStockEntry = React.lazy(
  () => import("../pages/apps/StockManagement/StockEntry"),
);
const StockManagementStockOut = React.lazy(
  () => import("../pages/apps/StockManagement/StockOut"),
);
const StockManagementDonorHistory = React.lazy(
  () => import("../pages/apps/StockManagement/DonorHistory"),
);
const StockManagementAddFundTransaction = React.lazy(
  () => import("../pages/apps/StockManagement/AddFundTransaction"),
);
const StockMasterApp = React.lazy(
  () => import("../pages/apps/StockManagement/StockMaster"),
);
const EmailTemplatesApp = React.lazy(
  () => import("../pages/apps/EmailTemplates"),
);
const EmailConfigurationApp = React.lazy(
  () => import("../pages/apps/EmailConfiguration"),
);
const SMTPConfigurationApp = React.lazy(
  () => import("../pages/apps/SMTPConfiguration"),
);

// import ProjectsMasterApp from "../pages/apps/ProjectsMaster";
// const ProjectsMasterCreate = React.lazy(
//   () => import("../pages/apps/ProjectsMaster/create"),
// );
// const ProjectsMasterDetail = React.lazy(
//   () => import("../pages/apps/ProjectsMaster/Detail"),
// );

const ProjectsMasterApp = React.lazy(
  () => import("../pages/apps/ProjectsMaster"),
);
const ProjectsMasterCreate = React.lazy(
  () => import("../pages/apps/ProjectsMaster/create"),
);
const ProjectsMasterDetail = React.lazy(
  () => import("../pages/apps/ProjectsMaster/Detail"),
);

const ProjectsApp = React.lazy(() => import("../pages/apps/Projects"));
const ProjectsDashboard = React.lazy(
  () => import("../pages/apps/Projects/Dashboard"),
);
const ProjectsReports = React.lazy(
  () => import("../pages/apps/Projects/Reports"),
);
const ProjectsFunds = React.lazy(
  () => import("../pages/apps/Projects/Funds"),
);
const ProjectsInventory = React.lazy(
  () => import("../pages/apps/Projects/ProjectInventory"),
);
const DonationReports = React.lazy(
  () => import("../pages/apps/Donations/Reports"),
);
const ProjectsCreate = React.lazy(
  () => import("../pages/apps/Projects/create"),
);
const ProjectsDetail = React.lazy(
  () => import("../pages/apps/Projects/Detail"),
);
const ProjectExecutionList = React.lazy(
  () => import("../pages/apps/ProjectExecution"),
);
const ProjectExecutionCreate = React.lazy(
  () => import("../pages/apps/ProjectExecution/create"),
);
const ProjectExecutionDetail = React.lazy(
  () => import("../pages/apps/ProjectExecution/Detail"),
);

const VolunteersApp = React.lazy(() => import("../pages/apps/Volunteers"));
const VolunteersCreate = React.lazy(
  () => import("../pages/apps/Volunteers/create"),
);
const VolunteersDetail = React.lazy(
  () => import("../pages/apps/Volunteers/Detail"),
);
const VolunteerDashboard = React.lazy(
  () => import("../pages/apps/VolunteerDashboard"),
);

const VolunteerTasksApp = React.lazy(
  () => import("../pages/apps/VolunteerTasks"),
);
const VolunteerTaskCreate = React.lazy(
  () => import("../pages/apps/VolunteerTasks/create"),
);
const VolunteerTaskEdit = React.lazy(
  () => import("../pages/apps/VolunteerTasks/Edit"),
);

const VolunteerAttendanceApp = React.lazy(
  () => import("../pages/apps/VolunteerAttendance"),
);
const AttendanceDashboard = React.lazy(
  () => import("../pages/apps/Attendance/Dashboard"),
);
const AttendanceReports = React.lazy(
  () => import("../pages/apps/Attendance/Reports"),
);
const VolunteerSalaryApp = React.lazy(
  () => import("../pages/apps/VolunteerSalary"),
);
const SalaryDashboard = React.lazy(
  () => import("../pages/apps/VolunteerSalary/Dashboard"),
);
const SalaryReports = React.lazy(
  () => import("../pages/apps/VolunteerSalary/Reports"),
);

// lazy load all the views

// organization
const OrganizationApp = React.lazy(() => import("../pages/apps/Organization"));
const OrganizationEdit = React.lazy(
  () => import("../pages/apps/Organization/Edit"),
);

// auth
const Login = React.lazy(() => import("../pages/auth/Login"));
const Register = React.lazy(() => import("../pages/auth/Register"));
const RecoverPassword = React.lazy(
  () => import("../pages/auth/RecoverPassword"),
);
const LockScreen = React.lazy(() => import("../pages/auth/LockScreen"));

// dashboard
const Dashboard = React.lazy(() => import("../pages/dashboard/"));

// // apps
const CalendarApp = React.lazy(() => import("../pages/apps/Calendar"));
const FileManagerApp = React.lazy(() => import("../pages/apps/FileManager"));
const KanbanApp = React.lazy(() => import("../pages/apps/Kanban"));

// extra pages

// error pages
const Maintenance = React.lazy(() => import("../pages/error/Maintenance"));
const ComingSoon = React.lazy(() => import("../pages/error/ComingSoon"));
const Error404 = React.lazy(() => import("../pages/error/Error404"));
const Error404Alt = React.lazy(() => import("../pages/error/Error404Alt"));
const Error500 = React.lazy(() => import("../pages/error/Error500"));

// base ui
const Accordions = React.lazy(() => import("../pages/ui/Accordions"));
const Alerts = React.lazy(() => import("../pages/ui/Alerts"));
const Avatars = React.lazy(() => import("../pages/ui/Avatars"));
const Badges = React.lazy(() => import("../pages/ui/Badges"));
const Breadcrumb = React.lazy(() => import("../pages/ui/Breadcrumb"));
const Collapse = React.lazy(() => import("../pages/ui/Collapse"));
const Dismissible = React.lazy(() => import("../pages/ui/Dismissible"));
const Dropdowns = React.lazy(() => import("../pages/ui/Dropdowns"));
const Progress = React.lazy(() => import("../pages/ui/Progress"));
const Skeleton = React.lazy(() => import("../pages/ui/Skeleton"));
const Spinners = React.lazy(() => import("../pages/ui/Spinners"));
const ListGroup = React.lazy(() => import("../pages/ui/ListGroup"));
const Ratio = React.lazy(() => import("../pages/ui/Ratio"));
const Tabs = React.lazy(() => import("../pages/ui/Tabs"));
const Modals = React.lazy(() => import("../pages/ui/Modals"));
const Offcanvas = React.lazy(() => import("../pages/ui/Offcanvas"));
const Popovers = React.lazy(() => import("../pages/ui/Popovers"));
const Tooltips = React.lazy(() => import("../pages/ui/Tooltips"));
const Typography = React.lazy(() => import("../pages/ui/Typography"));

// extended ui
const Swiper = React.lazy(() => import("../pages/extended/Swiper"));
const NestableList = React.lazy(() => import("../pages/extended/NestableList"));
const Ratings = React.lazy(() => import("../pages/extended/Ratings"));
const Animation = React.lazy(() => import("../pages/extended/Animation"));
const Player = React.lazy(() => import("../pages/extended/Player"));
const Scrollbar = React.lazy(() => import("../pages/extended/Scrollbar"));
const SweetAlert = React.lazy(() => import("../pages/extended/SweetAlert"));
const TourPage = React.lazy(() => import("../pages/extended/TourPage"));
const TippyTooltip = React.lazy(() => import("../pages/extended/TippyTooltip"));
const Lightbox = React.lazy(() => import("../pages/extended/Lightbox"));

// forms
const FormElements = React.lazy(() => import("../pages/forms/FormElements"));
const FormSelect = React.lazy(() => import("../pages/forms/Select"));
const Range = React.lazy(() => import("../pages/forms/Range"));
const Pickers = React.lazy(() => import("../pages/forms/Pickers"));
const Masks = React.lazy(() => import("../pages/forms/Masks"));
const Editor = React.lazy(() => import("../pages/forms/Editor"));
const FileUploads = React.lazy(() => import("../pages/forms/FileUploads"));
const Validation = React.lazy(() => import("../pages/forms/Validation"));
const FormLayout = React.lazy(() => import("../pages/forms/FormLayout"));

// tables
const BasicTables = React.lazy(() => import("../pages/tables/BasicTables"));
const DataTables = React.lazy(() => import("../pages/tables/DataTables"));

// icons
const MingCuteIcons = React.lazy(
  () => import("../pages/ui/icons/MingCuteIcons"),
);
const FeatherIcons = React.lazy(() => import("../pages/ui/icons/FeatherIcons"));
const MaterialSymbolIcons = React.lazy(
  () => import("../pages/ui/icons/MaterialSymbolIcons"),
);

// chart
const Chart = React.lazy(() => import("../pages/ui/Chart"));

// maps
// const VectorMaps = React.lazy(() => import('../pages/ui/maps/VectorMaps'));
// const GoogleMaps = React.lazy(() => import('../pages/ui/maps/GoogleMaps'));

export interface RoutesProps {
  path: RouteProps["path"];
  name?: string;
  element?: RouteProps["element"];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  route?: any;
  exact?: boolean;
  icon?: string;
  header?: string;
  roles?: string[];
  moduleKey?: string;
  children?: RoutesProps[];
}

// dashboards
const dashboardRoutes: RoutesProps = {
  path: "/home",
  name: "Dashboards",
  icon: "home",
  header: "Navigation",
  children: [
    //  {
    //   path: "/",
    //   name: "Root",
    //   element: <Navigate to="/dashboard" />,
    //   route: PrivateRoute,
    // },
    {
      path: "/dashboard",
      name: "Dashboard",
      element: <Dashboard />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-dashboard",
      name: "Beneficiary Dashboard",
      element: <BeneficiaryDashboard />,
      route: PrivateRoute,
    },
    {
      path: "/apps/stock-dashboard",
      name: "Stock Dashboard",
      element: <StockDashboard />,
      route: PrivateRoute,
    },
  ],
};

const roleManagementRoutes: RoutesProps = {
  path: "/management/roles",
  name: "Role Management",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "roles",
  moduleKey: "roles",
  element: <RoleManagement />,
  header: "Management",
  children: [
    {
      path: "/management/roles/create",
      name: "Create Role",
      element: <RoleCreateForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/roles/edit/:id",
      name: "Edit Role",
      element: <RoleEditForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/roles/view/:id",
      name: "View Role",
      element: <RoleViewForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
  ],
};

const departmentManagementRoutes: RoutesProps = {
  path: "/management/departments",
  name: "Department Management",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "department",
  moduleKey: "department",
  element: <DepartmentManagement />,
  header: "Management",
  children: [
    {
      path: "/management/departments/create",
      name: "Create Department",
      element: <DepartmentCreateForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/departments/edit/:id",
      name: "Edit Department",
      element: <DepartmentEditForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/departments/view/:id",
      name: "View Department",
      element: <DepartmentViewForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/departments/edit",
      name: "Edit Department (No ID)",
      element: <DepartmentEditForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/departments/detail",
      name: "Department Detail",
      element: <DepartmentManagement />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
  ],
};

// Apps

const organizationAppRoutes: RoutesProps = {
  path: "/apps/organization/detail",
  name: "Organization",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "organization",
  element: <OrganizationApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/organization/edit",
      name: "Edit Organization",
      element: <OrganizationEdit />,
      route: PrivateRoute,
    },
  ],
};

const usersAppRoutes: RoutesProps = {
  path: "/apps/users",
  name: "Users",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "users",
  element: <UsersApp />,
  header: "Apps",
};

// Management Routes (CRUD Operations)
const userManagementRoutes: RoutesProps = {
  path: "/management/users",
  name: "User Management",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "users",
  moduleKey: "users",
  element: <UserManagement />,
  header: "Management",
  children: [
    {
      path: "/management/users/create",
      name: "Create User",
      element: <UserCreateForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/users/edit/:id",
      name: "Edit User",
      element: <UserEditForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/users/view/:id",
      name: "View User",
      element: <UserViewForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/users/change-password/:id",
      name: "Change Password",
      element: <ChangePasswordForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
  ],
};

const branchManagementRoutes: RoutesProps = {
  path: "/management/branches",
  name: "Branch Management",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "branches",
  moduleKey: "branch",
  element: <BranchManagement />,
  header: "Management",
  children: [
    {
      path: "/management/branches/create",
      name: "Create Branch",
      element: <BranchCreateForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/branches/edit/:id",
      name: "Edit Branch",
      element: <BranchEditForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
    {
      path: "/management/branches/view/:id",
      name: "View Branch",
      element: <BranchViewForm />,
      route: PrivateRoute,
      roles: ["Admin"],
    },
  ],
};

const branchAppRoutes: RoutesProps = {
  path: "/apps/branch",
  name: "Branch",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "branch",
  element: <BranchApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/branch/create",
      name: "Create Branch",
      element: <BranchCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/branch/edit/:id",
      name: "Edit Branch",
      element: <BranchEdit />,
      route: PrivateRoute,
    },
    {
      path: "/apps/branch/detail",
      name: "Branch Detail",
      element: <BranchDetail />,
      route: PrivateRoute,
    },
  ],
};

const beneficiaryAppRoutes: RoutesProps = {
  path: "/apps/beneficiary",
  name: "Beneficiary",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "beneficiary",
  moduleKey: "beneficiary-item",
  element: <BeneficiaryApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/beneficiary/create",
      name: "Create Beneficiary",
      element: <BeneficiaryCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary/edit/:id",
      name: "Edit Beneficiary",
      element: <BeneficiaryCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary/detail/:id",
      name: "Beneficiary Detail",
      element: <BeneficiaryDetail />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-dashboard",
      name: "Beneficiary Dashboard",
      element: <BeneficiaryDashboard />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-reports",
      name: "Beneficiary Reports",
      element: <Navigate to="/apps/beneficiary-reports/new-registration" replace />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-reports/new-registration",
      name: "Beneficiary Registration Report",
      element: <NewRegistrationReport />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-reports/program-enrollment",
      name: "Program Enrollment Report",
      element: <ProgramEnrollmentReport />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-reports/benefit-distribution",
      name: "Benefit Distribution Report",
      element: <BenefitDistributionReport />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-reports/benefit-history",
      name: "Beneficiary Benefit History",
      element: <BenefitHistoryReport />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-reports/monthly-distribution",
      name: "Monthly Distribution Report",
      element: <MonthlyDistributionReport />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-reports/item-wise-distribution",
      name: "Item-wise Distribution Report",
      element: <ItemWiseDistributionReport />,
      route: PrivateRoute,
    },
  ],
};

const beneficiaryMasterAppRoutes: RoutesProps = {
  path: "/apps/beneficiary-master",
  name: "Beneficiary Master",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "beneficiary-master",
  moduleKey: "beneficiary-master-item",
  element: <BeneficiaryMasterApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/beneficiary-master/create",
      name: "Create Beneficiary Master",
      element: <BeneficiaryMasterCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-master/edit/:id",
      name: "Edit Beneficiary Master",
      element: <BeneficiaryMasterCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-master/detail/:id",
      name: "Beneficiary Master Detail",
      element: <BeneficiaryMasterDetail />,
      route: PrivateRoute,
    },
  ],
};

const beneficiaryTrackingAppRoutes: RoutesProps = {
  path: "/apps/beneficiary-tracking",
  name: "Beneficiary Tracking",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "beneficiary-tracking",
  moduleKey: "beneficiary-tracking-item",
  element: <BeneficiaryTrackingApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/beneficiary-tracking/create",
      name: "Create Beneficiary Tracking",
      element: <BeneficiaryTrackingCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-tracking/edit/:id",
      name: "Edit Beneficiary Tracking",
      element: <BeneficiaryTrackingCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/beneficiary-tracking/detail/:id",
      name: "Beneficiary Tracking Detail",
      element: <BeneficiaryTrackingDetail />,
      route: PrivateRoute,
    },
  ],
};

const donationsAppRoutes: RoutesProps = {
  path: "/apps/donations",
  name: "Donations",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "donations",
  moduleKey: "donations-list",
  element: <DonationsApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/donations/dashboard",
      name: "Donations Dashboard",
      element: <DonationsDashboard />,
      route: PrivateRoute,
    },
    {
      path: "/apps/donations/reports",
      name: "Donations Reports",
      element: <DonationReports />,
      route: PrivateRoute,
    },

    {
      path: "/apps/donations/create",
      name: "Create Donation",
      element: <DonationsCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/donations/edit/:id",
      name: "Edit Donation",
      element: <DonationsCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/donations/detail/:id",
      name: "Donation Detail",
      element: <DonationsDetail />,
      route: PrivateRoute,
    },
  ],
};

const donorAppRoutes: RoutesProps = {
  path: "/apps/donor",
  name: "Donor",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "donor",
  moduleKey: "donor",
  element: <DonorApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/donor/create",
      name: "Add Donor",
      element: <DonorCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/donor/edit/:id",
      name: "Edit Donor",
      element: <DonorCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/donor/detail/:id",
      name: "Donor Detail",
      element: <DonorCreate />,
      route: PrivateRoute,
    },
  ],
};

const donationsMasterAppRoutes: RoutesProps = {
  path: "/apps/donations-master",
  name: "Donations Master",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "donations-master",
  moduleKey: "donations-master",
  element: <DonationsMasterApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/donations-master/sub/:categoryId",
      name: "Donations Master Sub-Types",
      element: <DonationsMasterSubCategory />,
      route: PrivateRoute,
    },
    {
      path: "/apps/donations-master/create",
      name: "Create Donations Master",
      element: <DonationsMasterCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/donations-master/edit/:id",
      name: "Edit Donations Master",
      element: <DonationsMasterCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/donations-master/detail/:id",
      name: "Donations Master Detail",
      element: <DonationsMasterDetail />,
      route: PrivateRoute,
    },
  ],
};

const assetMasterAppRoutes: RoutesProps = {
  path: "/apps/asset-master",
  name: "Asset Master",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "asset-master",
  moduleKey: "asset-master",
  element: <AssetMasterApp />,
  header: "Apps",
};

const VolunteerMasterAdd = React.lazy(
  () => import("../pages/apps/VolunteerMaster/create/index")
);

const volunteerMasterAppRoutes: RoutesProps = {
  path: "/apps/volunteer-master",
  name: "Volunteer Master",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "users",
  moduleKey: "volunteer-master",
  element: <VolunteerMasterApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/volunteer-master/add",
      name: "Add Volunteer Master",
      element: <VolunteerMasterAdd />,
      route: PrivateRoute,
    },
    {
      path: "/apps/volunteer-master/edit/:id",
      name: "Edit Volunteer Master",
      element: <VolunteerMasterAdd />,
      route: PrivateRoute,
    },
  ],
};

const assetManagementAppRoutes: RoutesProps = {
  path: "/apps/asset-management",
  name: "Asset Management",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "asset-management",
  moduleKey: "asset-management",
  element: <AssetManagementApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/asset-management/dashboard",
      name: "Asset Dashboard",
      element: <AssetsDashboard />,
      route: PrivateRoute,
    },
    {
      path: "/apps/asset-management/reports",
      name: "Asset Reports",
      element: <AssetReports />,
      route: PrivateRoute,
    },
    {
      path: "/apps/asset-management/add",
      name: "Add Asset",
      element: <AssetForm />,
      route: PrivateRoute,
    },
    {
      path: "/apps/asset-management/edit/:id",
      name: "Edit Asset",
      element: <AssetForm />,
      route: PrivateRoute,
    },
    {
      path: "/apps/asset-management/history/:id",
      name: "Asset Item History",
      element: <AssetItemHistory />,
      route: PrivateRoute,
    },
  ],
};

const stockManagementAppRoutes: RoutesProps = {
  path: "/apps/stock-management",
  name: "Stock Management",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "stock-management",
  moduleKey: "stock-management",
  element: <StockManagementApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/stock-dashboard",
      name: "Stock Dashboard",
      element: <StockDashboard />,
      route: PrivateRoute,
    },
    {
      path: "/apps/stock-reports",
      name: "Detailed Reports",
      element: <StockReports />,
      route: PrivateRoute,
    },
    {
      path: "/apps/stock-management/detail/:id",
      name: "Stock Item Detail",
      element: <StockManagementItemDetail />,
      route: PrivateRoute,
    },
    {
      path: "/apps/stock-management/stock-entry",
      name: "Stock Entry",
      element: <StockManagementStockEntry />,
      route: PrivateRoute,
    },
    {
      path: "/apps/stock-management/edit-item/:id",
      name: "Edit Stock Item",
      element: <StockManagementCreateItem />,
      route: PrivateRoute,
    },
    {
      path: "/apps/stock-management/stock-out",
      name: "Issue Stock",
      element: <StockManagementStockOut />,
      route: PrivateRoute,
    },
    {
      path: "/apps/stock-management/donor-history",
      name: "Donor History",
      element: <StockManagementDonorHistory />,
      route: PrivateRoute,
    },
    {
      path: "/apps/stock-management/add-fund-transaction",
      name: "Add Fund Transaction",
      element: <StockManagementAddFundTransaction />,
      route: PrivateRoute,
    },
    {
      path: "/apps/stock-management/master",
      name: "Stock Master",
      element: <StockMasterApp />,
      route: PrivateRoute,
    },
  ],
};

const projectsMasterAppRoutes: RoutesProps = {
  path: "/apps/projects-master",
  name: "Projects Master",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "projects-master",
  moduleKey: "projects-master-item",
  element: <ProjectsMasterApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/projects-master/create",
      name: "Create Projects Master",
      element: <ProjectsMasterCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/projects-master/edit/:id",
      name: "Edit Projects Master",
      element: <ProjectsMasterCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/projects-master/detail/:id",
      name: "Projects Master Detail",
      element: <ProjectsMasterDetail />,
      route: PrivateRoute,
    },
  ],
};

const projectsAppRoutes: RoutesProps = {
  path: "/apps/projects",
  name: "Projects",
  route: PrivateRoute,
  icon: "projects",
  moduleKey: "projects-list-item",
  element: <ProjectsApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/projects/dashboard",
      name: "Projects Dashboard",
      element: <ProjectsDashboard />,
      route: PrivateRoute,
    },
    {
      path: "/apps/projects/reports",
      name: "Projects Reports",
      element: <ProjectsReports />,
      route: PrivateRoute,
    },
    {
      path: "/apps/projects/funds",
      name: "Project Funds",
      element: <ProjectsFunds />,
      route: PrivateRoute,
    },
    {
      path: "/apps/projects/funds/:projectId",
      name: "Project Funds",
      element: <ProjectsFunds />,
      route: PrivateRoute,
    },
    {
      path: "/apps/projects/project-stock",
      name: "Project Stock",
      element: <ProjectsInventory />,
      route: PrivateRoute,
    },

    {
      path: "/apps/projects/create",
      name: "Create Project",
      element: <ProjectsCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/projects/edit/:id",
      name: "Edit Project",
      element: <ProjectsCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/projects/detail/:id",
      name: "Project Detail",
      element: <ProjectsDetail />,
      route: PrivateRoute,
    },
  ],
};

const volunteersAppRoutes: RoutesProps = {
  path: "/apps/volunteers",
  name: "Volunteers",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "volunteers",
  moduleKey: "volunteer",
  element: <VolunteersApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/volunteers/create",
      name: "Create Volunteer",
      element: <VolunteersCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/volunteers/detail",
      name: "Volunteer Detail",
      element: <VolunteersDetail />,
      route: PrivateRoute,
    },
    {
      path: "/apps/volunteer-dashboard",
      name: "Volunteer Dashboard",
      element: <VolunteerDashboard />,
      route: PrivateRoute,
    },
    {
      path: "/apps/volunteers/reports/roster",
      name: "Volunteer Report",
      element: <VolunteerRoster />,
      route: PrivateRoute,
    },
    {
      path: "/apps/volunteers/reports/attendance-summary",
      name: "Attendance Summary",
      element: <AttendanceSummary />,
      route: PrivateRoute,
    },
    {
      path: "/apps/volunteers/reports/daily-log",
      name: "Daily Attendance Log",
      element: <DailyLog />,
      route: PrivateRoute,
    },
    {
      path: "/apps/volunteers/reports/assignments",
      name: "Project Assignments",
      element: <VolunteerAssignments />,
      route: PrivateRoute,
    },
  ],
};

const profileRoute: RoutesProps = {
  path: "/profile",
  name: "My Profile",
  route: PrivateRoute,
  icon: "profile",
  element: <Profile />,
};

const accessManagementRoutes: RoutesProps = {
  path: "/management/access",
  name: "User Access Manage",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "access-management",
  moduleKey: "access-management",
  element: <AccessManagement />,
  header: "Management",
};

const volunteerTasksAppRoutes: RoutesProps = {
  path: "/apps/volunteer-tasks",
  name: "Volunteer Tasks",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "volunteer-tasks",
  moduleKey: "volunteer-tasks",
  element: <VolunteerTasksApp />,
  header: "Apps",
  children: [
    {
      path: "/apps/volunteer-tasks/create",
      name: "Create Volunteer Task",
      element: <VolunteerTaskCreate />,
      route: PrivateRoute,
    },
    {
      path: "/apps/volunteer-tasks/edit/:id",
      name: "Edit Volunteer Task",
      element: <VolunteerTaskEdit />,
      route: PrivateRoute,
    },
  ],
};

const attendanceManagementAppRoutes: RoutesProps = {
  path: "/apps/attendance-management",
  name: "Attendance Management",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "volunteer-attendance",
  moduleKey: "volunteer-attendance",
  element: <VolunteerAttendanceApp />,
  header: "Apps",
};

const attendanceDashboardRoutes: RoutesProps = {
  path: "/apps/attendance/dashboard",
  name: "Attendance Dashboard",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "attendance-dashboard",
  moduleKey: "volunteer-attendance",
  element: <AttendanceDashboard />,
  header: "Apps",
};

const attendanceReportsRoutes: RoutesProps = {
  path: "/apps/attendance/reports",
  name: "Attendance Reports",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "attendance-reports",
  moduleKey: "volunteer-attendance",
  element: <AttendanceReports />,
  header: "Apps",
};

const volunteerSalaryAppRoutes: RoutesProps = {
  path: "/apps/salary-management",
  name: "Salary Management",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "volunteer-salary",
  moduleKey: "volunteer-salary",
  element: <VolunteerSalaryApp />,
  header: "Apps",
  children: [
  ],
};

const salaryDashboardRoutes: RoutesProps = {
  path: "/apps/salary-management/dashboard",
  name: "Salary Dashboard",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "dashboard",
  moduleKey: "volunteer-salary",
  element: <SalaryDashboard />,
  header: "Apps",
};

const salaryReportsRoutes: RoutesProps = {
  path: "/apps/salary-management/reports",
  name: "Salary Reports",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "chart-pie",
  moduleKey: "volunteer-salary",
  element: <SalaryReports />,
  header: "Apps",
};

const ticketsAppRoutes: RoutesProps = {
  path: "/apps/tickets",
  name: "Tickets",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "tickets",
  element: <TicketsApp />,
  header: "Apps",
};

const fileAppRoutes: RoutesProps = {
  path: "/apps/file-manager",
  name: "File Manager",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "filemanager",
  element: <FileManagerApp />,
  header: "Apps",
};

const kanbanAppRoutes: RoutesProps = {
  path: "/apps/kanban",
  name: "Kanban Board",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "kanban",
  element: <KanbanApp />,
  header: "Apps",
};

const financeAppRoutes: RoutesProps = {
  path: "/apps/finance",
  name: "Finance & Accounts",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "currency-rupee",
  moduleKey: "finance",
  header: "Apps",
  children: [
    {
      path: "/apps/finance/transaction-ledger",
      name: "Transaction Ledger",
      element: <TransactionLedger />,
      route: PrivateRoute,
    },
  ],
};

const emailTemplatesAppRoutes: RoutesProps = {
  path: "/apps/email-templates",
  name: "Email Templates",
  route: PrivateRoute,
  roles: ["Admin"],
  element: <EmailTemplatesApp />,
};

const emailConfigurationRoutes: RoutesProps = {
  path: "/apps/email-configuration",
  name: "Email Configuration",
  route: PrivateRoute,
  roles: ["Admin"],
  element: <EmailConfigurationApp />,
};

const smtpConfigurationRoutes: RoutesProps = {
  path: "/apps/smtp-configuration",
  name: "SMTP Configuration",
  route: PrivateRoute,
  roles: ["Admin"],
  element: <SMTPConfigurationApp />,
};

const subscriptionRoutes: RoutesProps = {
  path: "/subscription",
  name: "Subscription & Plans",
  route: PrivateRoute,
  element: <SubscriptionApp />,
  header: "Apps",
};

const paymentRoutes: RoutesProps = {
  path: "/apps/payment",
  name: "Make Payment",
  route: PrivateRoute,
  element: <SubscriptionApp />,
  header: "Apps",
};

const paymentDetailsRoutes: RoutesProps = {
  path: "/payment-details",
  name: "Payment Details",
  route: PrivateRoute,
  element: <PaymentDetailsApp />,
  header: "Apps",
};

const paymentDetailsAliasRoutes: RoutesProps = {
  path: "/management/payment-details",
  name: "Payment Details",
  route: PrivateRoute,
  element: <PaymentDetailsApp />,
  header: "Apps",
};

const appRoutes = [
  organizationAppRoutes,
  usersAppRoutes,
  branchAppRoutes,
  beneficiaryAppRoutes,
  beneficiaryMasterAppRoutes,
  beneficiaryTrackingAppRoutes,
  donationsAppRoutes,
  donorAppRoutes,
  donationsMasterAppRoutes,
  assetMasterAppRoutes,
  volunteerMasterAppRoutes,
  assetManagementAppRoutes,
  stockManagementAppRoutes,
  projectsMasterAppRoutes,
  projectsAppRoutes,
  volunteersAppRoutes,
  volunteerTasksAppRoutes,
  attendanceManagementAppRoutes,
  attendanceDashboardRoutes,
  attendanceReportsRoutes,
  financeAppRoutes,
  volunteerSalaryAppRoutes,
  salaryDashboardRoutes,
  salaryReportsRoutes,
  ticketsAppRoutes,
  kanbanAppRoutes,
  fileAppRoutes,
  // Management Routes (CRUD)
  userManagementRoutes,
  roleManagementRoutes,
  branchManagementRoutes,
  departmentManagementRoutes,
  accessManagementRoutes,
  emailTemplatesAppRoutes,
  emailConfigurationRoutes,
  smtpConfigurationRoutes,
  profileRoute,
  subscriptionRoutes,
  paymentDetailsRoutes,
  paymentDetailsAliasRoutes,
];

// tables
const tableRoutes = {
  path: "/tables",
  name: "Tables",
  icon: "table",
  header: "Elements",
  children: [
    {
      path: "/ui/tables/basic-tables",
      name: "Basic Tables",
      element: <BasicTables />,
      route: PrivateRoute,
    },
    {
      path: "/ui/tables/data-tables",
      name: "Data Tables",
      element: <DataTables />,
      route: PrivateRoute,
    },
  ],
};

// ui
const uiRoutes: RoutesProps = {
  path: "/ui",
  name: "Components",
  icon: "pocket",
  header: "Elements",
  children: [
    {
      path: "/ui/components",
      name: "Components",
      children: [
        {
          path: "/ui/accordions",
          name: "Accordions",
          element: <Accordions />,
          route: PrivateRoute,
        },
        {
          path: "/ui/alerts",
          name: "Alerts",
          element: <Alerts />,
          route: PrivateRoute,
        },
        {
          path: "/ui/avatars",
          name: "Avatars",
          element: <Avatars />,
          route: PrivateRoute,
        },
        {
          path: "/ui/badges",
          name: "Badges",
          element: <Badges />,
          route: PrivateRoute,
        },
        {
          path: "/ui/breadcrumb",
          name: "Breadcrumb",
          element: <Breadcrumb />,
          route: PrivateRoute,
        },

        {
          path: "/ui/collapse",
          name: "Collapse",
          element: <Collapse />,
          route: PrivateRoute,
        },
        {
          path: "/ui/dismissible",
          name: "Dismissible",
          element: <Dismissible />,
          route: PrivateRoute,
        },
        {
          path: "/ui/dropdowns",
          name: "Dropdowns",
          element: <Dropdowns />,
          route: PrivateRoute,
        },
        {
          path: "/ui/progress",
          name: "Progress",
          element: <Progress />,
          route: PrivateRoute,
        },
        {
          path: "/ui/skeleton",
          name: "Skeleton",
          element: <Skeleton />,
          route: PrivateRoute,
        },
        {
          path: "/ui/spinners",
          name: "Spinners",
          element: <Spinners />,
          route: PrivateRoute,
        },
        {
          path: "/ui/list-group",
          name: "List Group",
          element: <ListGroup />,
          route: PrivateRoute,
        },
        {
          path: "/ui/ratio",
          name: "Ratio",
          element: <Ratio />,
          route: PrivateRoute,
        },
        {
          path: "/ui/tab",
          name: "Tab",
          element: <Tabs />,
          route: PrivateRoute,
        },
        {
          path: "/ui/modals",
          name: "Modals",
          element: <Modals />,
          route: PrivateRoute,
        },
        {
          path: "/ui/offcanvas",
          name: "Offcanvas",
          element: <Offcanvas />,
          route: PrivateRoute,
        },
        {
          path: "/ui/popovers",
          name: "Popovers",
          element: <Popovers />,
          route: PrivateRoute,
        },
        {
          path: "/ui/tooltips",
          name: "Tooltips",
          element: <Tooltips />,
          route: PrivateRoute,
        },
        {
          path: "/ui/typography",
          name: "Typography",
          element: <Typography />,
          route: PrivateRoute,
        },
      ],
    },
    {
      path: "/extended",
      name: "Extended",
      children: [
        {
          path: "/extended/swiper",
          name: "Swiper",
          element: <Swiper />,
          route: PrivateRoute,
        },
        {
          path: "/extended/nestable-list",
          name: "Nestable List",
          element: <NestableList />,
          route: PrivateRoute,
        },
        {
          path: "/extended/ratings",
          name: "Ratings",
          element: <Ratings />,
          route: PrivateRoute,
        },
        {
          path: "/extended/animation",
          name: "Animation",
          element: <Animation />,
          route: PrivateRoute,
        },
        {
          path: "/extended/player",
          name: "Player",
          element: <Player />,
          route: PrivateRoute,
        },
        {
          path: "/extended/scrollbar",
          name: "Scrollbar",
          element: <Scrollbar />,
          route: PrivateRoute,
        },
        {
          path: "/extended/sweet-alert",
          name: "Sweet Alert",
          element: <SweetAlert />,
          route: PrivateRoute,
        },
        {
          path: "/extended/tour",
          name: "Tourpage",
          element: <TourPage />,
          route: PrivateRoute,
        },
        {
          path: "/extended/tooltippy",
          name: "Tippy Tooltip",
          element: <TippyTooltip />,
          route: PrivateRoute,
        },
        {
          path: "/extended/lightbox",
          name: "Lightbox",
          element: <Lightbox />,
          route: PrivateRoute,
        },
      ],
    },
    {
      path: "/ui/forms",
      name: "Forms",
      children: [
        {
          path: "/ui/forms/form-elements",
          name: "Form Elements",
          element: <FormElements />,
          route: PrivateRoute,
        },
        {
          path: "/ui/forms/select",
          name: "Select",
          element: <FormSelect />,
          route: PrivateRoute,
        },
        {
          path: "/ui/forms/range",
          name: "Range",
          element: <Range />,
          route: PrivateRoute,
        },
        {
          path: "/ui/forms/pickers",
          name: "Pickers",
          element: <Pickers />,
          route: PrivateRoute,
        },
        {
          path: "/ui/forms/masks",
          name: "Masks",
          element: <Masks />,
          route: PrivateRoute,
        },
        {
          path: "/ui/forms/editor",
          name: "Editor",
          element: <Editor />,
          route: PrivateRoute,
        },
        {
          path: "/ui/forms/file-upload",
          name: "File Uploads",
          element: <FileUploads />,
          route: PrivateRoute,
        },
        {
          path: "/ui/forms/validation",
          name: "Validation",
          element: <Validation />,
          route: PrivateRoute,
        },
        {
          path: "/ui/forms/form-layout",
          name: "Form Layout",
          element: <FormLayout />,
          route: PrivateRoute,
        },
      ],
    },
    {
      path: "/ui/icons",
      name: "Icons",
      children: [
        {
          path: "/ui/icons/mingcute",
          name: "Mingcute",
          element: <MingCuteIcons />,
          route: PrivateRoute,
        },
        {
          path: "/ui/icons/feather",
          name: "Feather",
          element: <FeatherIcons />,
          route: PrivateRoute,
        },
        {
          path: "/ui/icons/material",
          name: "Material Symbols",
          element: <MaterialSymbolIcons />,
          route: PrivateRoute,
        },
      ],
    },
    {
      path: "/ui/maps",
      name: "Maps",
      children: [
        {
          path: "/ui/maps/vector-maps",
          name: "Vector Maps",
          route: PrivateRoute,
        },
        {
          path: "/ui/maps/google-maps",
          name: "Google Maps",
          route: PrivateRoute,
        },
      ],
    },
  ],
};

const chartRoutes: RoutesProps = {
  path: "/ui/chart",
  name: "Chart",
  route: PrivateRoute,
  roles: ["Admin"],
  icon: "Chart",
  element: <Chart />,
  header: "Elements",
};

// auth
const authRoutes: RoutesProps[] = [
  {
    path: "/auth/login",
    name: "Login",
    element: <Login />,
    route: Route,
  },
  {
    path: "/auth/register",
    name: "Register",
    element: <Register />,
    route: Route,
  },
  {
    path: "/auth/recover-password",
    name: "Recover Password",
    element: <RecoverPassword />,
    route: Route,
  },
  {
    path: "/auth/lock-screen",
    name: "Lock Screen",
    element: <LockScreen />,
    route: Route,
  },
];

// Department routes removed

// public routes
const otherPublicRoutes = [
  {
    path: "/start-trial",
    name: "Start Free Trial",
    element: <StartTrial />,
    route: Route,
  },
  {
    path: "/trial",
    name: "Start Free Trial",
    element: <StartTrial />,
    route: Route,
  },
  {
    path: "/free-trial",
    name: "Start Free Trial",
    element: <StartTrial />,
    route: Route,
  },
  {
    path: "/book-demo",
    name: "Book a Demo",
    element: <BookDemo />,
    route: Route,
  },
  {
    path: "/maintenance",
    name: "Maintenance",
    element: <Maintenance />,
    route: Route,
  },
  {
    path: "/coming-soon",
    name: "Coming Soon",
    element: <ComingSoon />,
    route: Route,
  },
  {
    path: "/error-404",
    name: "Error - 404",
    element: <Error404 />,
    route: Route,
  },
  {
    path: "/error-500",
    name: "Error - 500",
    element: <Error500 />,
    route: Route,
  },
  {
    path: "*",
    name: "Error - 404",
    element: <Error404 />,
    route: Route,
  },
];

// flatten the list of all nested routes
const flattenRoutes = (routes: RoutesProps[]) => {
  let flatRoutes: RoutesProps[] = [];

  routes = routes || [];
  routes.forEach((item: RoutesProps) => {
    flatRoutes.push(item);
    if (typeof item.children !== "undefined") {
      flatRoutes = [...flatRoutes, ...flattenRoutes(item.children)];
    }
  });
  return flatRoutes;
};

// All routes
const authProtectedRoutes = [
  dashboardRoutes,
  ...appRoutes,
  tableRoutes,
  uiRoutes,
  chartRoutes,
];
const publicRoutes = [...authRoutes, ...otherPublicRoutes];

const authProtectedFlattenRoutes = flattenRoutes([...authProtectedRoutes]);
const publicProtectedFlattenRoutes = flattenRoutes([...publicRoutes]);
export {
  publicRoutes,
  authProtectedRoutes,
  authProtectedFlattenRoutes,
  publicProtectedFlattenRoutes,
};
