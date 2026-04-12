import { useRef } from "react";
import { Tabs } from "expo-router";
import {
  View,
  Text,
  Pressable,
  Animated,
  Dimensions,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OB, FONT_MONO, FONT_DISPLAY } from "../../src/theme/obsidian";

const { width: SCREEN_W } = Dimensions.get("window");

// Reusable bouncy wrapper for each nav element
function NavPress({
  onPress,
  children,
  style,
}: {
  onPress: () => void;
  children: React.ReactNode;
  style?: any;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() =>
        Animated.spring(scale, {
          toValue: 0.9,
          useNativeDriver: true,
          speed: 50,
        }).start()
      }
      onPressOut={() =>
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 26,
          bounciness: 10,
        }).start()
      }
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

function FloatingTabBar({ state, navigation }: any) {
  const insets = useSafeAreaInsets();

  // Two side pills + 84px center zone (68px button + 8px gap each side)
  const OUTER_PAD = 20;
  const CENTER_ZONE = 84;
  const pillW = (SCREEN_W - OUTER_PAD * 2 - CENTER_ZONE) / 2;

  const isHome = state.index === 0;
  const isCreate = state.index === 1;
  const isSettings = state.index === 2;

  const navigate = (index: number) => {
    const route = state.routes[index];
    const event = navigation.emit({
      type: "tabPress",
      target: route.key,
      canPreventDefault: true,
    });
    if (state.index !== index && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  };

  const PILL_STYLE = {
    borderRadius: 20,
    paddingVertical: 15,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    shadowColor: "#000",
    shadowOpacity: 0.85,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
  };

  return (
    <View
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        paddingBottom: insets.bottom + 14,
        paddingTop: 14,
        paddingHorizontal: OUTER_PAD,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        // No background — the two pills are their own islands
      }}
      pointerEvents="box-none"
    >
      {/* ── HOME pill ── */}
      <NavPress onPress={() => navigate(0)}>
        <View
          style={[
            PILL_STYLE,
            {
              width: pillW,
              backgroundColor: isHome
                ? OB.surfaceHover
                : "rgba(6, 6, 6, 0.96)",
              borderWidth: 1,
              borderColor: isHome ? OB.borderBright : OB.border,
            },
          ]}
        >
          <Text
            style={{
              fontFamily: FONT_MONO,
              fontSize: 10,
              fontWeight: "700",
              color: isHome ? OB.textPrimary : OB.textMuted,
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            HOME
          </Text>
          {isHome && (
            <View
              style={{
                position: "absolute",
                bottom: 8,
                width: 20,
                height: 2,
                borderRadius: 1,
                backgroundColor: OB.accent,
              }}
            />
          )}
        </View>
      </NavPress>

      {/* ── CREATE button — elevated above the bar ── */}
      <NavPress onPress={() => navigate(1)}>
        <View
          style={{
            width: 68,
            height: 68,
            borderRadius: 34,
            backgroundColor: isCreate ? OB.accent : OB.surfaceHover,
            borderWidth: 1.5,
            borderColor: isCreate ? OB.accent : OB.borderBright,
            alignItems: "center",
            justifyContent: "center",
            marginTop: -36,
            shadowColor: OB.accent,
            shadowOpacity: isCreate ? 0.9 : 0.3,
            shadowRadius: isCreate ? 36 : 16,
            shadowOffset: { width: 0, height: -8 },
          }}
        >
          <Text
            style={{
              color: isCreate ? "#02140B" : OB.textPrimary,
              fontSize: 32,
              lineHeight: 34,
              fontWeight: "200",
              marginTop: -2,
            }}
          >
            +
          </Text>
        </View>
      </NavPress>

      {/* ── SETTINGS pill ── */}
      <NavPress onPress={() => navigate(2)}>
        <View
          style={[
            PILL_STYLE,
            {
              width: pillW,
              backgroundColor: isSettings
                ? OB.surfaceHover
                : "rgba(6, 6, 6, 0.96)",
              borderWidth: 1,
              borderColor: isSettings ? OB.borderBright : OB.border,
            },
          ]}
        >
          <Text
            style={{
              fontFamily: FONT_MONO,
              fontSize: 10,
              fontWeight: "700",
              color: isSettings ? OB.textPrimary : OB.textMuted,
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            SETTINGS
          </Text>
          {isSettings && (
            <View
              style={{
                position: "absolute",
                bottom: 8,
                width: 28,
                height: 2,
                borderRadius: 1,
                backgroundColor: OB.accent,
              }}
            />
          )}
        </View>
      </NavPress>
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
