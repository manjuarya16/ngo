import { useEffect, useState } from "react";
import { useOrganizationStore, useAuthStore } from "../store";
import commonAPI from "../helpers/api/common";
import { API_URL } from "../config";

const resolveLogoUrl = (logo: string | null): string | null => {
  if (!logo) return null;
  if (logo.startsWith("data:") || logo.startsWith("http")) return logo;
  const base = API_URL.replace(/\/api$/, "");
  return `${base}${logo.startsWith("/") ? "" : "/"}${logo}`;
};

const getSubdomain = (): string | undefined => {
  if (typeof window === "undefined") return undefined;
  const hostname = window.location.hostname;
  const parts = hostname.split(".");
  if (parts.length <= 1 || (parts.length === 2 && parts[1] === "localhost")) {
    if (parts.length === 2 && parts[1] === "localhost") {
      return parts[0];
    }
    return undefined;
  }
  return parts[0];
};

const useAppLogo = () => {
  const { organization, getOrganization } = useOrganizationStore();
  const { userLoggedIn } = useAuthStore();
  const [publicBranding, setPublicBranding] = useState<{
    name: string | null;
    logo: string | null;
  }>({ name: null, logo: null });

  useEffect(() => {
    if (userLoggedIn) {
      if (!organization) getOrganization();
    } else {
      const subdomain = getSubdomain();
      commonAPI
        .getPublicBranding(subdomain)
        .then((res) => {
          if (res.data?.success && res.data?.data) {
            setPublicBranding({
              name: res.data.data.name,
              logo: res.data.data.logo,
            });
          }
        })
        .catch(() => {});
    }
  }, [userLoggedIn]);

  const rawLogo = userLoggedIn ? organization?.logo : publicBranding.logo;
  const orgLogo = resolveLogoUrl(rawLogo ?? null);

  return {
    logoLight: orgLogo,
    logoDark: orgLogo,
    logoSm: orgLogo,
    orgName:
      (userLoggedIn ? organization?.name : publicBranding.name) ??
      "NGO Management System",
  };
};

export default useAppLogo;
