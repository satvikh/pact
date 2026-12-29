import { Redirect, useLocalSearchParams } from "expo-router";

import { AuthScreen } from "../src/auth/AuthScreen";
import { usePactAuth } from "../src/auth/PactAuthProvider";

export default function LoginPage() {
  const { redirectTo } = useLocalSearchParams<{ redirectTo?: string }>();
  const { isLoading, isSignedIn } = usePactAuth();

  if (isLoading) {
    return null;
  }

  if (isSignedIn) {
    const nextHref =
      typeof redirectTo === "string" && /^\/invite\/PACT-[A-Z0-9]{12}$/.test(redirectTo) ? redirectTo : "/(tabs)";
    return <Redirect href={nextHref} />;
  }

  return <AuthScreen />;
}
