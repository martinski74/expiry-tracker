import React, { useEffect, useState } from "react";
import { AppState } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import Purchases from "react-native-purchases";
import Constants from "expo-constants";
import { PremiumProvider } from "../src/hooks/usePremium";
import { I18nProvider, useI18n } from "../src/i18n/I18nProvider";
import { ThemeProvider, useTheme } from "../src/theme/ThemeProvider";
import { DbProvider, useDb } from "../src/db/DbProvider";
import { applyDefaultFontFamily, useAppFonts } from "../src/theme/fonts";
import { loadHapticsPreference } from "../src/preferences/hapticsPreference";
import {
  syncAllNotifications,
  type NotificationCopy
} from "../src/notifications/scheduler";

const API_KEY: string | undefined =
  Constants.expoConfig?.extra?.revenueCatApiKeyAndroid;

SplashScreen.preventAutoHideAsync().catch(() => {});

function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? "light" : "dark"} />;
}

function NotificationBootstrap() {
  const { ready } = useDb();
  const { t, locale } = useI18n();

  useEffect(() => {
    if (!ready) return;

    let isSynchronizing = false;

    const copy: NotificationCopy = {
      titleTemplate: t("form.notifTitleSoon"),
      bodyToday: t("form.notifBodyToday"),
      bodyTomorrow: t("form.notifBodyTomorrow"),
      bodyDays: t("form.notifBodyDays")
    };

    const synchronize = async () => {
      if (isSynchronizing) return;

      isSynchronizing = true;

      try {
        const result = await syncAllNotifications(copy);

        if (result.skippedCapacity > 0) {
          console.warn(
            `[Notif] ${result.skippedCapacity} reminders were not scheduled because of the iOS safety limit.`
          );
        }
      } catch (error) {
        console.error("[Notif] sync failed:", error);
      } finally {
        isSynchronizing = false;
      }
    };

    void synchronize();

    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void synchronize();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [ready, locale, t]);

  return null;
}

export default function RootLayout() {
  const fontsLoaded = useAppFonts();
  const [rcConfigured, setRcConfigured] = useState(false);

  useEffect(() => {
    if (API_KEY) {
      Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
      Purchases.configure({ apiKey: API_KEY });
    } else {
      console.warn(
        "[RevenueCat] API key не е зададен в app.json -> extra.revenueCatApiKeyAndroid"
      );
    }

    setRcConfigured(true);
  }, []);

  useEffect(() => {
    Notifications.setBadgeCountAsync(0).catch((error) => {
      console.warn("[Notif] badge reset failed:", error);
    });
  }, []);

  useEffect(() => {
    loadHapticsPreference();
  }, []);

  useEffect(() => {
    if (fontsLoaded) {
      applyDefaultFontFamily();
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  if (!fontsLoaded || !rcConfigured) {
    return null;
  }

  return (
    <PremiumProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <ThemeProvider>
            <I18nProvider>
              <DbProvider>
                <NotificationBootstrap />

                <ThemedStatusBar />

                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen
                    name="document/new"
                    options={{ presentation: "modal", headerShown: true }}
                  />
                  <Stack.Screen
                    name="document/[id]"
                    options={{ headerShown: true }}
                  />
                  <Stack.Screen
                    name="category/new"
                    options={{ presentation: "modal", headerShown: true }}
                  />
                  <Stack.Screen
                    name="premium"
                    options={{
                      presentation: "transparentModal",
                      animation: "fade_from_bottom",
                      headerShown: false,
                      contentStyle: {
                        backgroundColor: "transparent"
                      }
                    }}
                  />
                </Stack>
              </DbProvider>
            </I18nProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </PremiumProvider>
  );
}
