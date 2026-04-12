import { Redirect } from "expo-router";

import { usePactAuth } from "../src/auth/PactAuthProvider";

export default function RootIndexPage() {
  const { isLoading, isSignedIn } = usePactAuth();

  if (isLoading) {
    return null;
  }

  return <Redirect href={isSignedIn ? "/(tabs)" : "/login"} />;
}
