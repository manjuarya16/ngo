import { useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { showErrorAlert } from "../../utils/swalAlert";

import { loginSchemaResolver } from "../../schemas/loginSchema";

// zustand
import { useAuthStore } from "../../store";

// components
import {
  VerticalForm,
  FormInput,
  AuthLayout,
  PageBreadcrumb,
} from "../../components";
import { loginData } from "@/interface/authInterface";

const Login = () => {
  const { user, userLoggedIn, loading, login, reset } = useAuthStore();

  useEffect(() => {
    reset();
  }, [reset]);

  /*
  handle form submission
  */
  const onSubmit = async (formData: loginData) => {
    try {
      await login(formData["username"], formData["password"]);
    } catch (error: any) {
      const message =
        error?.response?.data?.message || error?.message || "Login failed";
      showErrorAlert("Login Failed", message);
    }
  };

  const location = useLocation();

  // redirection back to where user got redirected from
  // const redirectUrl = location?.search?.slice(6) || "/";
  const nextParam = location?.search?.slice(6);
  const redirectUrl = (!nextParam || nextParam === "/") ? "/dashboard" : nextParam;

  const BottomLink = () => (
    <p className="text-gray-500 text-center text-xs mt-4">
      Don't have an NGO workspace yet?{" "}
      <Link to="/start-trial" className="text-primary font-bold hover:underline ms-1">
        Start 14-Day Free Trial
      </Link>
    </p>
  );

  return (
    <>
      {(userLoggedIn || user) && <Navigate to={redirectUrl} />}
      <PageBreadcrumb title="Login" />
      <AuthLayout
        authTitle="Sign In"
        helpText="Enter your email address and password to access admin panel."
        bottomLinks={<BottomLink />}
      >
        <VerticalForm<loginData>
          onSubmit={onSubmit}
          resolver={loginSchemaResolver}
          defaultValues={{ username: "", password: "" }}
        >
          <FormInput
            label="Email Address"
            type="email"
            name="username"
            placeholder="Enter your email"
            containerClass="mb-4"
            className="form-input"
            labelClassName="block text-sm font-medium text-gray-600 dark:text-gray-200 mb-2"
            required
          />
          <FormInput
            label="Password"
            type="password"
            name="password"
            placeholder="Enter your password"
            containerClass="mb-4"
            className="form-input"
            labelClassName="block text-sm font-medium text-gray-600 dark:text-gray-200 mb-2"
            required
          />

          <div className="flex items-center justify-between mb-4">
            {/* <FormInput
              label="Remember me"
              type="checkbox"
              name="checkbox"
              containerClass="flex items-center"
              labelClassName="ms-2"
              className="form-checkbox rounded"
            /> */}
            <Link
              to="/auth/recover-password"
              className="text-sm text-primary border-b border-dashed border-primary"
            >
              Forget Password ?
            </Link>
          </div>
          <div className="flex justify-center mb-6">
            <button
              className="btn w-full text-white bg-primary"
              type="submit"
              disabled={loading}
            >
              Log In
            </button>
          </div>
        </VerticalForm>
      </AuthLayout>
    </>
  );
};

export default Login;
