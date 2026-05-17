import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { grievanceService } from "../../services/api";
import api from "../../services/api";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "./ui/table";
import { Badge } from "./ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "./ui/select";
import { Input } from "./ui/input";
import { LogOut, User, Scale, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import NotificationBell from "./NotificationBell";

const SORT_OPTIONS = [
  { value: '-createdAt', labelKey: 'Newest First' },
  { value: 'createdAt',  labelKey: 'Oldest First' },
  { value: '-priority',  labelKey: 'By Priority' },
];

const OUTCOME_LABEL = {
  uphold: 'Uphold',
  rework: 'Order Re-work',
  reassign: 'Reassign & Escalate',
};

export default function AppellateDashboard() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();

  const [tab, setTab] = useState('pending'); // 'pending' or 'submitted'
  const [appeals, setAppeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsData, setStatsData] = useState({ total: 0, pending: 0, resolved: 0, escalated: 0, pendingReview: 0, submittedDecisions: 0 });

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState('-createdAt');

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(id);
  }, [searchTerm]);

  const queryParams = useMemo(() => {
    const p = { reviewed: tab === 'submitted' ? 'true' : 'false', sort: sortBy };
    if (debouncedSearch) p.search = debouncedSearch;
    return p;
  }, [tab, sortBy, debouncedSearch]);

  useEffect(() => {
    let cancelled = false;
    const fetchAppeals = async () => {
      setLoading(true);
      try {
        const res = await grievanceService.getAll(queryParams);
        if (cancelled) return;
        setAppeals(res.data.data.map(g => ({
          id: g._id,
          citizen: g.citizenId?.name || t('Unknown'),
          subject: g.subject,
          category: g.category,
          escalationDate: new Date(g.updatedAt).toLocaleDateString(),
          status: g.status,
          previousResolution: g.feedback?.comments || t('Awaiting Review'),
          rating: g.feedback?.rating,
          decision: g.appellateDecision,
        })));
      } catch (err) {
        if (!cancelled) console.error("Failed to load escalated grievances", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchAppeals();
    return () => { cancelled = true; };
  }, [queryParams, t]);

  useEffect(() => {
    let cancelled = false;
    const fetchStats = async () => {
      try {
        const res = await api.get('/grievances/stats/dashboard');
        if (!cancelled) setStatsData(res.data.data);
      } catch (err) {
        if (!cancelled) console.error(err);
      }
    };
    fetchStats();
  }, []);

  const stats = [
    { label: t("Total Appeals"),       value: statsData.escalated,                              color: "bg-purple-500" },
    { label: t("Pending Review"),      value: statsData.pendingReview ?? 0,                     color: "bg-[#ff9800]" },
    { label: t("Submitted Decisions"), value: statsData.submittedDecisions ?? 0,                color: "bg-[#4caf50]" },
    { label: t("Closed"),              value: statsData.resolved,                               color: "bg-blue-500" },
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <div className="bg-[#5c2684] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Scale className="h-8 w-8" />
              <div>
                <h1 className="text-2xl font-semibold">{t("Appellate Authority Dashboard")}</h1>
                <p className="text-sm opacity-90">{t("Higher Authority Review Panel")}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <LanguageSwitcher className="bg-white/10 text-white border-transparent hover:bg-white/20" />
              <NotificationBell />
              <Link to="/profile">
                <Button variant="ghost" className="text-white hover:bg-white/20"><User className="h-5 w-5" /></Button>
              </Link>
              <Button variant="ghost" onClick={logout} className="text-white hover:bg-white/20"><LogOut className="h-5 w-5" /></Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => (
            <Card key={index} className="border-2">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
                    <p className="text-3xl font-bold">{stat.value}</p>
                  </div>
                  <div className={`w-12 h-12 ${stat.color} rounded-full`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-2 mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t("Search by subject, description, or address...")}
                  className="pl-9 h-12"
                />
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{t(o.labelKey)}</SelectItem>)}
                </SelectContent>
              </Select>
              {(searchTerm || sortBy !== '-createdAt') && (
                <Button variant="ghost" onClick={() => { setSearchTerm(''); setSortBy('-createdAt'); }} className="h-12">
                  {t("Clear filters")}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid w-full md:w-96 grid-cols-2 mb-4">
            <TabsTrigger value="pending">{t("Pending Review")} ({statsData.pendingReview ?? 0})</TabsTrigger>
            <TabsTrigger value="submitted">{t("Submitted Decisions")} ({statsData.submittedDecisions ?? 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            <Card className="border-2">
              <CardHeader>
                <CardTitle>{t("Escalated Grievances for Review")}</CardTitle>
                <p className="text-sm text-gray-600">
                  {t("Cases marked as \"Not Satisfied\" by citizens requiring higher authority review")}
                </p>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("Grievance ID")}</TableHead>
                      <TableHead>{t("Citizen Name")}</TableHead>
                      <TableHead>{t("Subject")}</TableHead>
                      <TableHead>{t("Category")}</TableHead>
                      <TableHead>{t("Escalation Date")}</TableHead>
                      <TableHead>{t("Citizen Feedback")}</TableHead>
                      <TableHead>{t("Actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8">{t("Loading...")}</TableCell></TableRow>
                    ) : appeals.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">{t("No escalated grievances found.")}</TableCell></TableRow>
                    ) : (
                      appeals.map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="font-medium">{a.id.substring(0, 8)}…</TableCell>
                          <TableCell>{a.citizen}</TableCell>
                          <TableCell className="max-w-xs truncate">{a.subject || '—'}</TableCell>
                          <TableCell>{t(a.category)}</TableCell>
                          <TableCell>{a.escalationDate}</TableCell>
                          <TableCell className="max-w-xs truncate">
                            {a.rating ? `★${a.rating}/5 · ` : ''}{a.previousResolution}
                          </TableCell>
                          <TableCell>
                            <Link to={`/appellate/review/${a.id}`}>
                              <Button size="sm" className="bg-[#5c2684] hover:bg-[#4a1f69] text-white">
                                {t("Review Case")}
                              </Button>
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="submitted">
            <Card className="border-2">
              <CardHeader>
                <CardTitle>{t("Submitted Decisions")}</CardTitle>
                <p className="text-sm text-gray-600">
                  {t("Appeals you have already ruled on")}
                </p>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("Grievance ID")}</TableHead>
                      <TableHead>{t("Citizen Name")}</TableHead>
                      <TableHead>{t("Subject")}</TableHead>
                      <TableHead>{t("Decision")}</TableHead>
                      <TableHead>{t("Decided On")}</TableHead>
                      <TableHead>{t("Status")}</TableHead>
                      <TableHead>{t("Actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8">{t("Loading...")}</TableCell></TableRow>
                    ) : appeals.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">{t("No decisions submitted yet.")}</TableCell></TableRow>
                    ) : (
                      appeals.map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="font-medium">{a.id.substring(0, 8)}…</TableCell>
                          <TableCell>{a.citizen}</TableCell>
                          <TableCell className="max-w-xs truncate">{a.subject || '—'}</TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {t(OUTCOME_LABEL[a.decision?.outcome] || 'Reviewed')}
                            </Badge>
                          </TableCell>
                          <TableCell>{a.decision?.decidedAt ? new Date(a.decision.decidedAt).toLocaleDateString() : '—'}</TableCell>
                          <TableCell><Badge>{t(a.status)}</Badge></TableCell>
                          <TableCell>
                            <Link to={`/appellate/review/${a.id}`}>
                              <Button size="sm" variant="outline">{t("View")}</Button>
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="border-2 mt-6 bg-purple-50">
          <CardContent className="p-6">
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <Scale className="h-5 w-5 text-purple-600" />
              {t("Appellate Review Guidelines")}
            </h4>
            <ul className="space-y-1 text-sm text-gray-700">
              <li>• {t("Review citizen feedback and previous action history thoroughly")}</li>
              <li>• {t("Conduct independent assessment if required")}</li>
              <li>• {t("Authority to overrule previous decisions and order re-work")}</li>
              <li>• {t("Final decision is binding on all parties")}</li>
              <li>• {t("Target: Complete review within 7 working days")}</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
