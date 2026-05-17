import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { grievanceService } from "../../services/api";
import api from "../../services/api";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "./ui/table";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "./ui/select";
import { LogOut, User, AlertCircle, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import NotificationBell from "./NotificationBell";

const CATEGORIES = [
  { value: 'all', labelKey: 'All Categories' },
  { value: 'road', labelKey: 'Road & Infrastructure' },
  { value: 'water', labelKey: 'Water Supply' },
  { value: 'electricity', labelKey: 'Electricity' },
  { value: 'sanitation', labelKey: 'Sanitation & Cleanliness' },
  { value: 'drainage', labelKey: 'Drainage' },
  { value: 'street-light', labelKey: 'Street Lights' },
  { value: 'health', labelKey: 'Public Health' },
  { value: 'other', labelKey: 'Other' },
];

const STATUSES = [
  { value: 'all', labelKey: 'All Status' },
  { value: 'Pending', labelKey: 'Pending' },
  { value: 'In Progress', labelKey: 'In Progress' },
  { value: 'Resolved', labelKey: 'Resolved' },
  { value: 'Escalated', labelKey: 'Escalated' },
];

const PRIORITIES = [
  { value: 'all', labelKey: 'All Priorities' },
  { value: 'urgent', labelKey: 'Urgent' },
  { value: 'high', labelKey: 'High' },
  { value: 'medium', labelKey: 'Medium' },
  { value: 'low', labelKey: 'Low' },
];

export default function OfficerDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsData, setStatsData] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0, escalated: 0 });

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(id);
  }, [searchTerm]);

  const queryParams = useMemo(() => {
    const p = {};
    if (debouncedSearch) p.search = debouncedSearch;
    if (category !== 'all') p.category = category;
    if (status !== 'all') p.status = status;
    if (priority !== 'all') p.priority = priority;
    return p;
  }, [debouncedSearch, category, status, priority]);

  useEffect(() => {
    let cancelled = false;
    const fetchGrievances = async () => {
      setLoading(true);
      try {
        const res = await grievanceService.getAll(queryParams);
        if (cancelled) return;
        setComplaints(res.data.data.map(g => ({
          id: g._id,
          citizen: g.citizenId?.name || t('Unknown'),
          subject: g.subject,
          category: g.category,
          status: g.status,
          priority: g.priority,
          deadline: g.deadline ? new Date(g.deadline).toLocaleDateString() : '—',
          overdue: g.isOverdue,
        })));
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to load grievances", err);
        if (err.response && err.response.status === 401) navigate('/officer/login');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchGrievances();
    return () => { cancelled = true; };
  }, [queryParams, navigate, t]);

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
    return () => { cancelled = true; };
  }, []);

  const stats = [
    { key: 'all',         label: t("Total Complaints"),    value: statsData.total,      color: "bg-blue-500" },
    { key: 'Pending',     label: t("Pending"),             value: statsData.pending,    color: "bg-[#ff9800]" },
    { key: 'In Progress', label: t("In Progress"),         value: statsData.inProgress, color: "bg-[#2196f3]" },
    { key: 'Escalated',   label: t("Overdue/Escalated"),   value: statsData.escalated,  color: "bg-red-500" },
  ];

  const getStatusColor = (s) => {
    switch (s) {
      case "Pending":     return "bg-[#ff9800] text-white";
      case "In Progress": return "bg-[#2196f3] text-white";
      case "Resolved":    return "bg-[#4caf50] text-white";
      case "Escalated":   return "bg-red-600 text-white";
      default: return "bg-gray-500 text-white";
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <div className="bg-[#145C38] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-semibold">{t("Panchayat Officer Dashboard")}</h1>
              <p className="text-sm opacity-90">{t("Officer:")} {user?.name || t("Officer")} {user?.panchayatWard ? `| ${user.panchayatWard}` : ''}</p>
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
          {stats.map((stat) => {
            const active = status === stat.key;
            return (
              <button
                key={stat.key}
                type="button"
                onClick={() => setStatus(stat.key)}
                aria-pressed={active}
                className="text-left"
              >
                <Card className={`border-2 hover:shadow-md transition-shadow cursor-pointer ${active ? 'border-[#1E7F4E] ring-2 ring-[#1E7F4E]/20' : ''}`}>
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
              </button>
            );
          })}
        </div>

        <Card className="border-2 mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="md:col-span-2 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t("Search by subject, description, address, or citizen ID...")}
                  className="pl-9 h-12"
                />
              </div>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-12"><SelectValue placeholder={t("Filter by Category")} /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{t(c.labelKey)}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-12"><SelectValue placeholder={t("Filter by Status")} /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{t(s.labelKey)}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="h-12"><SelectValue placeholder={t("Filter by Priority")} /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{t(p.labelKey)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {(searchTerm || category !== 'all' || status !== 'all' || priority !== 'all') && (
              <div className="mt-3 flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setSearchTerm(''); setCategory('all'); setStatus('all'); setPriority('all'); }}
                  className="text-gray-600"
                >
                  {t("Clear filters")}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-2">
          <CardHeader>
            <CardTitle>{t("Assigned Complaints")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Grievance ID")}</TableHead>
                  <TableHead>{t("Citizen Name")}</TableHead>
                  <TableHead>{t("Subject")}</TableHead>
                  <TableHead>{t("Category")}</TableHead>
                  <TableHead>{t("Status")}</TableHead>
                  <TableHead>{t("Priority")}</TableHead>
                  <TableHead>{t("Deadline")}</TableHead>
                  <TableHead>{t("Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={8} className="text-center py-8">{t("Loading...")}</TableCell></TableRow>
                ) : complaints.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-500">{t("No complaints found.")}</TableCell></TableRow>
                ) : (
                  complaints.map((c) => (
                    <TableRow key={c.id} className={c.overdue ? "bg-red-50" : ""}>
                      <TableCell className="font-medium">
                        {c.id.substring(0, 8)}…
                        {c.overdue && <AlertCircle className="inline ml-2 h-4 w-4 text-red-500" />}
                      </TableCell>
                      <TableCell>{c.citizen}</TableCell>
                      <TableCell className="max-w-xs truncate">{c.subject || '—'}</TableCell>
                      <TableCell>{t(c.category)}</TableCell>
                      <TableCell><Badge className={getStatusColor(c.status)}>{t(c.status)}</Badge></TableCell>
                      <TableCell><Badge variant="outline">{t(c.priority)}</Badge></TableCell>
                      <TableCell className={c.overdue ? "text-red-600 font-medium" : ""}>{c.deadline}</TableCell>
                      <TableCell>
                        <Link to={`/officer/grievance/${c.id}`}>
                          <Button size="sm" variant="outline" className="text-[#1E7F4E] border-[#1E7F4E]">
                            {t("View Details")}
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
      </div>
    </div>
  );
}
