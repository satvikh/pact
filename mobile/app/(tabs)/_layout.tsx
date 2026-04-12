import { useRef } from "react";
import { Tabs } from "expo-router";
import { View, Text, Pressable, Platform, Animated } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OB, FONT_MONO } from "../../src/theme/obsidian";

function TabButton({
  route,
  isFocused,
  onPress,
}: {
  route: any;
  isFocused: boolean;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.88,
      useNativeDriver: true,
      speed: 50,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 9,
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
            width: 54,
            height: 54,
            borderRadius: 27,
            backgroundColor: isFocused ? OB.accent : OB.surfaceHover,
            borderWidth: 1,
            borderColor: isFocused ? OB.accent : OB.borderBright,
            alignItems: "center",
            justifyContent: "center",
            marginTop: -20,
            shadowColor: OB.accent,
            shadowOpacity: isFocused ? 0.7 : 0.18,
            shadowRadius: isFocused ? 24 : 10,
            shadowOffset: { width: 0, height: 4 },
            transform: [{ scale }],
          }}
        >
          <Text
            style={{
              color: isFocused ? "#02140B" : OB.textPrimary,
              fontSize: 26,
              lineHeight: 28,
              fontWeight: "400",
              marginTop: -1,
            }}
          >
            +
          </Text>
        </Animated.View>
      </Pressable>
    );
  }

  const tabLabel = route.name === "index" ? "HOME" : route.name.toUpperCase();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 14,
        borderRadius: 24,
        backgroundColor: isFocused ? OB.surfaceHover : "transparent",
      }}
    >
      <Animated.View
        style={{ alignItems: "center", transform: [{ scale }] }}
      >
        <Text
          style={{
            fontFamily: FONT_MONO,
            fontSize: 11,
            fontWeight: isFocused ? "700" : "500",
            color: isFocused ? OB.textPrimary : OB.textMuted,
            letterSpacing: 1.4,
            textTransform: "uppercase",
          }}
        >
          {tabLabel}
        </Text>
        {isFocused && (
          <View
            style={{
              position: "absolute",
              bottom: -9,
              width: 20,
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

function FloatingTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        position: "absolute",
        bottom: insets.bottom + 16,
        left: 20,
        right: 20,
        flexDirection: "row",
        backgroundColor: "rgba(8, 8, 8, 0.96)",
        borderWidth: 1,
        borderColor: OB.borderBright,
        borderRadius: 34,
        paddingVertical: 6,
        paddingHorizontal: 6,
        shadowColor: "#000",
        shadowOpacity: 0.9,
        shadowRadius: 40,
        shadowOffset: { width: 0, height: 14 },
        ...(Platform.OS === "web" ? { backdropFilter: "blur(20px)" } : {}),
      }}
    >
      {state.routes.map((route: any, index: number) => {
        const isFocused = state.index === index;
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
      <Tabs.Screen
        name="create"
        options={{ title: "Create", tabBarLabel: "Create" }}
      />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
