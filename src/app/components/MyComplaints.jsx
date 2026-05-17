import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { grievanceService } from "../../services/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "./ui/table";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "./ui/select";
import { ArrowLeft, Search, FileText, PlusCircle } from "lucide-react";
import LanguageSwitcher from "./LanguageSwitcher";

const STATUS_FILTERS = [
  { value: "all", labelKey: "All Status" },
  { value: "Pending", labelKey: "Pending" },
  { value: "In Progress", labelKey: "In Progress" },
  { value: "Resolved", labelKey: "Resolved" },
  { value: "Escalated", labelKey: "Escalated" },
];

const SORT_OPTIONS = [
  { value: "-createdAt", labelKey: "Newest First" },
  { value: "createdAt", labelKey: "Oldest First" },
  { value: "-priority", labelKey: "By Priority" },
];

const statusColor = (s) => {
  switch (s) {
    case "Pending":     return "bg-amber-100 text-amber-700 border-amber-200";
    case "In Progress": return "bg-blue-100 text-blue-700 border-blue-200";
    case "Resolved":    return "bg-emerald-100 text-emerald-700 border-emerald-200";
    case "Escalated":   return "bg-red-100 text-red-700 border-red-200";
    default:            return "bg-gray-100 text-gray-700 border-gray-200";
  }
};

const priorityColor = (p) => {
  switch ((p || "").toLowerCase()) {
    case "urgent": return "text-red-700 border-red-300 bg-red-100";
    case "high":   return "text-red-600 border-red-200 bg-red-50";
    case "medium": return "text-amber-600 border-amber-200 bg-amber-50";
    case "low":    return "text-emerald-600 border-emerald-200 bg-emerald-50";
    default: return "";
  }
};

export default function MyComplaints() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("-createdAt");

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(id);
  }, [searchTerm]);

  const queryParams = useMemo(() => {
    const p = { sort: sortBy, limit: 100 };
    if (debouncedSearch) p.search = debouncedSearch;
    if (statusFilter !== "all") p.status = statusFilter;
    return p;
  }, [debouncedSearch, statusFilter, sortBy]);

  useEffect(() => {
    let cancelled = false;
    const fetch = async () => {
      setLoading(true);
      try {
        const res = await grievanceService.getAll(queryParams);
        if (!cancelled) setComplaints(res.data.data || []);
      } catch (err) {
        if (!cancelled) setComplaints([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetch();
    return () => { cancelled = true; };
  }, [queryParams]);

  const anyFilterActive = searchTerm || statusFilter !== "all" || sortBy !== "-createdAt";

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-[#1E7F4E] text-white py-4">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <button onClick={() => navigate('/citizen/dashboard')} className="flex items-center gap-2 text-white hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            <span>{t('Back to Dashboard')}</span>
          </button>
          <LanguageSwitcher className="bg-white/20 text-white border-transparent hover:bg-white/30" />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-xl">{t('My Complaints')}</CardTitle>
                  <p className="text-sm text-slate-500">
                    {t('All complaints filed under your account.')}
                  </p>
                </div>
              </div>
              <Link to="/citizen/raise-grievance">
                <Button className="bg-gradient-to-r from-emerald-600 to-green-500 hover:from-emerald-700 hover:to-green-600 text-white shadow-md rounded-xl px-5 font-semibold border-none">
                  <PlusCircle className="mr-2 h-5 w-5" />
                  {t('New Grievance')}
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('Search by subject, description, or address...')}
                  className="pl-9 h-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-10 w-full sm:w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_FILTERS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{t(o.labelKey)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-10 w-full sm:w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{t(o.labelKey)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {anyFilterActive && (
                <Button
                  variant="ghost"
                  onClick={() => { setSearchTerm(''); setStatusFilter('all'); setSortBy('-createdAt'); }}
                  className="h-10"
                >
                  {t('Clear filters')}
                </Button>
              )}
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50/80">
                  <TableRow className="hover:bg-transparent border-slate-200">
                    <TableHead className="font-semibold text-slate-600">{t('ID & Details')}</TableHead>
                    <TableHead className="font-semibold text-slate-600">{t('Category')}</TableHead>
                    <TableHead className="font-semibold text-slate-600">{t('Status')}</TableHead>
                    <TableHead className="font-semibold text-slate-600">{t('Priority')}</TableHead>
                    <TableHead className="font-semibold text-slate-600">{t('Date Filed')}</TableHead>
                    <TableHead className="text-right font-semibold text-slate-600">{t('Actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-12 text-slate-500">{t('Loading...')}</TableCell></TableRow>
                  ) : complaints.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-12">
                        <div className="text-slate-500 mb-3">{t('No complaints found.')}</div>
                        {!anyFilterActive && (
                          <Link to="/citizen/raise-grievance">
                            <Button className="bg-[#1E7F4E] hover:bg-[#145C38] text-white">
                              <PlusCircle className="mr-2 h-4 w-4" />
                              {t('Raise a Complaint')}
                            </Button>
                          </Link>
                        )}
                      </TableCell>
                    </TableRow>
                  ) : (
                    complaints.map((c) => (
                      <TableRow key={c._id} className="hover:bg-slate-50/80 border-slate-100 group">
                        <TableCell>
                          <div className="font-bold text-slate-700">{c._id.substring(0, 8)}…</div>
                          <div className="text-xs text-slate-500 mt-0.5 max-w-md truncate">{c.subject}</div>
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium bg-slate-100 text-slate-700 border border-slate-200">
                            {t(c.category)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`px-2.5 py-1 text-[13px] border ${statusColor(c.status)}`}>{t(c.status)}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${priorityColor(c.priority)}`}>{t(c.priority)}</Badge>
                        </TableCell>
                        <TableCell className="text-slate-600 font-medium">
                          {new Date(c.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </TableCell>
                        <TableCell className="text-right">
                          <Link to={`/citizen/track-complaint?id=${c._id}`}>
                            <Button size="sm" variant="ghost" className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 font-semibold">
                              {t('View')}
                              <span className="ml-1 opacity-0 group-hover:opacity-100 transition-all">→</span>
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {!loading && complaints.length > 0 && (
              <p className="mt-4 text-xs text-slate-400">
                {t('Showing')} {complaints.length} {complaints.length === 1 ? t('complaint') : t('complaints')}
                {anyFilterActive ? ` (${t('filtered')})` : ''}.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
