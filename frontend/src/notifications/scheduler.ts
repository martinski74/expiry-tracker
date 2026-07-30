import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { getAllDocuments, parseNotifyDays } from "../db/documents";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true
  })
});

const ID_PREFIX = "expirytracker:doc";
const IOS_PENDING_NOTIFICATION_LIMIT = 60;

export type NotificationCopy = {
  titleTemplate: string;
  bodyToday: string;
  bodyTomorrow: string;
  bodyDays: string;
};

export type NotificationSyncResult = {
  scheduled: number;
  cancelled: number;
  skippedPast: number;
  skippedInvalidDate: number;
  skippedCapacity: number;
  skippedPermission: boolean;
};

type ScheduleInput = {
  docId: number;
  title: string;
  expiryISO: string;
  reminderDays: number[];
  notifTitleTemplate: string;
  bodyTemplates: {
    today: string;
    tomorrow: string;
    daysTemplate: string;
  };
};

type NotificationCandidate = {
  identifier: string;
  docId: number;
  title: string;
  days: number;
  fireAt: Date;
};

function buildIdentifier(docId: number, days: number): string {
  return `${ID_PREFIX}:${docId}:${days}`;
}

function isPermissionGranted(
  settings: Notifications.NotificationPermissionsStatus
): boolean {
  if (Platform.OS !== "ios") {
    return settings.granted;
  }

  const iosStatus = settings.ios?.status;

  return (
    iosStatus === Notifications.IosAuthorizationStatus.AUTHORIZED ||
    iosStatus === Notifications.IosAuthorizationStatus.PROVISIONAL ||
    iosStatus === Notifications.IosAuthorizationStatus.EPHEMERAL
  );
}

function createExpiryDateAtEight(expiryISO: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(expiryISO);

  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(year, month - 1, day, 8, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function createBody(days: number, copy: NotificationCopy): string {
  if (days === 0) return copy.bodyToday;
  if (days === 1) return copy.bodyTomorrow;

  return copy.bodyDays.replace("{n}", String(days));
}

function getCandidatesForDocument(
  docId: number,
  title: string,
  expiryISO: string,
  reminderDays: number[],
  now: Date
): {
  candidates: NotificationCandidate[];
  skippedPast: number;
  skippedInvalidDate: number;
} {
  const expiryAtEight = createExpiryDateAtEight(expiryISO);

  if (!expiryAtEight) {
    return {
      candidates: [],
      skippedPast: 0,
      skippedInvalidDate: 1
    };
  }

  const uniqueDays = [...new Set(reminderDays)]
    .filter((days) => Number.isInteger(days) && days >= 0)
    .sort((a, b) => b - a);

  const candidates: NotificationCandidate[] = [];
  let skippedPast = 0;

  for (const days of uniqueDays) {
    const fireAt = new Date(expiryAtEight);
    fireAt.setDate(fireAt.getDate() - days);

    // Не изпращаме пропуснати напомняния със закъснение.
    if (fireAt.getTime() <= now.getTime()) {
      skippedPast += 1;
      continue;
    }

    candidates.push({
      identifier: buildIdentifier(docId, days),
      docId,
      title,
      days,
      fireAt
    });
  }

  return {
    candidates,
    skippedPast,
    skippedInvalidDate: 0
  };
}

async function configureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync("default", {
    name: "Expiry reminders",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    showBadge: true
  });
}

export async function getNotificationPermission(): Promise<{
  granted: boolean;
  canAskAgain: boolean;
}> {
  if (Platform.OS === "web") {
    return { granted: false, canAskAgain: false };
  }

  const settings = await Notifications.getPermissionsAsync();

  return {
    granted: isPermissionGranted(settings),
    canAskAgain: settings.canAskAgain ?? false
  };
}

/**
 * Извиква се само след действие на потребителя, например при запазване
 * на документ с активни напомняния.
 */
export async function ensurePermission(): Promise<{
  granted: boolean;
  canAskAgain: boolean;
}> {
  if (Platform.OS === "web") {
    return { granted: false, canAskAgain: false };
  }

  // На Android 13+ каналът трябва да съществува преди permission prompt-а.
  await configureAndroidChannel();

  const current = await Notifications.getPermissionsAsync();

  if (isPermissionGranted(current)) {
    return {
      granted: true,
      canAskAgain: current.canAskAgain ?? true
    };
  }

  if (!current.canAskAgain) {
    return {
      granted: false,
      canAskAgain: false
    };
  }

  const requested = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true
    }
  });

  return {
    granted: isPermissionGranted(requested),
    canAskAgain: requested.canAskAgain ?? false
  };
}

