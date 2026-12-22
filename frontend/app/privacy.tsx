import React from "react";
import { useRouter } from "expo-router";
import { LegalScreen, type LegalSection } from "../src/components/LegalScreen";
import { useTheme } from "../src/theme/ThemeProvider";
import { useI18n } from "../src/i18n/I18nProvider";

export default function PrivacyScreen() {
  const { colors } = useTheme();
  const { t, locale } = useI18n();
  const router = useRouter();

  const sections: LegalSection[] =
    locale === "bg"
      ? [
          {
            title: "1. Въведение",
            paragraphs: [
              "Expiry Tracker („Приложението“) уважава вашата поверителност и се ангажира да защитава личните ви данни."
            ]
          },
          {
            title: "2. Информация, която съхраняваме",
            paragraphs: [
              "Приложението не изисква регистрация и не създава потребителски акаунти.",
              "Приложението съхранява следната информация локално на вашето устройство:"
            ],
            bullets: [
              "Имена и описания на документи, въведени от вас",
              "Дати на изтичане и дати на издаване",
              "Категории, създадени от вас",
              "Бележки, въведени от вас",
              "Снимки, прикачени към документи",
              "Предпочитания за известия"
            ]
          },
          {
            title: "3. Как се съхраняват данните ви",
            paragraphs: [
              "Всички данни за документи, бележки и снимки се съхраняват локално на вашето устройство в изолирана локална база данни.",
              "Ние не поддържаме сървъри, които да получават, съхраняват или обработват личната ви информация за документи. Вашите данни никога не се изпращат към нас."
            ]
          },
          {
            title: "4. Снимки и достъп до камера",
            paragraphs: [
              "Ако изберете да прикачите снимка към документ, Приложението ще поиска достъп до камерата или фото библиотеката ви. Снимките остават съхранени локално на устройството ви и не се качват на външни сървъри."
            ]
          },
          {
            title: "5. Известия",
            paragraphs: [
              "Приложението иска разрешение за изпращане на локални известия, за да ви напомня за наближаващи срокове. Тези известия се генерират изцяло на устройството ви и не използват външни push сървъри."
            ]
          },
          {
            title: "6. Услуги на трети страни и покупки в приложението",
            paragraphs: [
              "Приложението предлага премиум функции чрез покупки в приложението. За управление и валидиране на покупките използваме услугата RevenueCat.",
              "RevenueCat може да събира неидентифициращи данни за транзакцията (като време на покупка, идентификатор на продукта и статус), свързани с анонимен идентификатор на устройството. Никакви лични данни за документи или банкови карти не се споделят с RevenueCat."
            ]
          },
          {
            title: "7. Споделяне и съхранение на данни",
            paragraphs: [
              "С изключение на посочената система за валидиране на покупки, ние не продаваме, не отдаваме под наем и не споделяме информацията ви с трети страни.",
              "Данните ви остават на устройството ви, докато не ги изтриете ръчно или не деинсталирате Приложението."
            ]
          },
          {
            title: "8. Поверителност на деца",
            paragraphs: [
              "Приложението не е насочено към деца под 13-годишна възраст и ние не събираме съзнателно информация от деца."
            ]
          },
          {
            title: "9. Контакт",
            paragraphs: ["martin.dobr45@gmail.com", "+359885833003"]
          }
        ]
      : [
          {
            title: "1. Introduction",
            paragraphs: [
              'Expiry Tracker ("the App") respects your privacy and is committed to protecting your personal data.'
            ]
          },
          {
            title: "2. Information We Collect",
            paragraphs: [
              "The App does not require user registration and does not create user accounts.",
              "The App stores the following information locally on your device:"
            ],
            bullets: [
              "Document names and descriptions entered by you",
              "Expiry dates and issue dates",
              "Categories created by you",
              "Notes entered by you",
              "Photos attached to documents",
              "Notification preferences"
            ]
          },
          {
            title: "3. How Your Information Is Stored",
            paragraphs: [
              "All document data, notes, and photos are stored locally on your device using an isolated local database.",
              "We do not operate servers that receive, store, or process your personal document information. Your document data is never transmitted to us."
            ]
          },
          {
            title: "4. Photos and Camera Access",
            paragraphs: [
              "If you choose to attach a photo to a document, the App will request access to your camera or photo library. Photos remain stored locally on your device and are not uploaded to any external server."
            ]
          },
          {
            title: "5. Notifications",
            paragraphs: [
              "The App requests permission to send local notifications to remind you about upcoming expiration dates. These notifications are triggered entirely on your device and do not use external push servers."
            ]
          },
          {
            title: "6. Third-Party Services and In-App Purchases",
            paragraphs: [
              "The App offers premium features via in-app purchases. To manage and validate purchases, we use a third-party service called RevenueCat.",
              "RevenueCat may collect non-identifiable transaction data (such as purchase time, product identifier, and subscription status) associated with an anonymous device token. No personal document data or credit card information is shared with or processed by RevenueCat."
            ]
          },
          {
            title: "7. Data Sharing & Retention",
            paragraphs: [
              "Except for the purchase validation framework mentioned above, we do not sell, rent, share, or transfer your information to any third parties.",
              "Your data remains on your device until you manually delete it or uninstall the App."
            ]
          },
          {
            title: "8. Children's Privacy",
            paragraphs: [
              "The App is not directed at children under 13 years of age, and we do not knowingly collect information from children."
            ]
          },
          {
            title: "9. Contact",
            paragraphs: ["martin.dobr45@gmail.com", "+359885833003"]
          }
        ];

  return (
    <LegalScreen
      testID="privacy-screen"
      title={t("settings.privacyPolicy")}
      lastUpdated={t("settings.legalLastUpdated")}
      icon="shield-outline"
      accentColor={colors.brandPrimary}
      accentBgColor={colors.brandTertiary}
      backAccessibilityLabel={t("common.back")}
      sections={sections}
      footerLink={{
        testID: "privacy-terms-link",
        title: t("settings.termsOfUse"),
        subtitle: t("settings.termsLinkSubtitle"),
        onPress: () => router.push("/terms")
      }}
    />
  );
}
