import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller } from "react-hook-form";

// components
import { AuthLayout, PageBreadcrumb } from "../../components";

// zustand
import { useAuthStore } from "../../store";

// schema
import {
  forgotPasswordSchema,
  ForgotPasswordData,
} from "../../schemas/userSchema";

const BottomLink = () => {
  return (
    <p className="text-gray-500 dark:text-gray-400 text-center">
      Back to
      <Link to="/auth/login" className="text-primary ms-1">
        <b>Log In</b>
      </Link>
    </p>
  );
};

const RecoverPassword = () => {
  const { loading, error, forgotPassword, resetPassword, reset, resetEmail } =
    useAuthStore();

  // Local guard to prevent duplicate submissions before store loading updates
  const isSubmittingRef = useRef(false);

  const [step, setStep] = useState<"email" | "password">("email");
  const [showMessage, setShowMessage] = useState(false);
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success",
  );
  const [messageContent, setMessageContent] = useState("");
  const [formError, setFormError] = useState("");

  // Step 1: Email form
  const {
    handleSubmit: handleEmailSubmit,
    formState: { errors: emailErrors },
    watch,
    reset: resetEmailForm,
    control: emailControl,
    setError,
    clearErrors,
  } = useForm<ForgotPasswordData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldFocusError: true,
  });

  const emailValue = watch("email");

  // Step 3: Password form
  const {
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors },
    watch: watchPassword,
    control: passwordControl,
    reset: resetPasswordForm,
  } = useForm<{
    new_password: string;
    confirm_password: string;
  }>({
    defaultValues: {
      new_password: "",
      confirm_password: "",
    },
  });

  const newPasswordValue = watchPassword("new_password");
  const confirmPasswordValue = watchPassword("confirm_password");

  useEffect(() => {
    reset();
    resetEmailForm();
  }, [reset, resetEmailForm]);

  // Step 1: Handle email submission
  const onSubmitEmail = async (formData: ForgotPasswordData) => {
    clearErrors("email");
    setFormError("");
    try {
      await forgotPassword(formData.email);
      setMessageType("success");
      setMessageContent(
        "Email verified. You may proceed to reset your password.",
      );
      setShowMessage(true);
      setTimeout(() => setShowMessage(false), 4000);
      setStep("password");
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Email not found. Please check and try again.";
      setError("email", {
        type: "server",
        message,
      });
      setFormError(message);
      setMessageType("error");
      setMessageContent(message);
      setShowMessage(true);
      setTimeout(() => setShowMessage(false), 5000);
    }
  };

  const onSubmitEmailError = (errors: any) => {
    const emailMessage = errors?.email?.message;
    if (emailMessage) {
      setFormError(emailMessage);
      setMessageType("error");
      setMessageContent(emailMessage);
      setShowMessage(true);
      setTimeout(() => setShowMessage(false), 5000);
    }
  };

  // Safe submit wrapper: catches resolver/Zod rejections and maps them to the form UI
  const submitEmailForm = (e?: any) => {
    // handleEmailSubmit returns a Promise when async validation/resolver runs
    try {
      const promise = handleEmailSubmit(onSubmitEmail, onSubmitEmailError)(e);
      if (promise && typeof promise.catch === "function") {
        promise.catch((err: any) => {
          if (err && err.name === "ZodError") {
            const zmsg = err?.errors?.[0]?.message || "Invalid input";
            setError("email", { type: "validation", message: zmsg });
            setFormError(zmsg);
            setMessageType("error");
            setMessageContent(zmsg);
            setShowMessage(true);
            setTimeout(() => setShowMessage(false), 5000);
          } else {
            // fallback log for unexpected promise rejections
            console.error("RecoverPassword submit error:", err);
          }
        });
      }
    } catch (err: any) {
      // synchronous errors
      console.error("RecoverPassword submit sync error:", err);
    }
  };

  // Step 3: Handle password reset
  const onSubmitPassword = async (data: {
    new_password: string;
    confirm_password: string;
  }) => {
    if (data.new_password !== data.confirm_password) {
      setMessageType("error");
      setMessageContent("Passwords do not match");
      setShowMessage(true);
      setTimeout(() => setShowMessage(false), 5000);
      return;
    }

    // Prevent duplicate submissions when already loading or already submitting
    if (loading || isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    try {
      console.debug(
        "RecoverPassword: submitting resetPassword for",
        resetEmail,
      );
      await resetPassword(resetEmail!, data.new_password);
      setMessageType("success");
      setMessageContent("Password reset successfully! Redirecting to login...");
      setShowMessage(true);
      setTimeout(() => {
        window.location.href = "/auth/login";
      }, 2000);
    } catch (err) {
      setMessageType("error");
      setMessageContent("Failed to reset password");
      setShowMessage(true);
      setTimeout(() => setShowMessage(false), 5000);
    } finally {
      isSubmittingRef.current = false;
    }
  };

  return (
    <>
      <PageBreadcrumb title="Recover Password" />

      <AuthLayout
        authTitle="Recover Password"
        helpText="Reset your password securely with verification."
        bottomLinks={<BottomLink />}
      >
        {/* Status Message */}
        {showMessage && (
          <div
            className={`mb-4 p-4 rounded-lg text-sm font-medium flex items-center ${
              messageType === "success"
                ? "bg-green-50 text-green-800 border border-green-200 dark:bg-green-900 dark:text-green-200"
                : "bg-red-50 text-red-800 border border-red-200 dark:bg-red-900 dark:text-red-200"
            }`}
          >
            <svg
              className={`w-5 h-5 mr-2 flex-shrink-0 ${
                messageType === "success" ? "text-green-600" : "text-red-600"
              }`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              {messageType === "success" ? (
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              ) : (
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              )}
            </svg>
            <span style={{ whiteSpace: "pre-wrap" }}>{messageContent}</span>
          </div>
        )}

        {/* STEP 1: Email Input */}
        {step === "email" && (
          <form onSubmit={submitEmailForm} noValidate>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-200 mb-2">
                Email Address <span className="text-red-500">*</span>
              </label>
              <Controller
                name="email"
                control={emailControl}
                render={({ field }) => (
                  <input
                    {...field}
                    type="email"
                    placeholder="Enter your email"
                    className={`form-input w-full px-4 py-2 border rounded-lg transition ${
                      emailErrors.email
                        ? "border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                        : "border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary"
                    }`}
                  />
                )}
              />
              {emailErrors.email && (
                <p className="mt-2 text-sm text-red-500 flex items-center">
                  <svg
                    className="w-4 h-4 mr-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18.101 12.93a1 1 0 00-1.414-1.414L10 15.172l-6.687-6.687a1 1 0 00-1.414 1.414l8 8a1 1 0 001.414 0l8-8z"
                      clipRule="evenodd"
                    />
                  </svg>
                  {emailErrors.email.message}
                </p>
              )}
              {formError && !emailErrors.email && (
                <p className="mt-2 text-sm text-red-500">{formError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !emailValue}
              className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {loading ? "Processing..." : "Proceed"}
            </button>
          </form>
        )}

        {/* STEP 2: New Password Input (direct, no code) */}
        {step === "password" && (
          <form onSubmit={handlePasswordSubmit(onSubmitPassword)} noValidate>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-200 mb-2">
                New Password <span className="text-red-500">*</span>
              </label>
              <Controller
                name="new_password"
                control={passwordControl}
                rules={{
                  required: "Password is required",
                  minLength: {
                    value: 6,
                    message: "Password must be at least 6 characters",
                  },
                  maxLength: {
                    value: 50,
                    message: "Password cannot exceed 50 characters",
                  },
                }}
                render={({ field }) => (
                  <input
                    {...field}
                    type="password"
                    maxLength={50}
                    placeholder="Enter new password (6-50 characters)"
                    className={`form-input w-full px-4 py-2 border rounded-lg transition ${
                      passwordErrors.new_password
                        ? "border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                        : "border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary"
                    }`}
                  />
                )}
              />
              {passwordErrors.new_password && (
                <p className="mt-2 text-sm text-red-500 flex items-center">
                  <svg
                    className="w-4 h-4 mr-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18.101 12.93a1 1 0 00-1.414-1.414L10 15.172l-6.687-6.687a1 1 0 00-1.414 1.414l8 8a1 1 0 001.414 0l8-8z"
                      clipRule="evenodd"
                    />
                  </svg>
                  {passwordErrors.new_password.message}
                </p>
              )}
              {newPasswordValue &&
                newPasswordValue.length >= 6 &&
                newPasswordValue.length <= 50 &&
                !passwordErrors.new_password && (
                  <p className="mt-2 text-sm text-green-500 flex items-center">
                    <svg
                      className="w-4 h-4 mr-1"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Password is valid
                  </p>
                )}
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-200 mb-2">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <Controller
                name="confirm_password"
                control={passwordControl}
                rules={{
                  required: "Please confirm your password",
                  maxLength: {
                    value: 50,
                    message: "Password cannot exceed 50 characters",
                  },
                }}
                render={({ field }) => (
                  <input
                    {...field}
                    type="password"
                    maxLength={50}
                    placeholder="Confirm new password"
                    className={`form-input w-full px-4 py-2 border rounded-lg transition ${
                      passwordErrors.confirm_password
                        ? "border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                        : newPasswordValue &&
                            confirmPasswordValue &&
                            newPasswordValue === confirmPasswordValue
                          ? "border-green-500"
                          : "border-gray-300"
                    }`}
                  />
                )}
              />
              {passwordErrors.confirm_password && (
                <p className="mt-2 text-sm text-red-500 flex items-center">
                  <svg
                    className="w-4 h-4 mr-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18.101 12.93a1 1 0 00-1.414-1.414L10 15.172l-6.687-6.687a1 1 0 00-1.414 1.414l8 8a1 1 0 001.414 0l8-8z"
                      clipRule="evenodd"
                    />
                  </svg>
                  {passwordErrors.confirm_password.message}
                </p>
              )}
              {newPasswordValue &&
                confirmPasswordValue &&
                newPasswordValue === confirmPasswordValue &&
                !passwordErrors.confirm_password && (
                  <p className="mt-2 text-sm text-green-500 flex items-center">
                    <svg
                      className="w-4 h-4 mr-1"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Passwords match
                  </p>
                )}
            </div>

            <button
              type="submit"
              disabled={loading || !newPasswordValue || !confirmPasswordValue}
              className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed font-medium mb-3"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("email");
                resetPasswordForm();
              }}
              className="w-full px-4 py-2 border border-gray-300 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition font-medium"
            >
              Back
            </button>
          </form>
        )}

        {/* duplicated password form removed */}
      </AuthLayout>
    </>
  );
};

export default RecoverPassword;
