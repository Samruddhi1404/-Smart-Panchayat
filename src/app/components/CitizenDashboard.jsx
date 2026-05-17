import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { grievanceService } from "../../services/api";
import api from "../../services/api";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  FileText,
  LogOut,
  User,
  LayoutDashboard,
  Settings,
  HelpCircle,
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  ShieldAlert,
  Search,
} from "lucide-react";
import { motion } from "motion/react";
import LanguageSwitcher from "./LanguageSwitcher";
import { useTranslation } from "react-i18next";
import NotificationBell from "./NotificationBell";

const STATUS_FILTERS = [
  { value: "all", labelKey: "All Status" },
  { value: "Pending", labelKey: "Pending" },
  { value: "In Progress", labelKey: "In Progress" },
  { value: "Resolved", labelKey: "Resolved" },
  { value: "Escalated", labelKey: "Escalated" },
];

export default function CitizenDashboard() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsData, setStatsData] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0, escalated: 0 });
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Debounced search → params change → useEffect refetch.
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(id);
  }, [searchTerm]);

  const queryParams = useMemo(() => {
    const p = {};
    if (debouncedSearch) p.search = debouncedSearch;
    if (statusFilter && statusFilter !== "all") p.status = statusFilter;
    return p;
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    const fetchGrievances = async () => {
      setLoading(true);
      try {
        const res = await grievanceService.getAll(queryParams);
        if (cancelled) return;
        setComplaints(res.data.data.map(g => ({
          id: g._id,
          subject: g.subject,
          category: g.category,
          status: g.status,
          priority: g.priority,
          date: g.createdAt,
          raw: g,
        })));
      } catch (err) {
        if (!cancelled) console.error("Failed to fetch grievances", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchGrievances();
    return () => { cancelled = true; };
  }, [queryParams]);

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
    { key: "all",        label: t("Total Complaints"), value: statsData.total,      color: "from-blue-500 to-indigo-600", icon: BarChart3,    bg: "bg-blue-50 text-blue-600" },
    { key: "Pending",    label: t("Pending"),          value: statsData.pending,    color: "from-amber-400 to-orange-500", icon: AlertCircle,  bg: "bg-amber-50 text-amber-600" },
    { key: "In Progress",label: t("In Progress"),      value: statsData.inProgress, color: "from-sky-400 to-blue-500",     icon: Clock,        bg: "bg-sky-50 text-sky-600" },
    { key: "Resolved",   label: t("Resolved"),         value: statsData.resolved,   color: "from-emerald-400 to-green-600", icon: CheckCircle2, bg: "bg-emerald-50 text-emerald-600" },
    { key: "Escalated",  label: t("Escalated"),        value: statsData.escalated,  color: "from-red-500 to-rose-600",     icon: ShieldAlert,  bg: "bg-red-50 text-red-600" },
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case "Pending":     return "bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-200";
      case "In Progress": return "bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200";
      case "Resolved":    return "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-emerald-200";
      case "Escalated":   return "bg-red-100 text-red-700 hover:bg-red-200 border-red-200";
      default:            return "bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-200";
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "high":   case "High":   return "text-red-600 border-red-200 bg-red-50";
      case "urgent": case "Urgent": return "text-red-700 border-red-300 bg-red-100";
      case "medium": case "Medium": return "text-amber-600 border-amber-200 bg-amber-50";
      case "low":    case "Low":    return "text-emerald-600 border-emerald-200 bg-emerald-50";
      default: return "";
    }
  };

  const containerVariants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
  const itemVariants = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } } };

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans">
      <aside className="w-72 bg-white border-r border-slate-200 hidden md:flex flex-col shadow-sm relative z-10">
        <div className="h-20 flex items-center gap-3 px-6 border-b border-slate-100">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl shadow-lg shadow-emerald-200 flex items-center justify-center">
            <span className="text-white text-xl">🏛️</span>
          </div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-emerald-700 to-green-600 bg-clip-text text-transparent">
            {t("app_title")}
          </h1>
        </div>

        <div className="py-6 px-4 flex-1">
          <p className="px-2 pt-2 text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">{t("Dashboard Menu")}</p>
          <nav className="space-y-1.5">
            <Button variant="ghost" className="w-full justify-start bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium">
              <LayoutDashboard className="mr-3 h-5 w-5" />
              {t("Overview")}
            </Button>
            <Link to="/citizen/my-complaints">
              <Button variant="ghost" className="w-full justify-start text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium">
                <FileText className="mr-3 h-5 w-5" />
                {t("My Complaints")}
              </Button>
            </Link>
          </nav>

          <p className="px-2 pt-2 text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 mt-10">{t("Settings")}</p>
          <nav className="space-y-1.5">
            <Link to="/profile">
              <Button variant="ghost" className="w-full justify-start text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium">
                <User className="mr-3 h-5 w-5" />
                {t("Profile")}
              </Button>
            </Link>
            <Link to="/settings">
              <Button variant="ghost" className="w-full justify-start text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium">
                <Settings className="mr-3 h-5 w-5" />
                {t("Preferences")}
              </Button>
            </Link>
            <Link to="/help">
              <Button variant="ghost" className="w-full justify-start text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium">
                <HelpCircle className="mr-3 h-5 w-5" />
                {t("Help & Support")}
              </Button>
            </Link>
          </nav>
        </div>

        <div className="p-4 border-t border-slate-100">
          <Button onClick={logout} variant="ghost" className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700 font-medium">
            <LogOut className="mr-3 h-5 w-5" />
            {t("Sign Out")}
          </Button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-400/5 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
        <div className="absolute top-1/2 left-0 w-[400px] h-[400px] bg-blue-400/5 rounded-full blur-3xl -z-10 -translate-x-1/2 pointer-events-none"></div>

        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200/50 flex items-center justify-between px-6 lg:px-10 sticky top-0 z-30">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">{t("Welcome back")}, {user?.name || t("Citizen")}! 👋</h2>
            <p className="text-sm text-slate-500 font-medium">{t("Here's what's happening with your grievances today")}.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block">
              <LanguageSwitcher className="bg-slate-50 text-slate-700 border-none hover:bg-slate-100" />
            </div>
            <NotificationBell />
            <div className="h-8 w-px bg-slate-200 mx-2 hidden sm:block"></div>
            <Button variant="ghost" className="p-1 pr-3 hover:bg-slate-50 rounded-full border border-slate-200 shadow-sm hidden sm:flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-sm">
                {(user?.name || "C").substring(0, 1)}
              </div>
              <span className="text-sm font-semibold text-slate-700">{user?.name || t("Citizen")}</span>
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
                  <LayoutDashboard size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">{t("Quick Overview")}</h3>
                  <p className="text-xs text-slate-500">{t("Live statistics of your submitted complaints")}</p>
                </div>
              </div>
              <Link to="/citizen/raise-grievance">
                <Button className="w-full sm:w-auto bg-gradient-to-r from-emerald-600 to-green-500 hover:from-emerald-700 hover:to-green-600 text-white shadow-md shadow-emerald-500/20 rounded-xl px-6 font-semibold border-none transition-all hover:scale-[1.02]">
                  <PlusCircle className="mr-2 h-5 w-5" />
                  {t("New Grievance")}
                </Button>
              </Link>
            </div>

            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4"
            >
              {stats.map((stat) => {
                const active = statusFilter === stat.key;
                return (
                  <motion.div key={stat.key} variants={itemVariants} className="h-full">
                    <button
                      type="button"
                      onClick={() => setStatusFilter(stat.key)}
                      className="w-full h-full text-left"
                      aria-pressed={active}
                    >
                      <Card className={`h-full border-none shadow-sm hover:shadow-md transition-all bg-white overflow-hidden relative group cursor-pointer ${active ? 'ring-2 ring-emerald-500' : ''}`}>
                        <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b ${stat.color}`}></div>
                        <CardContent className="p-4 lg:p-5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="text-xs lg:text-sm font-semibold text-slate-500 mb-1 truncate">{stat.label}</p>
                              <h4 className="text-2xl lg:text-3xl font-extrabold text-slate-800 tracking-tight">{stat.value}</h4>
                            </div>
                            <div className={`shrink-0 w-10 h-10 lg:w-12 lg:h-12 ${stat.bg} rounded-xl flex items-center justify-center transform group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}>
                              <stat.icon className="h-5 w-5 lg:h-6 lg:w-6" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </button>
                  </motion.div>
                );
              })}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.4 }}>
              <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <CardTitle className="text-lg font-bold text-slate-800">{t("Recent Complaints")}</CardTitle>
                      <CardDescription className="text-slate-500">{t("Track and manage your submitted grievances")}</CardDescription>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                      <div className="relative flex-1 lg:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          placeholder={t("Search by subject, description, or address...")}
                          className="pl-9 h-10"
                        />
                      </div>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="h-10 w-full sm:w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_FILTERS.map(opt => (
                            <SelectItem key={opt.value} value={opt.value}>{t(opt.labelKey)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50/80">
                      <TableRow className="hover:bg-transparent border-slate-200">
                        <TableHead className="font-semibold text-slate-600">{t("ID & Details")}</TableHead>
                        <TableHead className="font-semibold text-slate-600">{t("Category")}</TableHead>
                        <TableHead className="font-semibold text-slate-600">{t("Status")}</TableHead>
                        <TableHead className="font-semibold text-slate-600">{t("Priority")}</TableHead>
                        <TableHead className="font-semibold text-slate-600 whitespace-nowrap">{t("Date Filed")}</TableHead>
                        <TableHead className="font-semibold text-slate-600 w-24">{t("Actions")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow><TableCell colSpan={6} className="text-center py-8">{t("Loading...")}</TableCell></TableRow>
                      ) : complaints.length === 0 ? (
                        <TableRow><TableCell colSpan={6} className="text-center py-8 text-slate-500">{t("No complaints found.")}</TableCell></TableRow>
                      ) : (
                        complaints.map((c) => (
                          <TableRow key={c.id} className="hover:bg-slate-50/80 transition-colors border-slate-100 group">
                            <TableCell>
                              <div className="font-bold text-slate-700">{c.id.substring(0, 8)}…</div>
                              <div className="text-xs text-slate-400 mt-0.5 max-w-xs truncate">{c.subject || (c.raw?.location?.address || 'N/A').substring(0, 30)}</div>
                            </TableCell>
                            <TableCell>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium bg-slate-100 text-slate-700 border border-slate-200">
                                {t(c.category)}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={`px-2.5 py-1 text-[13px] border ${getStatusColor(c.status)}`}>{t(c.status)}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={`px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${getPriorityColor(c.priority)}`}>{t(c.priority)}</Badge>
                            </TableCell>
                            <TableCell className="text-slate-600 font-medium whitespace-nowrap">
                              {new Date(c.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </TableCell>
                            <TableCell className="w-24">
                              <Link to={`/citizen/track-complaint?id=${c.id}`}>
                                <Button size="sm" variant="ghost" className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-semibold px-3">
                                  {t("View")}
                                  <span className="ml-1">→</span>
                                </Button>
                              </Link>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}
