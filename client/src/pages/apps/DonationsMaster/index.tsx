import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../components";
import { useDonationMasterStore } from "@/store/donationMasterStore";
import MainCategoryTable from "./components/MainCategoryTable";
import {
  DonationMasterStatsCards,
  DonationMasterToolbar,
  DonationMasterFilters,
} from "./components/DonationMasterComponents";
import type { DonationMasterStatCard } from "@/interface/donationMasterInterface";
import useModuleAccess from "@/hooks/useModuleAccess";

const DonationsMasterApp = () => {
  const navigate = useNavigate();
  const { categories, masters, loading, getCategories, getAllMasters, deleteMaster } =
    useDonationMasterStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const { can_add, can_update, can_delete } =
    useModuleAccess("donations-master");

  useEffect(() => {
    getCategories();
    getAllMasters();
  }, []);

  const statsCards: DonationMasterStatCard[] = [
    {
      count: (masters || []).filter((m) => m.parent_id === null).length,
      label: "Total Categories",
      icon: "mgc_folder_star_line",
      bg: "bg-blue-100",
      iconColor: "text-blue-600",
    },
    {
      count: (masters || []).filter((m) => m.parent_id !== null).length,
      label: "Total Types",
      icon: "mgc_folder_line",
      bg: "bg-red-100",
      iconColor: "text-red-600",
    },
  ];

  const filteredCategories = (categories || []).filter((cat) => {
    const name = String(cat.type_name || "").toLowerCase();
    const matchSearch =
      !searchQuery || name.includes(searchQuery.toLowerCase());
    const matchCategory =
      !selectedCategory || name === selectedCategory.toLowerCase();
    const matchStatus =
      !selectedStatus || (cat.status || "A") === selectedStatus;
    return matchSearch && matchCategory && matchStatus;
  });

  return (
    <>
      <PageBreadcrumb
        title="Donations Master"
        name="Donations Master"
        breadCrumbItems={["Apps", "Donations Master"]}
      />

      <div className="mt-6">
        <DonationMasterStatsCards cards={statsCards} />

        <div className="card">
          {can_add && (
            <DonationMasterToolbar
              onAddNew={() => navigate("/apps/donations-master/create")}
            />
          )}
          <DonationMasterFilters
            categories={categories || []}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            selectedStatus={selectedStatus}
            onStatusChange={setSelectedStatus}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />

          {loading ? (
            <div className="flex justify-center items-center p-8">
              <Preloader />
            </div>
          ) : (
            <MainCategoryTable
              categories={filteredCategories}
              allMasters={masters || []}
              onDelete={async (id) => { await deleteMaster(id); getCategories(); }}
            />
          )}
        </div>
      </div>
    </>
  );
};

export default DonationsMasterApp;
