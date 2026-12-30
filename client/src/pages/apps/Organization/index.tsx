import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// components
import { PageBreadcrumb } from "../../../components";

// store
import { useOrganizationStore } from "@/store/organizationStore";
import useBranchStore from "@/store/branchStore";
import commonAPI from "@/helpers/api/common";

import useModuleAccess from "@/hooks/useModuleAccess";

const OrganizationDetail = () => {
  const { organization, loading, getOrganization } = useOrganizationStore();
  const { mainBranch, getMainBranch } = useBranchStore();
  const [stateName, setStateName] = useState<string | null>(null);
  const [cityName, setCityName] = useState<string | null>(null);
  const { can_add, can_update, can_delete } = useModuleAccess("organization");

  useEffect(() => {
    getOrganization();
    getMainBranch();
  }, []);

  // If API returns state_id/city_id, fetch friendly names
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!organization) return;

        const effectiveStateId =
          organization.state_id != null && organization.state_id !== ""
            ? Number(organization.state_id)
            : organization.address_master?.state_id != null &&
                organization.address_master?.state_id !== ""
              ? Number(organization.address_master.state_id)
              : null;

        const effectiveCityId =
          organization.city_id != null && organization.city_id !== ""
            ? Number(organization.city_id)
            : organization.address_master?.city_id != null &&
                organization.address_master?.city_id !== ""
              ? Number(organization.address_master.city_id)
              : null;

        if (effectiveStateId) {
          const resp = await commonAPI.getStates();
          const states = resp?.data?.data || [];
          const matched = states.find(
            (s: any) => String(s.id) === String(effectiveStateId),
          );
          if (mounted) {
            setStateName(
              matched ? matched.name : String(effectiveStateId),
            );
          }

          if (effectiveCityId) {
            const cResp = await commonAPI.getCitiesByState(effectiveStateId);
            const cities = cResp?.data?.data || [];
            const cm = cities.find(
              (c: any) => String(c.id) === String(effectiveCityId),
            );
            if (mounted) {
              setCityName(
                cm
                  ? cm.name ||
                      cm.city ||
                      cm.city_name ||
                      String(effectiveCityId)
                  : null,
              );
            }
          } else {
            const rawCity = organization.city;
            const cityValue =
              rawCity != null && String(rawCity).match(/^\d+$/)
                ? null
                : rawCity;
            if (mounted) setCityName(cityValue ?? null);
          }
        } else {
          const rawState = organization.state;
          const stateValue =
            rawState != null && String(rawState).match(/^\d+$/)
              ? null
              : rawState;
          if (mounted) setStateName(stateValue ?? null);

          const rawCity = organization.city;
          const cityValue =
            rawCity != null && String(rawCity).match(/^\d+$/)
              ? null
              : rawCity;
          if (mounted) setCityName(cityValue ?? null);
        }
      } catch (e) {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, [organization]);

  if (!organization) {
    return <div>No Organization Found</div>;
  }

  return (
    <>
      <PageBreadcrumb
        name="Organization Detail"
        title="Organization Detail"
        breadCrumbItems={[
          organization?.name || "NGO Management System",
          "Organization",
          "Organization Detail",
        ]}
      />

      <div className="grid lg:grid-cols-4 gap-6 mb-6" key={organization.id}>
        <div className="col-span-1 flex flex-col gap-6">
          <div className="card p-6">
            <div className="flex justify-between items-center mb-4">
              <h4 className="card-title">Logo</h4>
            </div>

            <div className="bg-gray-100 dark:bg-gray-800 rounded h-40 flex items-center justify-center">
              {organization?.logo ? (
                <img
                  src={organization.logo}
                  alt="Organization Logo"
                  className="h-full w-full object-contain rounded"
                />
              ) : (
                <i className="mgc_pic_2_line text-8xl text-gray-600"></i>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          {/* Basic Information */}
          <div className="card p-6">
            <div className="flex justify-between items-center mb-4">
              <h6 className="card-title">Basic Information</h6>
              {can_update && (
                <div className="flex gap-2">
                  <Link
                    to="/apps/organization/edit"
                    className="inline-flex items-center rounded-md border border-transparent bg-primary px-5 py-2.5 text-base font-medium text-white shadow-sm hover:bg-primary/90 focus:outline-none"
                  >
                    <i className="mgc_edit_line me-2"></i>
                    Edit
                  </Link>
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Organization Name
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold">
                  {organization?.name || "-"}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  NGO Type
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold">
                  {organization?.ngoType || "-"}
                </h5>
              </div>
            </div>
          </div>

          {/* NGO Objective */}
          <div className="card p-6">
            <h6 className="card-title mb-3">NGO Objective</h6>
            <p
              className="text-base text-gray-900 dark:text-gray-100 leading-relaxed break-words break-all whitespace-normal"
              style={{ overflowWrap: "anywhere", wordBreak: "break-all" }}
            >
              {organization?.purpose || "-"}
            </p>
          </div>

          {/* Legal & Compliance */}
          <div className="card p-6">
            <h6 className="card-title mb-5">Legal & Compliance</h6>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Registration Number
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold">
                  {organization?.registration_no || "-"}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Registration Date
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold">
                  {organization?.registration_date?.split("T")[0] || "-"}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Date of Establishment
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold">
                  {organization?.date_of_establishment?.split("T")[0] || "-"}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Registered Under Act
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold">
                  {organization?.registered_under_act || "-"}
                </h5>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="card p-6">
            <h6 className="card-title mb-5">Contact</h6>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Email
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold break-all">
                  {organization?.email || "-"}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Phone
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold break-words whitespace-normal max-w-full overflow-hidden">
                  {organization?.phone || "-"}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Website
                </p>
                <h5 className="text-[15px] text-primary font-semibold hover:underline break-words whitespace-normal max-w-full overflow-hidden">
                  {organization?.website ? (
                    <a
                      href={organization.website}
                      target="_blank"
                      rel="noreferrer"
                      className="break-words whitespace-normal block max-w-full"
                      style={{
                        overflowWrap: "anywhere",
                        wordBreak: "break-all",
                      }}
                    >
                      {organization.website}
                    </a>
                  ) : (
                    "-"
                  )}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Social Media Links
                </p>
                 <h5 className="text-[15px] text-primary font-semibold hover:underline break-words whitespace-normal max-w-full overflow-hidden">
                  {organization?.social_media_links ? (
                    <a
                      href={organization.social_media_links}
                      target="_blank"
                      rel="noreferrer"
                      className="break-words whitespace-normal block max-w-full"
                      style={{
                        overflowWrap: "anywhere",
                        wordBreak: "break-all",
                      }}
                    >
                      {organization.social_media_links}
                    </a>
                  ) : (
                    "-"
                  )}
                </h5>
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="card p-6">
            <h6 className="card-title mb-5">Address</h6>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="md:col-span-3 min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Full Address
                </p>
                <p className="text-base text-gray-900 dark:text-gray-100 leading-relaxed break-words whitespace-normal">
                  {organization?.street ||
                    organization?.address ||
                    organization?.address_master?.address ||
                    "-"}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Address Type
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold capitalize">
                  {organization?.address_type ||
                    organization?.address_master?.address_type ||
                    "-"}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  State
                </p>
                <h5
                  className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold break-words whitespace-normal max-w-full overflow-hidden"
                  style={{ overflowWrap: "anywhere", wordBreak: "break-all" }}
                >
                  {stateName ??
                    (organization?.state != null &&
                    String(organization.state).match(/^\d+$/)
                      ? "-"
                      : (organization?.state ?? "-"))}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  City
                </p>
                <h5
                  className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold break-words whitespace-normal max-w-full overflow-hidden"
                  style={{ overflowWrap: "anywhere", wordBreak: "break-all" }}
                >
                  {cityName ??
                    (organization?.city != null &&
                    String(organization.city).match(/^\d+$/)
                      ? "-"
                      : (organization?.city ?? "-"))}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Pincode
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold">
                  {organization?.postal_code ||
                    organization?.pincode ||
                    organization?.address_master?.pincode ||
                    "-"}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Country
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold">
                  {organization?.country ||
                    organization?.address_master?.country ||
                    "-"}
                </h5>
              </div>
            </div>
          </div>

          {/* Main Branch & Status */}
          <div className="card p-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Main Branch
                </p>
                <h5 className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold">
                  {mainBranch?.name || "-"}
                </h5>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2">
                  Status
                </p>
                <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800 dark:bg-green-900/25 dark:text-green-200">
                  {organization?.status || organization?.is_active
                    ? "Active"
                    : "Inactive"}
                </span>
              </div>
            </div>
          </div>

          {/* Key Persons */}
          <div className="card p-6">
            <h6 className="card-title mb-5">Key Persons</h6>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="min-w-0 overflow-hidden w-full">
                <p
                  className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2 break-words break-all whitespace-normal"
                  style={{
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                  }}
                >
                  Chief Executive / Director Name
                </p>
                <h5
                  className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold break-words break-all whitespace-normal max-w-full overflow-hidden"
                  style={{
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                  }}
                >
                  {organization?.ceo_name || "-"}
                </h5>
              </div>
              <div className="min-w-0 overflow-hidden w-full">
                <p
                  className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2 break-words break-all whitespace-normal"
                  style={{
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                  }}
                >
                  CEO / Director Contact
                </p>
                <h5
                  className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold break-words break-all whitespace-normal max-w-full overflow-hidden"
                  style={{
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                  }}
                >
                  {organization?.ceo_contact || "-"}
                </h5>
              </div>
              <div className="min-w-0 overflow-hidden w-full">
                <p
                  className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2 break-words break-all whitespace-normal"
                  style={{
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                  }}
                >
                  Chairperson Name
                </p>
                <h5
                  className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold break-words break-all whitespace-normal max-w-full overflow-hidden"
                  style={{
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                  }}
                >
                  {organization?.chairperson_name || "-"}
                </h5>
              </div>
              <div className="min-w-0 overflow-hidden w-full">
                <p
                  className="text-xs text-gray-600 uppercase font-semibold tracking-wide mb-2 break-words break-all whitespace-normal"
                  style={{
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                  }}
                >
                  Chairperson Contact
                </p>
                <h5
                  className="text-[15px] text-gray-900 dark:text-gray-100 font-semibold break-words break-all whitespace-normal max-w-full overflow-hidden"
                  style={{
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    wordBreak: "break-all",
                  }}
                >
                  {organization?.chairperson_contact || "-"}
                </h5>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default OrganizationDetail;
