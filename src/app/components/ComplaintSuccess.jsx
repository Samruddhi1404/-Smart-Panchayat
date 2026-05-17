import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { CheckCircle, Copy, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

// Mongo ObjectIds are 24 hex chars — too long to render at h1 size without
// breaking the card. We show a short "6A08…C1BC" form for display and let
// the user copy the full id to the clipboard.
const shortenId = (id) => {
  if (!id || id.length <= 12) return (id || '—').toUpperCase();
  return `${id.slice(0, 6)}…${id.slice(-6)}`.toUpperCase();
};

export default function ComplaintSuccess() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [copied, setCopied] = useState(false);

  const copyId = async () => {
    if (!id) return;
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      toast.success(t("Grievance ID copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error(t("Could not copy. Please copy manually."));
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center p-4 relative">
      <LanguageSwitcher className="absolute top-4 right-4 bg-white/50 border hover:bg-white" />
      <Card className="max-w-md w-full border-2 shadow-lg">
        <CardContent className="p-8 text-center">
          <div className="w-20 h-20 bg-[#4caf50] rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-12 w-12 text-white" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-3">
            {t("Complaint Submitted Successfully!")}
          </h2>

          <p className="text-gray-600 mb-6">
            {t("Your grievance has been registered and will be reviewed by the Panchayat office shortly.")}
          </p>

          <div className="bg-[#e8f5e9] border-2 border-[#4caf50] rounded-lg p-6 mb-6">
            <p className="text-sm text-gray-600 mb-2">{t("Your Grievance ID")}</p>
            <div className="flex items-center justify-center gap-2 mb-2">
              <p
                className="text-2xl font-bold text-[#1E7F4E] font-mono tracking-wider"
                title={id || ''}
              >
                {shortenId(id)}
              </p>
              {id && (
                <button
                  type="button"
                  onClick={copyId}
                  className="p-1.5 rounded hover:bg-emerald-100 text-[#1E7F4E] transition-colors"
                  aria-label={t("Copy Grievance ID")}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </button>
              )}
            </div>
            {id && (
              <p className="text-[11px] text-gray-500 font-mono break-all px-2">
                {id}
              </p>
            )}
            <p className="text-xs text-gray-500 mt-2">
              {t("Please save this ID for future reference")}
            </p>
          </div>

          <div className="space-y-3 mb-6 text-left">
            <div className="flex justify-between py-2 border-b">
              <span className="text-gray-600">{t("Assigned Department:")}</span>
              <span className="font-medium">{t("Public Works")}</span>
            </div>
            <div className="flex justify-between py-2 border-b">
              <span className="text-gray-600">{t("Expected Resolution:")}</span>
              <span className="font-medium">{t("21 Days")}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-gray-600">{t("Status Updates:")}</span>
              <span className="font-medium text-[#1E7F4E]">{t("SMS")}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Link to={`/citizen/track-complaint?id=${id}`} className="w-full">
              <Button className="w-full h-12 bg-[#1E7F4E] hover:bg-[#145C38] text-white">
                {t("Track Complaint")}
              </Button>
            </Link>
            <Link to="/citizen/dashboard" className="w-full">
              <Button variant="outline" className="w-full h-12 border-gray-300">
                {t("Go to Dashboard")}
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