async function cancelAllAppNotifications(): Promise<number> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  const appNotifications = scheduled.filter((notification) =>
    notification.identifier.startsWith(`${ID_PREFIX}:`)
  );

  await Promise.all(
    appNotifications.map((notification) =>
      Notifications.cancelScheduledNotificationAsync(notification.identifier)
    )
  );

  return appNotifications.length;
}

/**
 * Единствената функция, която планира всички нотификации.
 * Не иска разрешение сама — при отказ просто връща skippedPermission: true.
 */
export async function syncAllNotifications(
  copy: NotificationCopy
): Promise<NotificationSyncResult> {
  const result: NotificationSyncResult = {
    scheduled: 0,
    cancelled: 0,
    skippedPast: 0,
    skippedInvalidDate: 0,
    skippedCapacity: 0,
    skippedPermission: false
  };

  if (Platform.OS === "web") {
    result.skippedPermission = true;
    return result;
  }

  await configureAndroidChannel();

  const permission = await getNotificationPermission();

  if (!permission.granted) {
    result.skippedPermission = true;
    return result;
  }

  const documents = await getAllDocuments();
  const now = new Date();

  const candidates: NotificationCandidate[] = [];

  for (const document of documents) {
    const documentCandidates = getCandidatesForDocument(
      document.id,
      document.title,
      document.expiry_date,
      parseNotifyDays(document.notify_days_before),
      now
    );

    candidates.push(...documentCandidates.candidates);
    result.skippedPast += documentCandidates.skippedPast;
    result.skippedInvalidDate += documentCandidates.skippedInvalidDate;
  }

  candidates.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());

  // Премахва само нотификациите на Expiry Tracker.
  result.cancelled = await cancelAllAppNotifications();

  const maxCandidates =
    Platform.OS === "ios"
      ? candidates.slice(0, IOS_PENDING_NOTIFICATION_LIMIT)
      : candidates;

  result.skippedCapacity = candidates.length - maxCandidates.length;

  for (const candidate of maxCandidates) {
    await Notifications.scheduleNotificationAsync({
      identifier: candidate.identifier,
      content: {
        title: copy.titleTemplate.replace("{title}", candidate.title),
        body: createBody(candidate.days, copy),
        data: {
          docId: candidate.docId
        },
        badge: 1,
        ...Platform.select({
          android: {
            channelId: "default"
          }
        })
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: candidate.fireAt
      }
    });

    result.scheduled += 1;
  }

  return result;
}

/*
 * Тези функции се запазват временно, за да не се чупят текущите
 * New/Edit екрани. В следващата стъпка ще ги заменим директно
 * със syncAllNotifications след всяка промяна в базата.
 */
export async function scheduleForDocument(
  input: ScheduleInput
): Promise<NotificationSyncResult> {
  return syncAllNotifications({
    titleTemplate: input.notifTitleTemplate,
    bodyToday: input.bodyTemplates.today,
    bodyTomorrow: input.bodyTemplates.tomorrow,
    bodyDays: input.bodyTemplates.daysTemplate
  });
}

export async function rescheduleForDocument(
  input: ScheduleInput & { previousReminderDays: number[] }
): Promise<NotificationSyncResult> {
  return scheduleForDocument(input);
}

export async function cancelForDocument(
  docId: number,
  reminderDays: number[]
): Promise<void> {
  if (Platform.OS === "web") return;

  await Promise.all(
    reminderDays.map((days) =>
      Notifications.cancelScheduledNotificationAsync(
        buildIdentifier(docId, days)
      )
    )
  );
}
