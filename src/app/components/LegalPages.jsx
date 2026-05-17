import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "./ui/card";
import { ArrowLeft } from "lucide-react";
import LanguageSwitcher from "./LanguageSwitcher";

const Shell = ({ titleKey, lastUpdatedKey, children }) => {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="bg-[#1E7F4E] text-white py-4">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-white hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            <span>{t("Back to Home")}</span>
          </Link>
          <LanguageSwitcher className="bg-white/20 text-white border-transparent hover:bg-white/30" />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10">
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-8 sm:p-10">
            <h1 className="text-3xl font-bold text-slate-800 mb-2">{t(titleKey)}</h1>
            <p className="text-sm text-slate-500 mb-8">{t(lastUpdatedKey)}</p>
            <div className="prose prose-slate max-w-none [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-slate-800 [&_p]:my-3 [&_p]:text-slate-700 [&_p]:leading-relaxed [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:my-1 [&_li]:text-slate-700">
              {children}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export function TermsPage() {
  const { t } = useTranslation();
  return (
    <Shell titleKey="Terms and Conditions" lastUpdatedKey="terms_last_updated">
      <p>{t("terms_intro")}</p>

      <h2>{t("terms_1_title")}</h2>
      <p>{t("terms_1_body")}</p>

      <h2>{t("terms_2_title")}</h2>
      <p>{t("terms_2_body")}</p>
      <ul>
        <li>{t("terms_2_li1")}</li>
        <li>{t("terms_2_li2")}</li>
        <li>{t("terms_2_li3")}</li>
        <li>{t("terms_2_li4")}</li>
      </ul>

      <h2>{t("terms_3_title")}</h2>
      <p>{t("terms_3_body")}</p>

      <h2>{t("terms_4_title")}</h2>
      <p>{t("terms_4_body")}</p>

      <h2>{t("terms_5_title")}</h2>
      <p>{t("terms_5_body")}</p>
      <ul>
        <li>{t("terms_5_li1")}</li>
        <li>{t("terms_5_li2")}</li>
        <li>{t("terms_5_li3")}</li>
      </ul>

      <h2>{t("terms_6_title")}</h2>
      <p>{t("terms_6_body")}</p>

      <h2>{t("terms_7_title")}</h2>
      <p>{t("terms_7_body")}</p>

      <h2>{t("terms_8_title")}</h2>
      <p>{t("terms_8_body")}</p>

      <p className="text-sm text-slate-500 mt-10 pt-6 border-t border-slate-100">
        {t("terms_questions")} <Link to="/help" className="text-emerald-700 hover:underline">{t("Help & Support")}</Link>.
      </p>
    </Shell>
  );
}

export function PrivacyPage() {
  const { t } = useTranslation();
  return (
    <Shell titleKey="Privacy Policy" lastUpdatedKey="privacy_last_updated">
      <p>{t("privacy_intro")}</p>

      <h2>{t("privacy_1_title")}</h2>
      <p>{t("privacy_1_body")}</p>
      <ul>
        <li>{t("privacy_1_li1")}</li>
        <li>{t("privacy_1_li2")}</li>
        <li>{t("privacy_1_li3")}</li>
        <li>{t("privacy_1_li4")}</li>
      </ul>

      <h2>{t("privacy_2_title")}</h2>
      <p>{t("privacy_2_body")}</p>
      <ul>
        <li>{t("privacy_2_li1")}</li>
        <li>{t("privacy_2_li2")}</li>
        <li>{t("privacy_2_li3")}</li>
      </ul>

      <h2>{t("privacy_3_title")}</h2>
      <p>{t("privacy_3_body")}</p>

      <h2>{t("privacy_4_title")}</h2>
      <p>{t("privacy_4_body")}</p>

      <h2>{t("privacy_5_title")}</h2>
      <p>{t("privacy_5_body")}</p>
      <ul>
        <li>{t("privacy_5_li1")}</li>
        <li>{t("privacy_5_li2")}</li>
        <li>{t("privacy_5_li3")}</li>
        <li>{t("privacy_5_li4")}</li>
      </ul>

      <h2>{t("privacy_6_title")}</h2>
      <p>{t("privacy_6_body")}</p>

      <h2>{t("privacy_7_title")}</h2>
      <p>{t("privacy_7_body")}</p>

      <h2>{t("privacy_8_title")}</h2>
      <p>{t("privacy_8_body")}</p>

      <p className="text-sm text-slate-500 mt-10 pt-6 border-t border-slate-100">
        {t("privacy_questions")} <Link to="/help" className="text-emerald-700 hover:underline">{t("Help & Support")}</Link>.
      </p>
    </Shell>
  );
}
