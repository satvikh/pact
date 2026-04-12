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
      typeof redirectTo === "string" && redirectTo.startsWith("/") ? redirectTo : "/(tabs)";
    return <Redirect href={nextHref} />;
  }

  return <AuthScreen />;
}
