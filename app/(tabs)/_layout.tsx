import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useMemo } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "@/styles/tabs-layout.styles";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

function TabIcon({ name, focused }: { name: IoniconsName; focused: boolean }) {
  return (
    <View style={styles.tabIconContainer}>
      <Ionicons
        name={name}
        size={24}
        color={focused ? Colors.primary : Colors.text.light}
      />
      {focused && <View style={styles.activeIndicator} />}
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  const tabBarStyle = useMemo(() => {
    if (Platform.OS === "ios") {
      return [styles.tabBar, styles.tabBarIOS];
    }

    return [
      styles.tabBar,
      {
        height: 64 + insets.bottom,
        paddingBottom: 8 + insets.bottom,
      },
    ];
  }, [insets.bottom]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.text.light,
        tabBarShowLabel: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "home" : "home-outline"}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: "Transactions",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "receipt" : "receipt-outline"}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="addIncome"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="addExpense"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="analysis"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="budget"
        options={{
          title: "Budget",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "pie-chart" : "pie-chart-outline"}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="savings"
        options={{
          title: "Savings",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "trending-up" : "trending-up-outline"}
              focused={focused}
            />
          ),
        }}
      />
    </Tabs>
  );
}

