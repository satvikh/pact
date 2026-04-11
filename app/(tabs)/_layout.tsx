import { Tabs, useRouter, usePathname } from "expo-router";
import { View, Text, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OB, TYPO } from "../../src/theme/obsidian";

function FloatingTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  
  return (
    <View style={{
      position: "absolute", bottom: insets.bottom + 20, left: 24, right: 24,
      flexDirection: "row", backgroundColor: "rgba(8, 8, 8, 0.9)", 
      borderWidth: 1, borderColor: OB.borderBright, borderRadius: 32,
      paddingVertical: 6, paddingHorizontal: 6,
      shadowColor: "#000", shadowOpacity: 0.8, shadowRadius: 30, shadowOffset: { width: 0, height: 10 },
      ...(Platform.OS === 'web' ? { backdropFilter: "blur(16px)" } : {})
    }}>
      {state.routes.map((route: any, index: number) => {
        const { options } = descriptors[route.key];
        const label = options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
            ? options.title
            : route.name;

        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        return (
          <Pressable
            key={route.key} onPress={onPress}
            style={{ 
              flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 24,
              backgroundColor: isFocused ? OB.surfaceHover : "transparent",
            }}
          >
            <Text style={[TYPO.label, { 
              color: isFocused ? OB.textPrimary : OB.textMuted,
              fontWeight: isFocused ? "700" : "500", letterSpacing: 0.5
            }]}>{label}</Text>
            {isFocused && <View style={{ position: "absolute", bottom: 6, width: 16, height: 2, borderRadius: 1, backgroundColor: OB.accent }} />}
          </Pressable>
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
        sceneStyle: { backgroundColor: OB.bg }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "Create",
        }}
      />
    </Tabs>
  );
}
