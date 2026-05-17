import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { grievanceService } from "../../services/api";
import api from "../../services/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Textarea } from "./ui/textarea";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

export default function FinalAppealReview() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();

  const [grievance, setGrievance] = useState(null);
  const [loading, setLoading] = useState(true);

  const [outcome, setOutcome] = useState("");
  const [remarks, setRemarks] = useState("");
  const [directedActions, setDirectedActions] = useState("");
  const [timelineDays, setTimelineDays] = useState("7");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const fetch = async () => {
      try {
        const res = await grievanceService.getById(id);
        if (cancelled) return;
        setGrievance(res.data.data);
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          toast.error(err.response?.data?.error || t("Failed to load grievance"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetch();
    return () => { cancelled = true; };
  }, [id, t]);

  const alreadyDecided = Boolean(grievance?.appellateDecision?.decidedAt);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!outcome) { setError(t("Please choose a decision")); return; }
    if (!remarks.trim()) { setError(t("Decision remarks are required")); return; }

    setSubmitting(true);
    try {
      await api.put(`/grievances/${id}/appellate-decision`, {
        outcome,
        remarks: remarks.trim(),
        directedActions: directedActions.trim() || undefined,
        timelineDays: parseInt(timelineDays, 10),
      });
      toast.success(t("Appellate decision submitted"));
      navigate("/appellate/dashboard");
    } catch (err) {
      const msg = err.response?.data?.error || t("Failed to submit decision");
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

  const feedback = grievance.feedback;
  const history = grievance.statusHistory || [];

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <div className="bg-[#5c2684] text-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/appellate/dashboard" className="flex items-center gap-2 text-white hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            <span>{t("Back to Dashboard")}</span>
          </Link>
          <LanguageSwitcher className="absolute top-4 right-4 bg-white/20 text-white border-transparent hover:bg-white/30" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-2">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{t("Appeal Review Case")}</CardTitle>
                    <p className="text-gray-600 mt-1">{t("Grievance ID")}: {id}</p>
                  </div>
                  <Badge className={alreadyDecided ? "bg-green-600 text-white text-base px-4 py-1" : "bg-red-500 text-white text-base px-4 py-1"}>
                    {alreadyDecided ? t("Decision Submitted") : t("Not Satisfied")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">{t("Citizen Name")}</p>
                    <p className="font-medium">{grievance.citizenId?.name || '—'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{t("Category")}</p>
                    <p className="font-medium">{t(grievance.category)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{t("Original Submission")}</p>
                    <p className="font-medium">{new Date(grievance.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{t("Last Update")}</p>
                    <p className="font-medium">{new Date(grievance.updatedAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">{t("Original Complaint")}</p>
                  <p className="text-base bg-gray-50 p-3 rounded whitespace-pre-wrap">{grievance.description}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardHeader>
                <CardTitle>{t("Previous Action History")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {history.length === 0 ? (
                  <p className="text-sm text-gray-500">{t("No action history recorded yet.")}</p>
                ) : history.map((h, i) => (
                  <div key={i} className="border-l-4 border-blue-500 pl-4 py-2">
                    <p className="font-medium">{t(h.status)}</p>
                    <p className="text-sm text-gray-600">{new Date(h.changedAt).toLocaleString()}</p>
                    {h.remarks && <p className="text-sm mt-1">{h.remarks}</p>}
                  </div>
                ))}
              </CardContent>
            </Card>

            {feedback && (
              <Card className="border-2 bg-red-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    {t("Citizen Feedback")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">{t("Rating Given")}</p>
                      <p className="text-2xl">{'⭐'.repeat(feedback.rating || 0)} ({feedback.rating}/5)</p>
                    </div>
                    {feedback.comments && (
                      <div>
                        <p className="text-sm text-gray-600 mb-1">{t("Citizen Comments")}</p>
                        <p className="text-base">{feedback.comments}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-gray-600">
                        {t("Feedback Date")}: {new Date(feedback.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card className="border-2">
              <CardHeader>
                <CardTitle>{alreadyDecided ? t("Submitted Decision") : t("Appellate Decision")}</CardTitle>
              </CardHeader>
              <CardContent>
                {alreadyDecided ? (
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-gray-600">{t("Outcome")}</p>
                      <p className="font-medium">{t(grievance.appellateDecision.outcome)}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">{t("Remarks")}</p>
                      <p className="whitespace-pre-wrap">{grievance.appellateDecision.remarks}</p>
                    </div>
                    {grievance.appellateDecision.directedActions && (
                      <div>
                        <p className="text-gray-600">{t("Directed Actions")}</p>
                        <p className="whitespace-pre-wrap">{grievance.appellateDecision.directedActions}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-gray-600">{t("Decided On")}</p>
                      <p>{new Date(grievance.appellateDecision.decidedAt).toLocaleString()}</p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {error && <div className="text-red-600 text-sm p-2 bg-red-50 rounded">{error}</div>}
                    <div className="space-y-3">
                      <Label className="text-base font-semibold">{t("Final Decision")}</Label>
                      <RadioGroup value={outcome} onValueChange={setOutcome} required>
                        <div className="flex items-center space-x-3 p-3 border-2 rounded-lg">
                          <RadioGroupItem value="uphold" id="uphold" />
                          <Label htmlFor="uphold" className="cursor-pointer flex-1">
                            <span className="font-medium">{t("Uphold Original Resolution")}</span>
                            <p className="text-xs text-gray-600">{t("Work was satisfactory")}</p>
                          </Label>
                        </div>
                        <div className="flex items-center space-x-3 p-3 border-2 rounded-lg bg-orange-50">
                          <RadioGroupItem value="rework" id="rework" />
                          <Label htmlFor="rework" className="cursor-pointer flex-1">
                            <span className="font-medium">{t("Order Re-work")}</span>
                            <p className="text-xs text-gray-600">{t("Require additional action")}</p>
                          </Label>
                        </div>
                        <div className="flex items-center space-x-3 p-3 border-2 rounded-lg bg-red-50">
                          <RadioGroupItem value="reassign" id="reassign" />
                          <Label htmlFor="reassign" className="cursor-pointer flex-1">
                            <span className="font-medium">{t("Reassign & Escalate")}</span>
                            <p className="text-xs text-gray-600">{t("Assign to senior officer")}</p>
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="decision-remarks">{t("Decision Remarks *")}</Label>
                      <Textarea
                        id="decision-remarks"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder={t("Provide detailed reasoning for your decision...")}
                        rows={6}
                        className="resize-none"
                        required
                      />
                      <p className="text-xs text-gray-500">{t("These remarks will be shared with all parties")}</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="actions">{t("Directed Actions (if any)")}</Label>
                      <Textarea
                        id="actions"
                        value={directedActions}
                        onChange={(e) => setDirectedActions(e.target.value)}
                        placeholder={t("Specific actions to be taken...")}
                        rows={4}
                        className="resize-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="timeline">{t("Completion Timeline")}</Label>
                      <select
                        id="timeline"
                        value={timelineDays}
                        onChange={(e) => setTimelineDays(e.target.value)}
                        className="w-full h-12 px-3 border rounded-md"
                      >
                        <option value="7">{t("7 Days")}</option>
                        <option value="14">{t("14 Days")}</option>
                        <option value="21">{t("21 Days")}</option>
                        <option value="30">{t("30 Days")}</option>
                      </select>
                    </div>

                    <div className="p-4 bg-purple-50 border-2 border-purple-200 rounded-lg">
                      <p className="text-sm font-medium text-purple-800 mb-2">{t("⚖️ Appellate Authority Decision")}</p>
                      <p className="text-xs text-purple-700">
                        {t("This decision is final and binding on all parties. The grievance will be closed after implementation of directed actions.")}
                      </p>
                    </div>

                    <Button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-12 bg-[#5c2684] hover:bg-[#4a1f69] text-white"
                    >
                      {submitting ? t("Submitting...") : t("Submit Final Decision")}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
