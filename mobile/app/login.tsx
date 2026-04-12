import { useMemo } from "react";
import { useLocalSearchParams } from "expo-router";

import { AuthScreen } from "../src/auth/AuthScreen";

export default function LoginPage() {
  const params = useLocalSearchParams<{ error?: string; error_description?: string }>();

  const authError = useMemo(() => {
    if (!params.error && !params.error_description) {
      return null;
    }

    const description = params.error_description
      ? decodeURIComponent(params.error_description)
      : "Authentication failed.";

    return {
      title: params.error === "access_denied" ? "Auth0 rejected sign-in" : "Authentication failed",
      body: description,
    };
  }, [params.error, params.error_description]);

  return <AuthScreen authError={authError} />;
}
