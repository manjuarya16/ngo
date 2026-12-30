import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Mail,
  Phone,
  Globe,
  MapPin,
  Calendar,
  ShieldCheck,
  Award,
  UserCheck,
  Copy,
  Check,
  ExternalLink,
  CreditCard,
  Building,
} from "lucide-react";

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
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const { can_update } = useModuleAccess("organization");

  useEffect(() => {
    getOrganization();
    getMainBranch();
  }, []);

  // Resolve state and city names
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!organization) return;

        const rawState = organization.state;
        const shouldResolveState =
          (organization.state_id || organization.state_id === 0) &&
          (!rawState || String(rawState).match(/^\d+$/));

        if (shouldResolveState) {
          const resp = await commonAPI.getStates();
          const states = resp?.data?.data || [];
          const matched = states.find(
            (s: any) => String(s.id) === String(organization.state_id),
          );
          if (mounted)
            setStateName(
              matched ? matched.name : String(organization.state_id),
            );
        } else {
          const stateValue =
            rawState != null && String(rawState).match(/^\d+$/)
              ? null
              : rawState;
          if (mounted) setStateName(stateValue ?? null);
        }

        if (organization.state_id != null && organization.city_id != null) {
          const cResp = await commonAPI.getCitiesByState(organization.state_id);
          const cities = cResp?.data?.data || [];
          const cm = cities.find(
            (c: any) => String(c.id) === String(organization.city_id),
          );
          if (mounted)
            setCityName(
              cm
                ? cm.name ||
                cm.city ||
                cm.city_name ||
                String(organization.city_id)
                : null,
            );
        } else {
          const rawCity = organization.city;
          const cityValue =
            rawCity != null && String(rawCity).match(/^\d+$/) ? null : rawCity;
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

  const handleCopy = (text: string, fieldName: string) => {
    if (!text || text === "-") return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  if (loading && !organization) {
    return (
      <div className="min-h-[350px] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent"></div>
          <p className="text-xs text-gray-500">Loading organization...</p>
        </div>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="min-h-[250px] flex flex-col items-center justify-center text-center p-8 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
        <Building2 className="w-10 h-10 text-gray-400 mb-2" />
        <h3 className="text-base font-semibold text-gray-700 dark:text-gray-200">No Organization Details Found</h3>
      </div>
    );
  }

  const resolvedState = stateName ?? (organization?.state != null && !String(organization.state).match(/^\d+$/) ? organization.state : null);
  const resolvedCity = cityName ?? (organization?.city != null && !String(organization.city).match(/^\d+$/) ? organization.city : null);

  const isPhoneValid = (p?: string | null) => Boolean(p && !p.includes("@") && p.trim() !== "");

  const formatDate = (val?: string | Date | null) => {
    if (!val) return "-";
    try {
      const d = new Date(val);
      if (isNaN(d.getTime()) || d.getFullYear() < 1900) return "-";
      return d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch (_) {
      return "-";
    }
  };

  const renderStatusBadge = () => {
    const status = organization?.status;
    const isAct = status === true || status === "true" || status === "active" || status === "Active";
    return isAct ? (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
        <span className="w-2 h-2 rounded-full bg-emerald-500 me-1.5 animate-pulse"></span>
        Active Organization
      </span>
    ) : (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
        <span className="w-2 h-2 rounded-full bg-amber-500 me-1.5"></span>
        Inactive
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Breadcrumb */}
      <PageBreadcrumb
        name="Organization Profile"
        title="Organization Profile"
        breadCrumbItems={[
          organization?.name || "NGO Hub",
          "Settings",
          "Organization Profile",
        ]}
      />

      {/* ─── Top Header Card ─────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          {/* Logo & Identity */}
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
              {organization?.logo ? (
                <img
                  src={organization.logo}
                  alt={organization.name || "Logo"}
                  className="w-full h-full object-contain p-2"
                />
              ) : (
                <Building2 className="w-9 h-9 text-primary" />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white capitalize">
                  {organization?.name || "Organization Name"}
                </h1>
                {renderStatusBadge()}
              </div>

              <div className="flex flex-wrap items-center gap-y-1 gap-x-4 mt-2 text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium">
                {organization?.ngo_type && (
                  <span className="flex items-center gap-1.5 text-primary font-semibold">
                    <Award className="w-4 h-4" />
                    {organization.ngo_type}
                  </span>
                )}
                {(resolvedCity || resolvedState) && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-rose-500" />
                    {[resolvedCity, resolvedState].filter(Boolean).join(", ")}
                  </span>
                )}
                {mainBranch?.name && (
                  <span className="flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-indigo-500" />
                    {mainBranch.name}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action Button */}
          {can_update && (
            <Link
              to="/apps/organization/edit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-primary hover:bg-primary/90 transition shadow-lg shadow-primary/20 shrink-0"
            >
              <i className="mgc_edit_line text-lg"></i>
              Edit Profile
            </Link>
          )}
        </div>
      </div>

      {/* ─── Big Mission & Objective Field ───────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-700">
          <ShieldCheck className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200">
            NGO Mission & Purpose
          </h3>
        </div>
        <div className="p-4 rounded-xl bg-gray-50/80 dark:bg-gray-750/70 border border-gray-200/60 dark:border-gray-700 text-gray-800 dark:text-gray-200 text-base leading-relaxed">
          {organization?.purpose || organization?.ngo_objective ? (
            <p>{organization.purpose || organization.ngo_objective}</p>
          ) : (
            <p className="text-gray-400 italic">No mission statement or objectives recorded.</p>
          )}
        </div>
      </div>

      {/* ─── Big Organization Details Grid ─────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
          <Building2 className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200">
            General & Legal Information
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Organization Name
            </span>
            <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {organization?.name || "-"}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700 flex items-center justify-between">
            <div className="min-w-0">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                Registration Number
              </span>
              <p className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                {organization?.registration_no || "-"}
              </p>
            </div>
            {organization?.registration_no && (
              <button
                onClick={() => handleCopy(organization.registration_no, "reg")}
                className="text-gray-400 hover:text-primary transition p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 ms-2 shrink-0"
              >
                {copiedField === "reg" ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>

          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Organization Type
            </span>
            <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {organization?.ngo_type || "-"}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Registered Under Act
            </span>
            <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {organization?.registered_under_act || "-"}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Registration Date
            </span>
            <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {formatDate(organization?.registration_date)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Date of Establishment
            </span>
            <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {formatDate(organization?.date_of_establishment)}
            </p>
          </div>
        </div>
      </div>

      {/* ─── Contact & Digital Channels (Big Fields) ───────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
          <Mail className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200">
            Contact & Digital Presence
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Email */}
          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700 flex items-center justify-between">
            <div className="min-w-0">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                Official Email
              </span>
              {organization?.email ? (
                <a
                  href={`mailto:${organization.email}`}
                  className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:text-primary transition truncate block"
                >
                  {organization.email}
                </a>
              ) : (
                <span className="text-base text-gray-400">-</span>
              )}
            </div>
            {organization?.email && (
              <button
                onClick={() => handleCopy(organization.email, "email")}
                className="text-gray-400 hover:text-primary transition p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 ms-2 shrink-0"
              >
                {copiedField === "email" ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>

          {/* Phone */}
          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700 flex items-center justify-between">
            <div className="min-w-0">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                Official Phone
              </span>
              {isPhoneValid(organization?.phone) ? (
                <a
                  href={`tel:${organization?.phone}`}
                  className="text-base font-semibold text-gray-900 dark:text-gray-100 hover:text-primary transition truncate block"
                >
                  {organization?.phone}
                </a>
              ) : (
                <span className="text-base text-gray-400">-</span>
              )}
            </div>
            {isPhoneValid(organization?.phone) && (
              <button
                onClick={() => handleCopy(organization?.phone!, "phone")}
                className="text-gray-400 hover:text-primary transition p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 ms-2 shrink-0"
              >
                {copiedField === "phone" ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>

          {/* Website */}
          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Website
            </span>
            {organization?.website ? (
              <a
                href={organization.website}
                target="_blank"
                rel="noreferrer"
                className="text-base font-semibold text-primary hover:underline flex items-center gap-1.5 truncate"
              >
                {organization.website}
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ) : (
              <span className="text-base text-gray-400">-</span>
            )}
          </div>

          {/* Social Media */}
          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Social Media
            </span>
            {organization?.social_media_links ? (
              <a
                href={organization.social_media_links}
                target="_blank"
                rel="noreferrer"
                className="text-base font-semibold text-primary hover:underline flex items-center gap-1.5 truncate"
              >
                {organization.social_media_links}
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ) : (
              <span className="text-base text-gray-400">-</span>
            )}
          </div>
        </div>
      </div>

      {/* ─── 2-Column: Leadership & Address ─────────────────────────────────── */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Leadership Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <UserCheck className="w-5 h-5 text-primary" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Key Leadership Persons
            </h3>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* CEO */}
            <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700">
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider block mb-1">
                Director / CEO
              </span>
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                {organization?.ceo_name || "-"}
              </p>
              {isPhoneValid(organization?.ceo_contact) && (
                <a
                  href={`tel:${organization.ceo_contact}`}
                  className="text-sm text-gray-600 dark:text-gray-300 hover:text-primary transition mt-2 flex items-center gap-1.5 font-medium"
                >
                  <Phone className="w-3.5 h-3.5 text-primary" />
                  {organization.ceo_contact}
                </a>
              )}
            </div>

            {/* Chairperson */}
            <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700">
              <span className="text-xs font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider block mb-1">
                Chairperson
              </span>
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                {organization?.chairperson_name || "-"}
              </p>
              {isPhoneValid(organization?.chairperson_contact) && (
                <a
                  href={`tel:${organization.chairperson_contact}`}
                  className="text-sm text-gray-600 dark:text-gray-300 hover:text-primary transition mt-2 flex items-center gap-1.5 font-medium"
                >
                  <Phone className="w-3.5 h-3.5 text-primary" />
                  {organization.chairperson_contact}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Address & Subscription Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <MapPin className="w-5 h-5 text-rose-500" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Registered Office Location
            </h3>
          </div>

          <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-750/50 border border-gray-200/60 dark:border-gray-700 space-y-2">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
              Street Address
            </span>
            <p className="text-base font-semibold text-gray-900 dark:text-gray-100 leading-relaxed">
              {organization?.address || organization?.street || "-"}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-gray-200/60 dark:border-gray-700 text-xs">
              <div>
                <span className="text-gray-500 block">City</span>
                <span className="font-bold text-gray-800 dark:text-gray-200">{resolvedCity || "-"}</span>
              </div>
              <div>
                <span className="text-gray-500 block">State</span>
                <span className="font-bold text-gray-800 dark:text-gray-200">{resolvedState || "-"}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Postal Code</span>
                <span className="font-bold text-gray-800 dark:text-gray-200">{organization?.pincode || "-"}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Country</span>
                <span className="font-bold text-gray-800 dark:text-gray-200">{organization?.country || "India"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrganizationDetail;
