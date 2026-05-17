import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { grievanceService } from "../../services/api";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Textarea } from "./ui/textarea";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

export default function ResolutionSubmission() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [grievance, setGrievance] = useState(null);
  const [loading, setLoading] = useState(true);

  const [summary, setSummary] = useState("");
  const [detail, setDetail] = useState("");
  const [completionDate, setCompletionDate] = useState(new Date().toISOString().slice(0, 10));
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await grievanceService.getById(id);
        if (!cancelled) setGrievance(res.data.data);
      } catch (err) {
        if (!cancelled) toast.error(err.response?.data?.error || t("Failed to load grievance"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id, t]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!summary.trim() || !detail.trim()) {
      setError(t("Please fill in both the summary and detailed description"));
      return;
    }
    if (!confirmed) {
      setError(t("Please confirm the resolution by checking the box"));
      return;
    }

    setSubmitting(true);
    try {
      const remarks = [
        `Summary: ${summary.trim()}`,
        `Details: ${detail.trim()}`,
        `Completed on: ${completionDate}`,
      ].join('\n');

      await grievanceService.updateStatus(id, { status: 'Resolved', remarks });
      toast.success(t("Grievance marked as resolved"));
      navigate("/officer/dashboard");
    } catch (err) {
      const msg = err.response?.data?.error || t("Failed to submit resolution");
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f5f5f5]">{t("Loading...")}</div>;
  }

  if (!grievance) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5f5]">
        <Card><CardContent className="p-8">{t("Grievance not found")}</CardContent></Card>
      </div>
    );
  }

  const alreadyResolved = grievance.status === "Resolved" || grievance.status === "Escalated";

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <div className="bg-[#145C38] text-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to={`/officer/grievance/${id}`} className="flex items-center gap-2 text-white hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            <span>{t("Back to Grievance")}</span>
          </Link>
          <LanguageSwitcher className="absolute top-4 right-4 bg-white/20 text-white border-transparent hover:bg-white/30" />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <Card className="border-2 shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">{t("Submit Resolution / ATR")}</CardTitle>
            <p className="text-gray-600">{t("Grievance ID")}: {id}</p>
            <p className="text-sm text-gray-500 mt-2">
              {t("Action Taken Report (ATR) - Provide details of work completed")}
            </p>
          </CardHeader>
          <CardContent>
            {alreadyResolved ? (
              <div className="p-4 bg-emerald-50 border-2 border-emerald-200 rounded-lg flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" />
                <div>
                  <p className="text-emerald-800 font-medium">
                    {t("This grievance is already marked as")} <strong>{t(grievance.status)}</strong>.
                  </p>
                  <p className="text-xs text-emerald-700 mt-1">{t("No further resolution submission is required.")}</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {error && <div className="text-red-600 text-sm p-2 bg-red-50 rounded">{error}</div>}

                <div className="space-y-2">
                  <Label htmlFor="resolution-summary">{t("Resolution Summary *")}</Label>
                  <Input
                    id="resolution-summary"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder={t("Brief summary of resolution")}
                    className="h-12 text-base"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="resolution-detail">{t("Detailed Resolution Description *")}</Label>
                  <Textarea
                    id="resolution-detail"
                    value={detail}
                    onChange={(e) => setDetail(e.target.value)}
                    placeholder={t("Provide detailed information about the action taken and work completed...")}
                    rows={6}
                    className="resize-none"
                    required
                  />
                  <p className="text-sm text-gray-500">
                    {t("Include: Work done, materials used, team involved, completion date")}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="completion-date">{t("Work Completion Date *")}</Label>
                  <Input
                    id="completion-date"
                    type="date"
                    value={completionDate}
                    onChange={(e) => setCompletionDate(e.target.value)}
                    className="h-12 text-base"
                    required
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t("Officer Name")}</Label>
                    <Input value={user?.name || ''} readOnly className="h-12 text-base bg-gray-50" />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("Designation")}</Label>
                    <Input value={t(user?.role || 'Officer')} readOnly className="h-12 text-base bg-gray-50" />
                  </div>
                </div>

                <div className="p-4 bg-[#e8f5e9] border-2 border-[#4caf50] rounded-lg">
                  <div className="flex items-start space-x-2">
                    <input
                      type="checkbox"
                      id="confirm"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-gray-300 text-[#1E7F4E] focus:ring-[#1E7F4E]"
                    />
                    <label htmlFor="confirm" className="text-sm text-gray-700">
                      {t("I confirm that the work has been completed as per standards and the complaint has been resolved to the best of our ability. This will mark the grievance as resolved.")}
                    </label>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Link to={`/officer/grievance/${id}`} className="flex-1">
                    <Button type="button" variant="outline" className="w-full h-12">
                      {t("Cancel")}
                    </Button>
                  </Link>
                  <Button
                    type="submit"
                    disabled={submitting || !confirmed}
                    className="flex-1 h-12 bg-[#4caf50] hover:bg-[#388e3c] text-white"
                  >
                    {submitting ? t("Submitting...") : t("Submit ATR & Mark Resolved")}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
