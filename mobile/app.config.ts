const auth0Domain = process.env.EXPO_PUBLIC_AUTH0_DOMAIN ?? "example.us.auth0.com";
const auth0Scheme = "pact";

export default () => ({
  expo: {
    name: "Pact",
    slug: "pact-app",
    version: "1.0.0",
    orientation: "portrait",
    scheme: auth0Scheme,
    icon: "./assets/icon.png",
    userInterfaceStyle: "dark",
    backgroundColor: "#000000",
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#000000",
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.pact.app",
    },
    android: {
      package: "com.pact.app",
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#000000",
      },
    },
    web: {
      favicon: "./assets/favicon.png",
      bundler: "metro",
    },
    plugins: [
      "expo-router",
      [
        "react-native-auth0",
        {
          domain: auth0Domain,
          customScheme: auth0Scheme,
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      auth0Domain,
      auth0Scheme,
      auth0ClientId: process.env.EXPO_PUBLIC_AUTH0_CLIENT_ID ?? "",
      auth0Audience: process.env.EXPO_PUBLIC_AUTH0_AUDIENCE ?? "",
      apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:5001",
    },
  },
});
