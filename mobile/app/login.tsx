import { Redirect } from "expo-router";

import { AuthScreen } from "../src/auth/AuthScreen";
import { usePactAuth } from "../src/auth/PactAuthProvider";

export default function LoginPage() {
  const { isLoading, isSignedIn } = usePactAuth();

  if (isLoading) {
    return null;
  }

  if (isSignedIn) {
    return <Redirect href="/(tabs)" />;
  }

  return <AuthScreen />;
}
