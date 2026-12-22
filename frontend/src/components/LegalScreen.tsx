import React from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import { spacing, fontSize, radius } from "../theme/colors";
import { fontFamilyForWeight } from "../theme/fonts";
import { triggerHaptic } from "../utils/haptics";

export interface LegalSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

interface LegalScreenProps {
  title: string;
  lastUpdated: string;
  icon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
  accentBgColor: string;
  sections: LegalSection[];
  backAccessibilityLabel: string;
  footerLink?: {
    title: string;
    subtitle?: string;
    onPress: () => void;
    testID?: string;
  };
  testID?: string;
}

export function LegalScreen({
  title,
  lastUpdated,
  icon,
  accentColor,
  accentBgColor,
  sections,
  backAccessibilityLabel,
  footerLink,
  testID
}: LegalScreenProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    triggerHaptic("selection");
    router.back();
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, paddingTop: insets.top }
      ]}
      testID={testID}
    >
      <View
        style={[
          styles.header,
          {
            borderBottomColor: colors.divider
          }
        ]}
      >
        <Pressable
          testID="legal-back-btn"
          accessibilityRole="button"
          accessibilityLabel={backAccessibilityLabel}
          onPress={handleBack}
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: colors.surfaceTertiary,
              opacity: pressed ? 0.75 : 1
            }
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.onSurface} />
        </Pressable>

        <View style={[styles.iconBadge, { backgroundColor: accentBgColor }]}>
          <Ionicons name={icon} size={18} color={accentColor} />
        </View>

        <Text
          style={[styles.headerTitle, { color: colors.onSurface }]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.xl,
          paddingBottom: insets.bottom + spacing["2xl"]
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.updated, { color: colors.onSurfaceTertiary }]}>
          {lastUpdated}
        </Text>

        {sections.map((section, idx) => (
          <View key={idx} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
              {section.title}
            </Text>

            {section.paragraphs?.map((paragraph, pIdx) => (
              <Text
                key={pIdx}
                style={[styles.paragraph, { color: colors.onSurfaceSecondary }]}
              >
                {paragraph}
              </Text>
            ))}

            {section.bullets?.map((bullet, bIdx) => (
              <View key={bIdx} style={styles.bulletRow}>
                <View
                  style={[styles.bulletDot, { backgroundColor: accentColor }]}
                />
                <Text
                  style={[
                    styles.bulletText,
                    { color: colors.onSurfaceSecondary }
                  ]}
                >
                  {bullet}
                </Text>
              </View>
            ))}
          </View>
        ))}

        {footerLink && (
          <Pressable
            testID={footerLink.testID}
            onPress={() => {
              triggerHaptic("selection");
              footerLink.onPress();
            }}
            style={({ pressed }) => [
              styles.linkCard,
              {
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1
              }
            ]}
          >
            <View style={styles.linkCardLeft}>
              <View
                style={[
                  styles.linkIconWrap,
                  { backgroundColor: colors.brandTertiary }
                ]}
              >
                <Ionicons
                  name="document-text-outline"
                  size={20}
                  color={colors.brandPrimary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.linkCardTitle, { color: colors.brandPrimary }]}
                >
                  {footerLink.title}
                </Text>
                {footerLink.subtitle ? (
                  <Text
                    style={[
                      styles.linkCardSubtitle,
                      { color: colors.onSurfaceTertiary }
                    ]}
                  >
                    {footerLink.subtitle}
                  </Text>
                ) : null}
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.brandPrimary}
            />
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.md
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center"
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center"
  },
  headerTitle: {
    flex: 1,
    fontSize: fontSize.xl,
    fontWeight: "800",
    fontFamily: fontFamilyForWeight("800"),
    letterSpacing: -0.3
  },
  updated: {
    fontSize: fontSize.sm,
    fontWeight: "500",
    marginBottom: spacing.xl
  },
  section: {
    marginBottom: spacing.xl
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: "800",
    fontFamily: fontFamilyForWeight("800"),
    marginBottom: spacing.sm
  },
  paragraph: {
    fontSize: fontSize.base,
    lineHeight: 24,
    fontWeight: "400",
    marginBottom: spacing.sm
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: spacing.xs,
    paddingLeft: spacing.xs
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
    marginTop: 9,
    marginRight: spacing.md
  },
  bulletText: {
    flex: 1,
    fontSize: fontSize.base,
    lineHeight: 23
  },
  linkCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    marginTop: spacing.xs
  },
  linkCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: spacing.md,
    gap: spacing.md
  },
  linkIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center"
  },
  linkCardTitle: {
    fontSize: fontSize.base,
    fontWeight: "700",
    fontFamily: fontFamilyForWeight("700")
  },
  linkCardSubtitle: {
    fontSize: fontSize.sm,
    fontWeight: "500",
    marginTop: 2
  }
});
