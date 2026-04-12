import { useRef } from "react";
import { Tabs } from "expo-router";
import { View, Text, Pressable, Platform, Animated } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OB, FONT_MONO } from "../../src/theme/obsidian";

function TabButton({
  route,
  label,
  isFocused,
  onPress,
}: {
  route: any;
  label: string;
  isFocused: boolean;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.86,
      useNativeDriver: true,
      speed: 50,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 26,
      bounciness: 10,
    }).start();
  };

  if (route.name === "create") {
    return (
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
      >
        <Animated.View
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: isFocused ? OB.accent : OB.surfaceHover,
            borderWidth: 1,
            borderColor: isFocused ? OB.accent : OB.borderBright,
            alignItems: "center",
            justifyContent: "center",
            marginTop: -22,
            shadowColor: OB.accent,
            shadowOpacity: isFocused ? 0.8 : 0.2,
            shadowRadius: isFocused ? 28 : 10,
            shadowOffset: { width: 0, height: 4 },
            transform: [{ scale }],
          }}
        >
          <Text
            style={{
              color: isFocused ? "#02140B" : OB.textPrimary,
              fontSize: 28,
              lineHeight: 30,
              fontWeight: "300",
              marginTop: -1,
            }}
          >
            +
          </Text>
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 15,
        borderRadius: 26,
        backgroundColor: isFocused ? OB.surfaceHover : "transparent",
      }}
    >
      <Animated.View
        style={{ alignItems: "center", transform: [{ scale }] }}
      >
        <Text
          style={{
            fontFamily: FONT_MONO,
            fontSize: 12,
            fontWeight: isFocused ? "700" : "500",
            color: isFocused ? OB.textPrimary : OB.textSecondary,
            letterSpacing: 1.4,
            textTransform: "uppercase",
          }}
        >
          {label}
        </Text>
        {isFocused && (
          <View
            style={{
              position: "absolute",
              bottom: -10,
              width: 24,
              height: 2,
              borderRadius: 1,
              backgroundColor: OB.accent,
            }}
          />
        )}
      </Animated.View>
    </Pressable>
  );
}

const TAB_LABELS: Record<string, string> = {
  index: "HOME",
  create: "CREATE",
  profile: "SETTINGS",
};

function FloatingTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        position: "absolute",
        bottom: insets.bottom + 16,
        left: 16,
        right: 16,
        flexDirection: "row",
        backgroundColor: "rgba(8, 8, 8, 0.97)",
        borderWidth: 1,
        borderColor: OB.borderBright,
        borderRadius: 36,
        paddingVertical: 6,
        paddingHorizontal: 6,
        shadowColor: "#000",
        shadowOpacity: 0.95,
        shadowRadius: 50,
        shadowOffset: { width: 0, height: 16 },
        ...(Platform.OS === "web" ? { backdropFilter: "blur(24px)" } : {}),
      }}
    >
      {state.routes.map((route: any, index: number) => {
        const isFocused = state.index === index;
        const label = TAB_LABELS[route.name] ?? route.name.toUpperCase();

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        return (
          <TabButton
            key={route.key}
            route={route}
            label={label}
            isFocused={isFocused}
            onPress={onPress}
          />
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: OB.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="create" options={{ title: "Create" }} />
      <Tabs.Screen name="profile" options={{ title: "Settings" }} />
    </Tabs>
  );
}
