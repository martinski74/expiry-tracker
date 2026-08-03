import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  Alert,
  Linking,
  ActivityIndicator
} from "react-native";
import { Stack, useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../src/theme/ThemeProvider";
import { useI18n } from "../../src/i18n/I18nProvider";
import { spacing, fontSize, radius } from "../../src/theme/colors";
import { getAllCategories, Category } from "../../src/db/categories";
import { addDocument } from "../../src/db/documents";
import { PhotoPicker } from "../../src/components/PhotoPicker";
import { DateField } from "../../src/components/DateField";
import {
  ensurePermission,
  scheduleForDocument
} from "../../src/notifications/scheduler";
import { STORAGE_KEYS, useStoredValue } from "../../src/hooks/useStoredValue";
import { triggerHaptic } from "../../src/utils/haptics";
import { formatExpiryDate } from "../../src/utils/urgency";
import { usePremium } from "../../src/hooks/usePremium";
import { getAllDocuments } from "../../src/db/documents";
import { FREE_PLAN_LIMITS } from "../../src/config/limits";

const DEFAULT_REMINDERS = [30, 7, 1];
const REMINDER_OPTIONS: Array<{ days: number; key: string }> = [
  { days: 30, key: "30" },
  { days: 14, key: "14" },
  { days: 7, key: "7" },
  { days: 1, key: "1" },
  { days: 0, key: "0" }
];

const PREDEFINED_KEYS = ["documents", "insurance", "warranties", "other"];

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function NewDocumentScreen() {
  const { colors } = useTheme();
  const { t, locale } = useI18n();
  const router = useRouter();
  const { isPremium } = usePremium();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ categoryId?: string }>();

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(
    params.categoryId ? Number(params.categoryId) : null
  );
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const [notes, setNotes] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [storedDefaults, , defaultsReady] = useStoredValue<number[]>(
    STORAGE_KEYS.defaultReminders,
    DEFAULT_REMINDERS
  );
  const [reminderDays, setReminderDays] = useState<number[]>(DEFAULT_REMINDERS);
  const [reminderInitialised, setReminderInitialised] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [errors, setErrors] = useState<{ title?: string; expiry?: string }>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      setCategoriesLoading(true);
      const rows = await getAllCategories();
      setCategories(rows);
      setCategoriesLoading(false);
    })();
  }, []);

  // Initialise reminder defaults from Settings the first time storedDefaults loads.
  useEffect(() => {
    if (!reminderInitialised && defaultsReady) {
      setReminderDays(storedDefaults);
      setReminderInitialised(true);
    }
  }, [storedDefaults, defaultsReady, reminderInitialised]);

  const labelForCategory = (c: Category) =>
    c.is_predefined && PREDEFINED_KEYS.includes(c.name)
      ? t(`categories.predefined.${c.name}`)
      : c.name;

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!title.trim()) next.title = t("form.titleRequired");
    if (!expiryDate) next.expiry = t("form.expiryRequired");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || saving) return;
    setSaving(true);
    try {
      const documentCount = (await getAllDocuments()).length;
      if (!isPremium && documentCount >= FREE_PLAN_LIMITS.documents) {
        setSaving(false);
        Alert.alert(
          t("premium.limitReachedTitle"),
          t("premium.limitReachedMessage"),
          [
            { text: t("common.cancel"), style: "cancel" },
            {
              text: t("common.goPremium"),
              onPress: () => router.push({ pathname: "/premium" })
            }
          ]
        );
        return; // Спираме записа!
      }
      const newId = await addDocument({
        title: title.trim(),
        category_id: categoryId,
        expiry_date: toISODate(expiryDate!),
        notes: notes.trim() || null,
        image_uri: imageUri,
        notify_days_before: reminderDays
      });

      if (reminderDays.length > 0) {
        const permission = await ensurePermission();

        if (!permission.granted) {
          triggerHaptic("success");
          setSaving(false);

          Alert.alert(
            t("form.notifPermissionDeniedTitle"),
            t("form.notifPermissionMessage"),
            [
              {
                text: t("common.ok"),
                style: "cancel",
                onPress: () => router.back()
              },
              {
                text: t("form.openSettings"),
                onPress: () => {
                  router.back();

                  void Linking.openSettings().catch((error) => {
                    console.warn("[Notif] opening settings failed:", error);
                  });
                }
              }
            ],
            { cancelable: false }
          );

          return;
        }

        await scheduleForDocument({
          docId: newId,
          title: title.trim(),
          expiryISO: toISODate(expiryDate!),
          reminderDays,
          notifTitleTemplate: t("form.notifTitleSoon"),
          bodyTemplates: {
            today: t("form.notifBodyToday"),
            tomorrow: t("form.notifBodyTomorrow"),
            daysTemplate: t("form.notifBodyDays")
          }
        });
      }

      triggerHaptic("success");
      router.back();
    } catch (e) {
      console.error("[Save] failed:", e);
      triggerHaptic("error");
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: colors.surface }]}
      testID="new-doc-screen"
    >
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: t("form.newTitle"),
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.onSurface,
          headerTitleStyle: { fontWeight: "800", fontSize: fontSize.lg }
        }}
      />

      <ScrollView
        contentContainerStyle={{
          padding: spacing.xl,
          paddingBottom: insets.bottom + 120
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <Field
          label={t("form.fieldTitle")}
          error={errors.title}
          colors={colors}
        >
          <TextInput
            testID="field-title"
            value={title}
            onChangeText={(v) => {
              setTitle(v);
              if (errors.title) setErrors((e) => ({ ...e, title: undefined }));
            }}
            placeholder={t("form.fieldTitlePlaceholder")}
            placeholderTextColor={colors.onSurfaceTertiary}
            style={[
              styles.input,
              {
                color: colors.onSurface,
                backgroundColor: colors.surfaceSecondary,
                borderColor: errors.title ? colors.error : colors.border
              }
            ]}
          />
        </Field>

        {/* Category */}
        <Field label={t("form.fieldCategory")} colors={colors}>
          {categoriesLoading ? (
            <View style={styles.categoriesLoading}>
              <ActivityIndicator size="small" color={colors.brandPrimary} />
              <Text
                style={[
                  styles.categoriesLoadingText,
                  { color: colors.onSurfaceTertiary }
                ]}
              >
                {t("common.loading")}
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm, paddingVertical: 2 }}
            >
              <CatChip
                label={t("form.noCategory")}
                active={categoryId === null}
                onPress={() => setCategoryId(null)}
                colors={colors}
                icon="remove-outline"
                tint={colors.onSurfaceTertiary}
                testID="cat-chip-none"
              />
              {categories.map((c) => (
                <CatChip
                  key={c.id}
                  label={labelForCategory(c)}
                  active={categoryId === c.id}
                  onPress={() => setCategoryId(c.id)}
                  colors={colors}
                  icon={c.icon as any}
                  tint={c.color}
                  testID={`cat-chip-${c.id}`}
                />
              ))}
            </ScrollView>
          )}
        </Field>

        {/* Expiry date */}
        <Field
          label={t("form.fieldExpiryDate")}
          error={errors.expiry}
          colors={colors}
        >
          <DateField
            value={expiryDate}
            onChange={(d) => {
              setExpiryDate(d);
              if (d && errors.expiry)
                setErrors((e) => ({ ...e, expiry: undefined }));
            }}
            placeholder={t("form.pickDate")}
            locale={locale}
            error={!!errors.expiry}
            clearLabel={t("form.clear")}
            testID="field-expiry"
          />
        </Field>

        {/* Notes */}
        <Field label={t("form.fieldNotes")} colors={colors}>
          <TextInput
            testID="field-notes"
            value={notes}
            onChangeText={setNotes}
            placeholder={t("form.fieldNotesPlaceholder")}
            placeholderTextColor={colors.onSurfaceTertiary}
            multiline
            numberOfLines={4}
            style={[
              styles.input,
              styles.textArea,
              {
                color: colors.onSurface,
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border
              }
            ]}
          />
        </Field>

        {/* Photo */}
        <Field label={t("form.fieldPhoto")} colors={colors}>
          <PhotoPicker value={imageUri} onChange={setImageUri} />
        </Field>

        {/* Reminders */}
        <Field label={t("form.fieldReminders")} colors={colors}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm, paddingVertical: 2 }}
          >
            {REMINDER_OPTIONS.map((opt) => {
              const active = reminderDays.includes(opt.days);
              return (
                <Pressable
                  key={opt.key}
                  testID={`reminder-${opt.days}`}
                  onPress={() => {
                    triggerHaptic("selection");
                    setReminderDays((curr) =>
                      curr.includes(opt.days)
                        ? curr.filter((d) => d !== opt.days)
                        : [...curr, opt.days].sort((a, b) => b - a)
                    );
                  }}
                  style={({ pressed }) => [
                    styles.catChip,
                    {
                      backgroundColor: active
                        ? colors.brandPrimary
                        : colors.surfaceSecondary,
                      borderColor: active ? colors.brandPrimary : colors.border,
                      opacity: pressed ? 0.85 : 1
                    }
                  ]}
                >
                  <Ionicons
                    name={active ? "checkmark-circle" : "notifications-outline"}
                    size={16}
                    color={
                      active ? colors.onBrandPrimary : colors.onSurfaceTertiary
                    }
                  />
                  <Text
                    style={{
                      color: active ? colors.onBrandPrimary : colors.onSurface,
                      fontWeight: "700",
                      fontSize: fontSize.sm
                    }}
                  >
                    {t(`form.reminderDays_${opt.key}`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Text
            style={{
              color: colors.onSurfaceTertiary,
              fontSize: 12,
              marginTop: spacing.sm,
              fontWeight: "500"
            }}
          >
            {t("form.reminderHint")}
          </Text>
        </Field>
      </ScrollView>

      {/* Sticky save bar */}
      <View
        style={[
          styles.saveBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + spacing.md
          }
        ]}
      >
        <Pressable
          testID="save-btn"
          disabled={saving}
          onPress={handleSave}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: colors.brandPrimary,
              opacity: pressed || saving ? 0.85 : 1
            }
          ]}
        >
          <Ionicons name="checkmark" size={20} color={colors.onBrandPrimary} />
          <Text style={[styles.saveTxt, { color: colors.onBrandPrimary }]}>
            {t("common.save")}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  error,
  colors,
  children
}: {
  label: string;
  error?: string;
  colors: any;
  children: React.ReactNode;
}) {
  return (
    <View style={{ marginBottom: spacing.xl }}>
      <Text style={[styles.fieldLabel, { color: colors.onSurfaceSecondary }]}>
        {label}
      </Text>
      {children}
      {error ? (
        <Text style={[styles.fieldError, { color: colors.error }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function CatChip({
  label,
  active,
  onPress,
  colors,
  icon,
  tint,
  testID
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  colors: any;
  icon: any;
  tint: string;
  testID: string;
}) {
  const handlePress = () => {
    triggerHaptic("selection");
    onPress();
  };
  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.catChip,
        {
          backgroundColor: active
            ? colors.brandPrimary
            : colors.surfaceSecondary,
          borderColor: active ? colors.brandPrimary : colors.border,
          opacity: pressed ? 0.85 : 1
        }
      ]}
    >
      <Ionicons
        name={icon}
        size={16}
        color={active ? colors.onBrandPrimary : tint}
      />
      <Text
        style={{
          color: active ? colors.onBrandPrimary : colors.onSurface,
          fontWeight: "700",
          fontSize: fontSize.sm
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fieldLabel: {
    fontSize: fontSize.sm,
    fontWeight: "700",
    marginBottom: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  fieldError: {
    fontSize: fontSize.sm,
    fontWeight: "600",
    marginTop: spacing.xs
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: fontSize.base
  },
  textArea: {
    minHeight: 96,
    textAlignVertical: "top"
  },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    minHeight: 38
  },
  categoriesLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm
  },
  categoriesLoadingText: {
    fontSize: fontSize.sm,
    fontWeight: "600"
  },
  clearBtn: {
    paddingHorizontal: spacing.md,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center"
  },
  saveBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2
  },
  saveTxt: { fontSize: fontSize.lg, fontWeight: "800" }
});
