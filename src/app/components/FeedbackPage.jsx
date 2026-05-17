import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { grievanceService, feedbackService } from "../../services/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Textarea } from "./ui/textarea";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Label } from "./ui/label";
import { Star, ArrowLeft, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

export default function FeedbackPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();

  const [grievance, setGrievance] = useState(null);
  const [existingFeedback, setExistingFeedback] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);

  const [resolutionAccepted, setResolutionAccepted] = useState(""); // "yes" | "no"
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [confirmingEscalation, setConfirmingEscalation] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [gRes, fRes] = await Promise.all([
          grievanceService.getById(id),
          feedbackService.getByGrievance(id).catch(() => ({ data: { data: null } })),
        ]);
        if (cancelled) return;
        setGrievance(gRes.data.data);
        setExistingFeedback(fRes.data.data);
      } catch (err) {
        if (!cancelled) {
          toast.error(err.response?.data?.error || t("Failed to load grievance"));
        }
      } finally {
        if (!cancelled) setPageLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id, t]);

  const doSubmit = async () => {
    setError(null);
    if (!resolutionAccepted) { setError(t("Please select Yes or No")); return; }
    if (rating < 1 || rating > 5) { setError(t("Please provide a star rating")); return; }

    setSubmitting(true);
    try {
      await feedbackService.submit({
        grievanceId: id,
        rating,
        resolutionAccepted: resolutionAccepted === "yes",
        comments: comments.trim() || undefined,
      });
      if (resolutionAccepted === "no") {
        toast.success(t("Feedback submitted — your grievance has been escalated to the Appellate Authority"));
      } else {
        toast.success(t("Thanks! Your feedback has been recorded."));
      }
      navigate("/citizen/dashboard");
    } catch (err) {
      const msg = err.response?.data?.error || t("Failed to submit feedback");
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // If the citizen is escalating, force a confirm step so it isn't accidental.
    if (resolutionAccepted === "no" && !confirmingEscalation) {
      setConfirmingEscalation(true);
      return;
    }
    doSubmit();
  };

  // ---- Render guards ----
  if (pageLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f5f5f5]">{t("Loading...")}</div>;
  }
  if (!grievance) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5f5]">
        <Card><CardContent className="p-8">{t("Grievance not found")}</CardContent></Card>
      </div>
    );
  }

  const alreadySubmitted = Boolean(existingFeedback);
  const notYetResolved = grievance.status !== "Resolved" && grievance.status !== "Escalated";

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <div className="bg-[#1E7F4E] text-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/citizen/dashboard" className="flex items-center gap-2 text-white hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            <span>{t("Back to Dashboard")}</span>
          </Link>
          <LanguageSwitcher className="absolute top-4 right-4 bg-white/20 text-white border-transparent hover:bg-white/30" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <Card className="border-2 shadow-lg">
          <CardHeader>
            <CardTitle>{t("Grievance Feedback")}</CardTitle>
            <p className="text-gray-600">{t("Grievance ID")}: {id}</p>
            <p className="text-sm text-gray-500 mt-2">
              {t("Your feedback helps us improve our services and ensures accountability")}
            </p>
          </CardHeader>
          <CardContent>
            {/* Already submitted — show read-only view */}
            {alreadySubmitted && (
              <div className="space-y-3 text-sm">
                <div className="p-4 bg-emerald-50 border-2 border-emerald-200 rounded-lg flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" />
                  <p className="text-emerald-800">{t("You have already submitted feedback for this grievance.")}</p>
                </div>
                <div>
                  <p className="text-gray-600">{t("Rating")}</p>
                  <p className="text-2xl">{"⭐".repeat(existingFeedback.rating)} ({existingFeedback.rating}/5)</p>
                </div>
                <div>
                  <p className="text-gray-600">{t("Resolution Accepted")}</p>
                  <p className="font-medium">{existingFeedback.resolutionAccepted ? t("Yes") : t("No, escalated to Appellate Authority")}</p>
                </div>
                {existingFeedback.comments && (
                  <div>
                    <p className="text-gray-600">{t("Your Comments")}</p>
                    <p className="whitespace-pre-wrap">{existingFeedback.comments}</p>
                  </div>
                )}
              </div>
            )}

            {/* Not yet resolved — block the form */}
            {!alreadySubmitted && notYetResolved && (
              <div className="p-4 bg-yellow-50 border-2 border-yellow-200 rounded-lg flex items-start gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="text-yellow-800 font-medium">
                    {t("Feedback can be submitted only after the officer marks your grievance as resolved.")}
                  </p>
                  <p className="text-xs text-yellow-700 mt-1">
                    {t("Current status")}: <strong>{t(grievance.status)}</strong>
                  </p>
                </div>
              </div>
            )}

            {/* Active form */}
            {!alreadySubmitted && !notYetResolved && (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-base">{t("Is your complaint resolved satisfactorily?")}</Label>
                  <RadioGroup
                    value={resolutionAccepted}
                    onValueChange={(v) => { setResolutionAccepted(v); setConfirmingEscalation(false); }}
                    required
                  >
                    <div className="flex items-center space-x-3 p-4 border-2 rounded-lg hover:bg-[#e8f5e9] cursor-pointer">
                      <RadioGroupItem value="yes" id="yes" />
                      <Label htmlFor="yes" className="cursor-pointer flex-1">
                        <span className="font-medium text-lg">{t("Yes")}</span>
                        <p className="text-sm text-gray-600">{t("The problem has been resolved satisfactorily")}</p>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 border-2 rounded-lg hover:bg-red-50 cursor-pointer">
                      <RadioGroupItem value="no" id="no" />
                      <Label htmlFor="no" className="cursor-pointer flex-1">
                        <span className="font-medium text-lg">{t("No — escalate to Appellate Authority")}</span>
                        <p className="text-sm text-gray-600">{t("The problem is not resolved or only partially resolved")}</p>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label className="text-base">{t("Rate the service quality")}</Label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-2 hover:scale-110 transition-transform"
                        aria-label={`${star} ${t("stars")}`}
                      >
                        <Star className={`h-10 w-10 ${star <= rating ? "fill-[#ff9800] text-[#ff9800]" : "text-gray-300"}`} />
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{t("Poor")}</span>
                    <span>{t("Excellent")}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="comments">{t("Additional Comments or Suggestions")}</Label>
                  <Textarea
                    id="comments"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder={t("Share your experience and suggestions for improvement...")}
                    rows={5}
                    className="resize-none"
                  />
                </div>

                {resolutionAccepted === "no" && !confirmingEscalation && (
                  <div className="p-4 bg-yellow-50 border-2 border-yellow-200 rounded-lg">
                    <p className="text-sm font-medium text-yellow-800 mb-1">
                      {t("⚠️ Escalation to Appellate Authority")}
                    </p>
                    <p className="text-xs text-yellow-700">
                      {t("By submitting, your grievance will be escalated to the Appellate Authority for independent review.")}
                    </p>
                  </div>
                )}

                {confirmingEscalation && (
                  <div className="p-4 bg-red-50 border-2 border-red-300 rounded-lg space-y-2">
                    <p className="text-sm font-bold text-red-800">{t("Confirm escalation?")}</p>
                    <p className="text-xs text-red-700">
                      {t("This will mark the grievance as Escalated and notify the Appellate Authority. You will not be able to submit feedback again on this grievance.")}
                    </p>
                    <div className="flex gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setConfirmingEscalation(false)}
                        className="flex-1"
                      >
                        {t("Go Back")}
                      </Button>
                      <Button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                      >
                        {submitting ? t("Submitting...") : t("Confirm & Escalate")}
                      </Button>
                    </div>
                  </div>
                )}

                {error && <div className="text-red-600 text-sm p-2 bg-red-50 rounded">{error}</div>}

                {!confirmingEscalation && (
                  <Button
                    type="submit"
                    className="w-full h-12 bg-[#1E7F4E] hover:bg-[#145C38] text-white"
                    disabled={!resolutionAccepted || rating === 0 || submitting}
                  >
                    {submitting
                      ? t("Submitting...")
                      : resolutionAccepted === "no"
                        ? t("Review & Escalate…")
                        : t("Submit Feedback")}
                  </Button>
                )}
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
