import React from "react";
import { LegalScreen, type LegalSection } from "../src/components/LegalScreen";
import { useTheme } from "../src/theme/ThemeProvider";
import { useI18n } from "../src/i18n/I18nProvider";

export default function TermsScreen() {
  const { colors } = useTheme();
  const { t, locale } = useI18n();

  const sections: LegalSection[] =
    locale === "bg"
      ? [
          {
            title: "1. Приемане на условията",
            paragraphs: [
              "С изтеглянето или използването на Expiry Tracker вие се съгласявате с настоящите Условия за ползване."
            ]
          },
          {
            title: "2. Използване на приложението",
            paragraphs: [
              "Expiry Tracker е предназначено за лична употреба, за да помага на потребителите да следят срокове на валидност на документи, гаранции, застрахователни полици и подобни записи."
            ]
          },
          {
            title: "3. Известия",
            paragraphs: [
              "Приложението предоставя напомняния въз основа на датите, въведени от потребителя.",
              "Потребителите носят изцяло отговорност за проследяването и подновяването на своите документи."
            ]
          },
          {
            title: "4. Интелектуална собственост",
            paragraphs: [
              "Приложението, неговият дизайн, изходен код, графики и съдържание са защитени от законите за интелектуалната собственост."
            ]
          },
          {
            title: "5. Отказ от отговорност",
            paragraphs: [
              "Приложението се предоставя „както е“ без каквито и да било гаранции."
            ]
          },
          {
            title: "6. Ограничаване на отговорността",
            paragraphs: [
              "Ние не носим отговорност за пропуснати подновявания, изтекли документи, финансови загуби или каквито и да е вреди, произтичащи от използването на Приложението."
            ]
          },
          {
            title: "7. Прекратяване и промени",
            paragraphs: [
              "Можем да променяме, спираме временно или прекратяваме Приложението по всяко време.",
              "Настоящите Условия могат да бъдат актуализирани периодично."
            ]
          },
          {
            title: "8. Контакт",
            paragraphs: ["martin.dobr45@gmail.com", "+359885833003"]
          }
        ]
      : [
          {
            title: "1. Acceptance of Terms",
            paragraphs: [
              "By downloading or using Expiry Tracker, you agree to these Terms of Use."
            ]
          },
          {
            title: "2. Use of the App",
            paragraphs: [
              "Expiry Tracker is provided for personal use to help users track document expiration dates, warranties, insurance policies and similar records."
            ]
          },
          {
            title: "3. Notifications",
            paragraphs: [
              "The App provides reminder notifications based on the dates entered by the user.",
              "Users remain solely responsible for monitoring and renewing their documents."
            ]
          },
          {
            title: "4. Intellectual Property",
            paragraphs: [
              "The App, its design, source code, graphics and content are protected by intellectual property laws."
            ]
          },
          {
            title: "5. Disclaimer",
            paragraphs: [
              'The App is provided "as is" without warranties of any kind.'
            ]
          },
          {
            title: "6. Limitation of Liability",
            paragraphs: [
              "We shall not be liable for missed renewals, expired documents, financial losses or any damages resulting from use of the App."
            ]
          },
          {
            title: "7. Termination & Changes",
            paragraphs: [
              "We may modify, suspend or discontinue the App at any time.",
              "These Terms may be updated periodically."
            ]
          },
          {
            title: "8. Contact",
            paragraphs: ["martin.dobr45@gmail.com", "+359885833003"]
          }
        ];

  return (
    <LegalScreen
      testID="terms-screen"
      title={t("settings.termsOfUse")}
      lastUpdated={t("settings.legalLastUpdated")}
      icon="document-text-outline"
      accentColor={colors.brandPrimary}
      accentBgColor={colors.brandTertiary}
      backAccessibilityLabel={t("common.back")}
      sections={sections}
    />
  );
}
