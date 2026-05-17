import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { useTranslation } from "react-i18next";
import { notificationService } from "../../services/api";
import { Button } from "./ui/button";
import { useAuth } from "../contexts/AuthContext";

const POLL_INTERVAL_MS = 30_000;

export default function NotificationBell() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const pollHandle = useRef(null);

  // Only pull the unread count — the list itself is shown on the full
  // /notifications page, so a single small request is enough to keep the
  // badge accurate.
  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const res = await notificationService.list({ limit: 1 });
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      // 401 handled globally by the api interceptor; stay quiet on other errors.
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    refresh();
    pollHandle.current = setInterval(refresh, POLL_INTERVAL_MS);
    // Other pages can fire this event to force an immediate refresh — e.g. the
    // password-change handler in ProfilePage.
    const onForceRefresh = () => refresh();
    window.addEventListener('notifications:refresh', onForceRefresh);
    return () => {
      if (pollHandle.current) clearInterval(pollHandle.current);
      window.removeEventListener('notifications:refresh', onForceRefresh);
    };
  }, [user, refresh]);

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => navigate('/notifications')}
      className="relative text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full"
      aria-label={t('Notifications')}
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full border-2 border-white flex items-center justify-center">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Button>
  );
}
