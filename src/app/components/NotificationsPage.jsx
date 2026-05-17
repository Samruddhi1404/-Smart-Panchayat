import { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { notificationService } from "../../services/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "./ui/select";
import {
  ArrowLeft, Bell, CheckCircle2, AlertTriangle, FileText, MessageSquare, Scale, UserCheck,
} from "lucide-react";
import LanguageSwitcher from "./LanguageSwitcher";

const ICON_FOR_TYPE = {
  registration: FileText,
  assignment: UserCheck,
  resolution: CheckCircle2,
  feedback: MessageSquare,
  escalation: Scale,
  general: AlertTriangle,
};

const TYPE_FILTERS = [
  { value: 'all',          labelKey: 'All Types' },
  { value: 'registration', labelKey: 'Registration' },
  { value: 'assignment',   labelKey: 'Assignment' },
  { value: 'resolution',   labelKey: 'Resolution' },
  { value: 'feedback',     labelKey: 'Feedback' },
  { value: 'escalation',   labelKey: 'Escalation' },
  { value: 'general',      labelKey: 'General' },
];

const grievancePathForRole = (role, grievanceId) => {
  if (!grievanceId) return null;
  if (role === 'officer' || role === 'admin') return `/officer/grievance/${grievanceId}`;
  if (role === 'appellate') return `/appellate/review/${grievanceId}`;
  return `/citizen/track-complaint?id=${grievanceId}`;
};

const homeForRole = (role) => {
  if (role === 'officer' || role === 'admin') return '/officer/dashboard';
  if (role === 'appellate') return '/appellate/dashboard';
  return '/citizen/dashboard';
};

export default function NotificationsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all'); // 'all' | 'unread'
  const [typeFilter, setTypeFilter] = useState('all');

  const queryParams = useMemo(() => {
    const p = { limit: 100 };
    if (tab === 'unread') p.unread = 'true';
    if (typeFilter !== 'all') p.type = typeFilter;
    return p;
  }, [tab, typeFilter]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationService.list(queryParams);
      setNotifications(res.data.data || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      // 401 handled globally; show empty list on other errors.
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [queryParams]);

  useEffect(() => { refresh(); }, [refresh]);

  const handleClick = async (n) => {
    if (!n.isRead) {
      try {
        await notificationService.markRead(n._id);
        setNotifications((prev) => prev.map((x) => x._id === n._id ? { ...x, isRead: true } : x));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) { /* non-fatal */ }
    }
    const path = grievancePathForRole(user?.role, n.relatedGrievance);
    if (path) navigate(path);
  };

  const handleMarkAll = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) { /* non-fatal */ }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-[#1E7F4E] text-white py-4">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link to={homeForRole(user?.role)} className="flex items-center gap-2 text-white hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            <span>{t('Back to Dashboard')}</span>
          </Link>
          <LanguageSwitcher className="bg-white/20 text-white border-transparent hover:bg-white/30" />
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-xl">{t('Notifications')}</CardTitle>
                  <p className="text-sm text-slate-500">
                    {unreadCount > 0 ? t('You have {{count}} unread notification(s)', { count: unreadCount }) : t('All caught up.')}
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="h-10 w-full sm:w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TYPE_FILTERS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{t(o.labelKey)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  onClick={handleMarkAll}
                  disabled={unreadCount === 0}
                  className="h-10"
                >
                  {t('Mark all read')}
                </Button>
              </div>
            </div>

            <Tabs value={tab} onValueChange={setTab} className="mt-4">
              <TabsList className="grid w-full sm:w-72 grid-cols-2">
                <TabsTrigger value="all">{t('All')}</TabsTrigger>
                <TabsTrigger value="unread">{t('Unread')} ({unreadCount})</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12 text-slate-500">{t('Loading...')}</div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-12 text-slate-500">{t('No notifications')}</div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {notifications.map((n) => {
                  const Icon = ICON_FOR_TYPE[n.type] || ICON_FOR_TYPE.general;
                  return (
                    <li key={n._id}>
                      <button
                        onClick={() => handleClick(n)}
                        className={`w-full text-left flex items-start gap-3 py-4 px-2 hover:bg-slate-50 transition-colors ${!n.isRead ? 'bg-emerald-50/40' : ''}`}
                      >
                        <div className={`mt-0.5 rounded-full p-2 ${!n.isRead ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold text-slate-800 text-sm truncate">{n.title}</p>
                            <span className="text-xs text-slate-400 whitespace-nowrap">{new Date(n.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{n.message}</p>
                        </div>
                        {!n.isRead && <span className="w-2 h-2 mt-2 bg-emerald-500 rounded-full flex-shrink-0" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
