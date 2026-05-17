import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { grievanceService } from "../../services/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { ArrowLeft, MapPin, Image as ImageIcon, Scale, MessageSquare } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

export default function GrievanceDetails() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [grievance, setGrievance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [remarks, setRemarks] = useState("");
  const [updateLoading, setUpdateLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchDetails = async () => {
      try {
        const res = await grievanceService.getById(id);
        if (cancelled) return;
        setGrievance(res.data.data);
        setStatus(res.data.data.status);
      } catch (err) {
        if (!cancelled) toast.error(err.response?.data?.error || t("Failed to load grievance details"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchDetails();
    return () => { cancelled = true; };
  }, [id, t]);

  const handleUpdate = async () => {
    if (!status || status === grievance.status) return;
    setUpdateLoading(true);
    try {
      const res = await grievanceService.updateStatus(id, { status, remarks: remarks.trim() || undefined });
      toast.success(t("Status updated successfully"));
      setGrievance(res.data.data);
      setRemarks("");
    } catch (err) {
      toast.error(err.response?.data?.error || t("Failed to update status"));
    } finally {
      setUpdateLoading(false);
    }
  };

  if (loading) return <div className="text-center py-20">{t("Loading...")}</div>;
  if (!grievance) return <div className="text-center py-20">{t("Grievance not found.")}</div>;

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      {/* Header */}
      <div className="bg-[#145C38] text-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/officer/dashboard"
            className="flex items-center gap-2 text-white hover:opacity-90"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>{t("Back to Dashboard")}</span>
          </Link>
          <LanguageSwitcher className="absolute top-4 right-4 bg-white/20 text-white border-transparent hover:bg-white/30" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Details */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-2">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{t("Grievance Details")}</CardTitle>
                    <p className="text-gray-600 mt-1">{t("ID:")} {id.substring(0,8)}...</p>
                  </div>
                  <Badge className="bg-[#2196f3] text-white text-base px-4 py-1">
                    {t(grievance.status)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">{t("Category")}</p>
                    <p className="font-medium">{t(grievance.category)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{t("Priority")}</p>
                    <Badge
                      variant="outline"
                      className="text-red-600 border-red-600"
                    >
                      {t(grievance.priority)}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{t("Citizen Name")}</p>
                    <p className="font-medium">{grievance.citizenId?.name || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{t("Contact")}</p>
                    <p className="font-medium">{grievance.contactMobile}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{t("Submitted On")}</p>
                    <p className="font-medium">{new Date(grievance.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{t("Deadline")}</p>
                    <p className={`font-medium ${grievance.isOverdue ? 'text-red-600' : ''}`}>
                         {grievance.deadline ? new Date(grievance.deadline).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600 mb-2">{t("Description")}</p>
                  <p className="text-base bg-gray-50 p-4 rounded">
                     {grievance.description}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600 mb-2">{t("Location")}</p>
                  <div className="flex items-center gap-2 bg-gray-50 p-4 rounded">
                    <MapPin className="h-5 w-5 text-[#1E7F4E]" />
                    <p>{grievance.location.address}</p>
                  </div>
                  <div className="mt-3 bg-gray-300 h-48 rounded flex items-center justify-center">
                    <p className="text-gray-600">
                      {t("Map View")}
                      {grievance.location.coordinates && 
                         ` (GPS: ${grievance.location.coordinates[1]}° N, ${grievance.location.coordinates[0]}° E)`}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600 mb-2">{t("Uploaded Images")}</p>
                  <div className="grid grid-cols-3 gap-4">
                    {grievance.media && grievance.media.length > 0 ? (
                      grievance.media.map((url, i) => (
                        <a
                          key={i}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block bg-gray-200 h-32 rounded overflow-hidden relative group"
                        >
                          <img
                            src={url}
                            alt={`Evidence ${i + 1}`}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextSibling) {
                                e.currentTarget.nextSibling.style.display = 'flex';
                              }
                            }}
                          />
                          <div
                            style={{ display: 'none' }}
                            className="absolute inset-0 items-center justify-center text-gray-500 text-xs px-2 text-center"
                          >
                            <ImageIcon className="h-6 w-6 mr-1" />
                            {t("Image unavailable")}
                          </div>
                        </a>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500 col-span-3">{t("No images uploaded")}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardHeader>
                <CardTitle>{t("Action History")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border-l-4 border-[#9ca3af] pl-4">
                  <p className="font-medium">{t("Grievance Submitted")}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(grievance.createdAt).toLocaleString()} {grievance.citizenId?.name ? `· ${grievance.citizenId.name}` : ''}
                  </p>
                </div>
                {(grievance.statusHistory || []).map((h, i) => (
                  <div key={i} className="border-l-4 border-[#2196f3] pl-4">
                    <p className="font-medium">{t(h.status)}</p>
                    <p className="text-sm text-gray-600">{new Date(h.changedAt).toLocaleString()}</p>
                    {h.remarks && <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{h.remarks}</p>}
                  </div>
                ))}
                {(grievance.statusHistory || []).length === 0 && (
                  <p className="text-sm text-gray-500">{t("No status updates yet.")}</p>
                )}
              </CardContent>
            </Card>

            {grievance.feedback && (
              <Card className={grievance.feedback.resolutionAccepted ? "border-2 bg-emerald-50" : "border-2 bg-red-50"}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    {t("Citizen Feedback")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="text-2xl">{"⭐".repeat(grievance.feedback.rating || 0)} ({grievance.feedback.rating}/5)</p>
                  <p>
                    <strong>{t("Resolution Accepted")}:</strong>{' '}
                    {grievance.feedback.resolutionAccepted ? t("Yes") : t("No, escalated to Appellate Authority")}
                  </p>
                  {grievance.feedback.comments && (
                    <p className="whitespace-pre-wrap"><strong>{t("Comments")}:</strong> {grievance.feedback.comments}</p>
                  )}
                  <p className="text-xs text-gray-600">
                    {new Date(grievance.feedback.createdAt).toLocaleString()}
                  </p>
                </CardContent>
              </Card>
            )}

            {grievance.status === "Escalated" && (
              <Card className="border-2 bg-purple-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Scale className="h-5 w-5 text-purple-600" />
                    {grievance.appellateDecision?.decidedAt ? t("Appellate Decision") : t("Under Appellate Review")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {grievance.appellateDecision?.decidedAt ? (
                    <>
                      <p><strong>{t("Outcome")}:</strong> {t(grievance.appellateDecision.outcome)}</p>
                      <p className="whitespace-pre-wrap"><strong>{t("Remarks")}:</strong> {grievance.appellateDecision.remarks}</p>
                      {grievance.appellateDecision.directedActions && (
                        <p className="whitespace-pre-wrap"><strong>{t("Directed Actions")}:</strong> {grievance.appellateDecision.directedActions}</p>
                      )}
                      <p className="text-xs text-gray-600">
                        {new Date(grievance.appellateDecision.decidedAt).toLocaleString()}
                      </p>
                    </>
                  ) : (
                    <p>{t("Awaiting Appellate Authority review.")}</p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Action Panel */}
          <div className="space-y-6">
            <Card className="border-2">
              <CardHeader>
                <CardTitle>{t("Quick Actions")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    {t("Assign to Field Officer")}
                  </label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder={t("Select officer")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="officer1">Suresh Patil</SelectItem>
                      <SelectItem value="officer2">Rajesh Sharma</SelectItem>
                      <SelectItem value="officer3">Anil Deshmukh</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("Update Status")}</label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("Change status")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pending">{t("Pending")}</SelectItem>
                      <SelectItem value="In Progress">{t("In Progress")}</SelectItem>
                      <SelectItem value="Resolved">{t("Resolved")}</SelectItem>
                      <SelectItem value="Escalated">{t("Escalated")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("Add Remarks")}</label>
                  <Textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder={t("Enter your remarks or updates...")}
                    rows={4}
                    className="resize-none"
                  />
                </div>

                <Button 
                   onClick={handleUpdate} 
                   disabled={updateLoading} 
                   className="w-full bg-[#1E7F4E] hover:bg-[#145C38] text-white"
                >
                  {updateLoading ? t("Updating...") : t("Update Complaint")}
                </Button>

                <Link to={`/officer/resolution/${id}`} className="block">
                  <Button className="w-full bg-[#145C38] hover:bg-[#0f4529] text-white">
                    {t("Mark as Resolved")}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
