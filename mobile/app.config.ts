export default () => ({
  expo: {
    name: "Pact",
    slug: "pact-app",
    version: "1.0.0",
    orientation: "portrait",
    scheme: "pact",
    userInterfaceStyle: "dark",
    backgroundColor: "#000000",
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.pact.app",
    },
    android: {
      package: "com.pact.app",
    },
    web: {
      bundler: "metro",
      output: "single",
    },
    plugins: ["expo-router"],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
      supabaseAnonKey:
        process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "",
      supabaseKey:
        process.env.EXPO_PUBLIC_SUPABASE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
      apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:5001",
    },
  },
});
