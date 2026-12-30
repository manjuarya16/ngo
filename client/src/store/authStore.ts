import { create } from "zustand";
import { persist } from "zustand/middleware";
import { API } from "@/config";
import {
  login as loginApi,
  logout as logoutApi,
  signup as signupApi,
  forgotPassword as forgotPasswordApi,
  resetPassword as resetPasswordApi,
} from "../helpers/api/auth";

import { UserData, AuthState } from "@/interface/authInterface";

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      loading: false,
      error: null,
      userLoggedIn: false,
      userSignUp: false,
      userLogout: false,
      passwordReset: false,
      registerError: null,
      resetEmail: null as string | null,

      login: async (username: string, password: string) => {
        set({ loading: true, error: null });
        try {
          const getSubdomain = () => {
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
          const slug = getSubdomain();

          const response = await loginApi({ username, password, slug } as any);
          const { data } = response;

          if (data.success && data.token) {
            // Store token in sessionStorage for auth-utils
            sessionStorage.setItem("token", data.token);

            // Store user session for APICore compatibility (app_user format)
            sessionStorage.setItem(
              "app_user",
              JSON.stringify({
                token: data.token,
                ...data.user,
              }),
            );

            // Set authorization header for all future requests
            API.defaults.headers.common["Authorization"] =
              `Bearer ${data.token}`;

            set({
              user: data.user,
              token: data.token,
              userLoggedIn: true,
              loading: false,
              error: null,
            });
          } else {
            throw new Error(data.message || "Login failed");
          }
        } catch (error: any) {
          const errorMessage =
            error.response?.data?.message || error.message || "Login failed";
          sessionStorage.removeItem("token");
          sessionStorage.removeItem("app_user");
          delete API.defaults.headers.common["Authorization"];

          set({
            user: null,
            token: null,
            error: errorMessage,
            userLoggedIn: false,
            loading: false,
          });
          throw error;
        }
      },

      logout: async () => {
        set({ loading: true });
        try {
          await logoutApi();
          sessionStorage.removeItem("token");
          sessionStorage.removeItem("app_user");
          delete API.defaults.headers.common["Authorization"];

          set({
            user: null,
            token: null,
            userLogout: true,
            userLoggedIn: false,
            loading: false,
            error: null,
          });
        } catch (error: any) {
          const errorMessage =
            error.response?.data?.message || error.message || "Logout failed";
          set({
            error: errorMessage,
            loading: false,
          });
          throw error;
        }
      },

      signup: async (name: string, email: string, password: string) => {
        set({ loading: true, error: null });
        try {
          const response = await signupApi({ name, email, password });
          const { data } = response;

          if (data.success && data.token) {
            // Store token in sessionStorage for auth-utils
            sessionStorage.setItem("token", data.token);

            // Store user session for APICore compatibility (app_user format)
            sessionStorage.setItem(
              "app_user",
              JSON.stringify({
                token: data.token,
                ...data.user,
              }),
            );

            // Set authorization header for all future requests
            API.defaults.headers.common["Authorization"] =
              `Bearer ${data.token}`;

            set({
              user: data.user,
              token: data.token,
              userSignUp: true,
              userLoggedIn: true,
              loading: false,
              registerError: null,
            });
          } else {
            throw new Error(data.message || "Signup failed");
          }
        } catch (error: any) {
          const errorMessage =
            error.response?.data?.message || error.message || "Signup failed";
          sessionStorage.removeItem("token");
          sessionStorage.removeItem("app_user");
          delete API.defaults.headers.common["Authorization"];

          set({
            user: null,
            token: null,
            error: errorMessage,
            registerError: errorMessage,
            userSignUp: false,
            loading: false,
          });
          throw error;
        }
      },

      forgotPassword: async (email: string) => {
        set({ loading: true, error: null });
        try {
          const response = await forgotPasswordApi({ email });
          const { data } = response;

          if (!data.success) {
            throw new Error(data.message || "Email not found");
          }

          set({
            resetEmail: email,
            passwordReset: true,
            loading: false,
            error: null,
          });
          return;
        } catch (error: any) {
          const errorMessage =
            error.response?.data?.message || error.message || "Email not found";
          set({
            error: errorMessage,
            passwordReset: false,
            loading: false,
          });
          throw new Error(errorMessage);
        }
      },

      resetPassword: async (email: string, new_password: string) => {
        set({ loading: true, error: null });
        try {
          const response = await resetPasswordApi({
            email,
            new_password,
          });
          const { data } = response;

          set({
            passwordReset: true,
            loading: false,
            error: null,
            resetEmail: null,
          });
          return data;
        } catch (error: any) {
          const errorMessage =
            error.response?.data?.message ||
            error.message ||
            "Password reset failed";
          set({
            error: errorMessage,
            loading: false,
          });
          throw error;
        }
      },

      setUser: (user: UserData | null) => {
        set({
          user,
          userLoggedIn: user !== null,
        });
      },

      setToken: (token: string | null) => {
        set({ token });
        if (token) {
          sessionStorage.setItem("token", token);
          API.defaults.headers.common["Authorization"] = `Bearer ${token}`;
          // Also store in konrix_user format for APICore compatibility
          const existingUser = sessionStorage.getItem("app_user");
          if (existingUser) {
            const userData = JSON.parse(existingUser);
            sessionStorage.setItem(
              "app_user",
              JSON.stringify({ ...userData, token }),
            );
          }
        } else {
          sessionStorage.removeItem("token");
          sessionStorage.removeItem("app_user");
          delete API.defaults.headers.common["Authorization"];
        }
      },

      reset: () => {
        set({
          user: null,
          token: null,
          loading: false,
          error: null,
          userSignUp: false,
          userLoggedIn: false,
          userLogout: false,
          passwordReset: false,
          registerError: null,
          resetEmail: null,
        });
      },

      initializeAuth: () => {
        // Check if URL has cross-subdomain impersonation / SSO token parameters
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const urlToken = params.get("impersonate_token") || params.get("sso_token");
          if (urlToken) {
            const orgName = params.get("org_name") || "";
            const orgSlug = params.get("org_slug") || "";
            const isSuperAdminParam =
              params.get("is_super_admin") === "true" ||
              window.location.pathname.startsWith("/admin");
            const userStr = params.get("user");
            let userData: any = null;
            if (userStr) {
              try {
                userData = JSON.parse(userStr);
              } catch (e) {
                try {
                  userData = JSON.parse(decodeURIComponent(userStr));
                } catch (e2) {
                  // ignore
                }
              }
            }

            const isSuperAdmin =
              isSuperAdminParam ||
              (userData &&
                (userData.is_super_admin === true ||
                  userData.organization_id === null ||
                  userData.organization_id === undefined));

            sessionStorage.setItem("impersonation_active", "true");
            if (isSuperAdmin) {
              sessionStorage.setItem("super_admin_session", urlToken);
              localStorage.setItem("super_admin_session", urlToken);
              const displayName = userData?.name
                ? `${userData.name} (${userData.role_name || "Super Admin"})`
                : "Super Admin";
              sessionStorage.setItem("impersonated_org_name", displayName);
            } else {
              if (orgName)
                sessionStorage.setItem(
                  "impersonated_org_name",
                  decodeURIComponent(orgName)
                );
              if (orgSlug)
                sessionStorage.setItem(
                  "impersonated_org_slug",
                  decodeURIComponent(orgSlug)
                );
            }
            sessionStorage.setItem("token", urlToken);
            sessionStorage.setItem("authToken", urlToken);
            if (userData) {
              const fullUserData = {
                token: urlToken,
                ...userData,
                is_super_admin: isSuperAdmin,
                is_impersonating: true,
                impersonated_org_name: isSuperAdmin
                  ? userData.name
                    ? `${userData.name} (${userData.role_name || "Super Admin"})`
                    : "Super Admin"
                  : orgName,
                impersonated_org_slug: orgSlug,
              };
              sessionStorage.setItem("app_user", JSON.stringify(fullUserData));
              localStorage.setItem("user", JSON.stringify(fullUserData));
            }
            localStorage.setItem("auth_token", urlToken);
            document.cookie = `authToken=${urlToken}; path=/; max-age=86400`;
            document.cookie = `token=${urlToken}; path=/; max-age=86400`;
            API.defaults.headers.common["Authorization"] = `Bearer ${urlToken}`;

            set({
              token: urlToken,
              user: userData
                ? { ...userData, is_super_admin: isSuperAdmin }
                : userData,
              userLoggedIn: true,
              error: null,
            });

            // Clean URL query parameters from browser address bar
            const cleanUrl = window.location.origin + window.location.pathname;
            window.history.replaceState({}, document.title, cleanUrl);
            return;
          }
        }

        // Check if there's a valid token in sessionStorage
        const token = sessionStorage.getItem("token");
        const appUser = sessionStorage.getItem("app_user");

        if (token && appUser) {
          try {
            const userSession = JSON.parse(appUser);
            // Set the authorization header
            API.defaults.headers.common["Authorization"] = `Bearer ${token}`;

            set({
              token,
              user: userSession,
              userLoggedIn: true,
              error: null,
            });
          } catch (error) {
            console.error("Error parsing stored auth session:", error);
          }
        }
      },

      setImpersonatedSession: (payload: any) => {
        const token = payload.token;
        const user = payload.user;
        const organization = payload.organization;
        const isSuperAdmin = Boolean(
          payload.is_super_admin_user ||
            !organization ||
            user?.is_super_admin ||
            user?.organization_id === null ||
            user?.organization_id === undefined
        );

        const fullUserData = {
          token,
          ...user,
          is_super_admin: isSuperAdmin,
          is_impersonating: true,
          impersonated_org_name: isSuperAdmin
            ? user?.name
              ? `${user.name} (${user.role_name || "Super Admin"})`
              : "Super Admin"
            : organization?.name,
          impersonated_org_slug: organization?.slug,
        };

        // Build target URL for new window/tab
        const protocol = window.location.protocol;
        const port = window.location.port ? `:${window.location.port}` : "";
        const host = window.location.hostname;
        const isLocal =
          host === "localhost" ||
          host.endsWith(".localhost") ||
          host === "127.0.0.1";
        const rootHost = isLocal
          ? "localhost"
          : host.split(".").length > 2
          ? host.split(".").slice(1).join(".")
          : host;

        let targetUrl = "/";

        if (isSuperAdmin) {
          const query = new URLSearchParams({
            impersonate_token: token,
            is_super_admin: "true",
            user: JSON.stringify(fullUserData),
          }).toString();
          targetUrl = `${protocol}//${rootHost}${port}/admin/dashboard?${query}`;
        } else {
          const slug = organization?.slug || "";
          if (slug) {
            if (isLocal) {
              targetUrl = `${protocol}//${slug}.localhost${port}/`;
            } else {
              targetUrl = `${protocol}//${slug}.${rootHost}${port}/`;
            }
          }
          const query = new URLSearchParams({
            impersonate_token: token,
            org_name: organization?.name || "",
            org_slug: slug,
            user: JSON.stringify(fullUserData),
          }).toString();
          targetUrl = `${targetUrl}?${query}`;
        }

        // Open in new tab without mutating the current window's session
        window.open(targetUrl, "_blank");
      },
    }),
    {
      name: "auth-store",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        userLoggedIn: state.userLoggedIn,
      }),
    },
  ),
);
