import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useAuth } from "../contexts/AuthContext";
import { userService } from "../../services/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "./ui/select";
import { ArrowLeft, Bell, Globe, User as UserIcon, HelpCircle } from "lucide-react";

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'mr', label: 'मराठी (Marathi)' },
];

const homeForRole = (role) => {
  if (role === 'officer' || role === 'admin') return '/officer/dashboard';
  if (role === 'appellate') return '/appellate/dashboard';
  return '/citizen/dashboard';
};

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const [language, setLanguage] = useState(user?.languagePreference || i18n.language || 'en');
  const [notifSms, setNotifSms] = useState(user?.notificationPreferences?.sms !== false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLanguage(user.languagePreference || 'en');
    setNotifSms(user.notificationPreferences?.sms !== false);
  }, [user]);

  const save = async (overrides = {}) => {
    setSaving(true);
    try {
      const next = {
        languagePreference: overrides.language ?? language,
        notificationPreferences: {
          sms: overrides.sms ?? notifSms,
          // Preserve any previously-set email preference; UI no longer exposes it.
          email: user?.notificationPreferences?.email !== false,
        },
      };
      const form = new FormData();
      form.append('languagePreference', next.languagePreference);
      form.append('notificationPreferences', JSON.stringify(next.notificationPreferences));
      await userService.updateProfile(form);
      await refreshUser();
      if (overrides.language) {
        i18n.changeLanguage(overrides.language);
        localStorage.setItem('i18nextLng', overrides.language);
      }
      toast.success(t('Preferences saved'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('Failed to save preferences'));
    } finally {
      setSaving(false);
    }
  };

  const onLanguageChange = (val) => {
    setLanguage(val);
    save({ language: val });
  };

  const onSmsToggle = (val) => {
    setNotifSms(val);
    save({ sms: val });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-[#1E7F4E] text-white py-4">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <button onClick={() => navigate(homeForRole(user?.role))} className="flex items-center gap-2 text-white hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            <span>{t('Back to Dashboard')}</span>
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Globe className="h-5 w-5" /> {t('Language')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Label className="text-sm text-slate-600">{t('Choose your preferred language. Saved to your account and applied across sessions.')}</Label>
            <div className="mt-2 max-w-xs">
              <Select value={language} onValueChange={onLanguageChange} disabled={saving}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Bell className="h-5 w-5" /> {t('Notification Channels')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
              <div>
                <p className="font-medium text-slate-800">{t('SMS notifications')}</p>
                <p className="text-xs text-slate-500">{t('Status updates via SMS on your registered phone.')}</p>
              </div>
              <Switch checked={notifSms} onCheckedChange={onSmsToggle} disabled={saving} />
            </div>
            <p className="text-xs text-slate-400">{t('In-app notifications are always on.')}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('More')}</CardTitle>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-3">
            <Link to="/profile">
              <Button variant="outline" className="w-full justify-start h-12">
                <UserIcon className="h-4 w-4 mr-2" />
                {t('Account & Security')}
              </Button>
            </Link>
            <Link to="/help">
              <Button variant="outline" className="w-full justify-start h-12">
                <HelpCircle className="h-4 w-4 mr-2" />
                {t('Help & Support')}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
