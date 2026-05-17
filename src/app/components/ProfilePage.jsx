import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useAuth } from "../contexts/AuthContext";
import { userService } from "../../services/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { Switch } from "./ui/switch";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "./ui/select";
import {
  ArrowLeft, Camera, LogOut, Lock, BarChart3, User as UserIcon, Settings as SettingsIcon, ShieldAlert,
} from "lucide-react";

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

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Account form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [panchayatWard, setPanchayatWard] = useState("");
  const [profileImage, setProfileImage] = useState(null); // File object
  const [avatarPreview, setAvatarPreview] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  // Security
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Preferences
  const [language, setLanguage] = useState("en");
  const [notifSms, setNotifSms] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Stats
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setEmail(user.email || "");
    setAddress(user.address || "");
    setPanchayatWard(user.panchayatWard || "");
    setAvatarPreview(user.profileImage && user.profileImage !== 'default.jpg' ? user.profileImage : "");
    setLanguage(user.languagePreference || 'en');
    setNotifSms(user.notificationPreferences?.sms !== false);
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    const loadStats = async () => {
      try {
        const res = await userService.getMyStats();
        if (!cancelled) setStats(res.data.data);
      } catch (err) {
        // non-fatal; tab just shows empty
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    };
    loadStats();
    return () => { cancelled = true; };
  }, []);

  const onAvatarFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      toast.error(t('Please choose an image file'));
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error(t('Image must be under 5 MB'));
      return;
    }
    setProfileImage(f);
    setAvatarPreview(URL.createObjectURL(f));
  };

  const submitAccount = async (e) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const form = new FormData();
      form.append('name', name);
      form.append('email', email);
      form.append('address', address);
      if (user?.role === 'officer' || user?.role === 'appellate' || user?.role === 'admin') {
        form.append('panchayatWard', panchayatWard);
      }
      if (profileImage) form.append('profileImage', profileImage);

      await userService.updateProfile(form);
      await refreshUser();
      setProfileImage(null);
      toast.success(t('Profile updated'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('Failed to update profile'));
    } finally {
      setSavingAccount(false);
    }
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error(t('New password and confirmation do not match'));
      return;
    }
    if (newPassword.length < 6) {
      toast.error(t('New password must be at least 6 characters long'));
      return;
    }
    setSavingPassword(true);
    try {
      await userService.changePassword({ currentPassword, newPassword });
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      toast.success(t('Password updated'), {
        description: t('Your password has been changed. Use the new one next time you log in.'),
        duration: 5000,
      });
      // Tell NotificationBell to refetch right away so the security notification
      // shows up without waiting for the next poll tick.
      window.dispatchEvent(new CustomEvent('notifications:refresh'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('Failed to update password'));
    } finally {
      setSavingPassword(false);
    }
  };

  const submitPrefs = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const form = new FormData();
      form.append('languagePreference', language);
      // Email channel removed from UI; preserve any existing value the user
      // may have set previously so we don't accidentally flip it off.
      form.append('notificationPreferences', JSON.stringify({
        sms: notifSms,
        email: user?.notificationPreferences?.email !== false,
      }));
      await userService.updateProfile(form);
      await refreshUser();
      i18n.changeLanguage(language);
      localStorage.setItem('i18nextLng', language);
      toast.success(t('Preferences saved'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('Failed to save preferences'));
    } finally {
      setSavingPrefs(false);
    }
  };

  const initials = (name || user?.name || 'U').trim().split(/\s+/).map(s => s[0]).slice(0, 2).join('').toUpperCase();

  const statRows = stats ? (() => {
    if (user?.role === 'citizen') {
      return [
        { label: t('Total Complaints'), value: stats.total },
        { label: t('Pending'), value: stats.pending },
        { label: t('In Progress'), value: stats.inProgress },
        { label: t('Resolved'), value: stats.resolved },
        { label: t('Escalated'), value: stats.escalated },
      ];
    }
    if (user?.role === 'officer') {
      return [
        { label: t('Assigned to you'), value: stats.total },
        { label: t('Pending'), value: stats.pending },
        { label: t('In Progress'), value: stats.inProgress },
        { label: t('Resolved'), value: stats.resolved },
        { label: t('Escalated'), value: stats.escalated },
      ];
    }
    if (user?.role === 'appellate') {
      return [
        { label: t('Total Appeals'), value: stats.total },
        { label: t('Escalated'), value: stats.escalated },
        { label: t('Resolved'), value: stats.resolved },
      ];
    }
    return [
      { label: t('Total Complaints'), value: stats.total },
      { label: t('Pending'), value: stats.pending },
      { label: t('In Progress'), value: stats.inProgress },
      { label: t('Resolved'), value: stats.resolved },
      { label: t('Escalated'), value: stats.escalated },
    ];
  })() : [];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-[#1E7F4E] text-white py-4">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <button onClick={() => navigate(homeForRole(user?.role))} className="flex items-center gap-2 text-white hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            <span>{t('Back to Dashboard')}</span>
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <Card className="border-slate-200 shadow-sm mb-6">
          <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-6">
            <div className="relative">
              <Avatar className="w-24 h-24 ring-4 ring-emerald-100">
                {avatarPreview ? (
                  <AvatarImage src={avatarPreview} alt={name || 'avatar'} />
                ) : null}
                <AvatarFallback className="text-2xl bg-emerald-100 text-emerald-700">{initials}</AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 bg-white rounded-full p-1.5 border border-slate-200 shadow hover:bg-slate-50"
                aria-label={t('Change avatar')}
              >
                <Camera className="h-4 w-4 text-slate-600" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={onAvatarFile}
                className="hidden"
              />
            </div>
            <div className="text-center sm:text-left">
              <h1 className="text-2xl font-bold text-slate-800">{name || user?.name || t('My Profile')}</h1>
              <p className="text-slate-500 text-sm">{t(user?.role || 'User')} · {user?.phone || '—'}</p>
              <p className="text-xs text-slate-400 mt-1">{t('Click the camera icon to change your photo. Click Save in the Account tab to apply.')}</p>
            </div>
            <div className="sm:ml-auto">
              <Button variant="outline" onClick={logout} className="text-red-600 border-red-200 hover:bg-red-50">
                <LogOut className="h-4 w-4 mr-2" />
                {t('Logout')}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="account">
          <TabsList className="grid w-full sm:w-auto sm:inline-grid sm:grid-cols-4 mb-4">
            <TabsTrigger value="account"><UserIcon className="h-4 w-4 mr-1.5" />{t('Account')}</TabsTrigger>
            <TabsTrigger value="security"><Lock className="h-4 w-4 mr-1.5" />{t('Security')}</TabsTrigger>
            <TabsTrigger value="stats"><BarChart3 className="h-4 w-4 mr-1.5" />{t('Statistics')}</TabsTrigger>
            <TabsTrigger value="prefs"><SettingsIcon className="h-4 w-4 mr-1.5" />{t('Preferences')}</TabsTrigger>
          </TabsList>

          <TabsContent value="account">
            <Card>
              <CardHeader><CardTitle>{t('Account Details')}</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={submitAccount} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">{t('Full Name')}</Label>
                      <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">{t('Phone')}</Label>
                      <Input id="phone" value={user?.phone || ''} readOnly className="bg-slate-50" />
                      <p className="text-xs text-slate-400">{t('Phone cannot be changed — contact support if needed.')}</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">{t('Email')}</Label>
                      <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    {(user?.role === 'officer' || user?.role === 'appellate' || user?.role === 'admin') && (
                      <div className="space-y-2">
                        <Label htmlFor="ward">{t('Panchayat Ward')}</Label>
                        <Input id="ward" value={panchayatWard} onChange={(e) => setPanchayatWard(e.target.value)} />
                      </div>
                    )}
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="address">{t('Address')}</Label>
                      <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} />
                    </div>
                  </div>
                  <Button type="submit" disabled={savingAccount} className="bg-[#1E7F4E] hover:bg-[#145C38] text-white">
                    {savingAccount ? t('Saving...') : t('Save Changes')}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security">
            <Card>
              <CardHeader><CardTitle>{t('Change Password')}</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={submitPassword} className="space-y-4 max-w-md">
                  <div className="space-y-2">
                    <Label htmlFor="current-password">{t('Current Password')}</Label>
                    <Input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-password">{t('New Password')}</Label>
                    <Input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} />
                    <p className="text-xs text-slate-400">{t('At least 6 characters.')}</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">{t('Confirm New Password')}</Label>
                    <Input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={6} />
                  </div>
                  <Button type="submit" disabled={savingPassword} className="bg-[#1E7F4E] hover:bg-[#145C38] text-white">
                    {savingPassword ? t('Updating...') : t('Update Password')}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="stats">
            <Card>
              <CardHeader><CardTitle>{t('Statistics')}</CardTitle></CardHeader>
              <CardContent>
                {statsLoading ? (
                  <p className="text-slate-500">{t('Loading...')}</p>
                ) : !stats ? (
                  <p className="text-slate-500">{t('No statistics available.')}</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {statRows.map((s) => (
                      <div key={s.label} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                        <p className="text-sm text-slate-500">{s.label}</p>
                        <p className="text-3xl font-extrabold text-slate-800">{s.value}</p>
                      </div>
                    ))}
                  </div>
                )}
                {stats?.escalated > 0 && user?.role === 'citizen' && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-sm">
                    <ShieldAlert className="h-4 w-4 text-red-600 mt-0.5" />
                    <p className="text-red-700">{t('You have escalated grievances under appellate review.')}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="prefs">
            <Card>
              <CardHeader><CardTitle>{t('Preferences')}</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={submitPrefs} className="space-y-6 max-w-md">
                  <div className="space-y-2">
                    <Label>{t('Language')}</Label>
                    <Select value={language} onValueChange={setLanguage}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {LANGUAGES.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label>{t('Notification Channels')}</Label>
                    <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                      <div>
                        <p className="font-medium text-slate-800">{t('SMS notifications')}</p>
                        <p className="text-xs text-slate-500">{t('Status updates via SMS on your registered phone.')}</p>
                      </div>
                      <Switch checked={notifSms} onCheckedChange={setNotifSms} />
                    </div>
                    <p className="text-xs text-slate-400">{t('In-app notifications are always on.')}</p>
                  </div>

                  <Button type="submit" disabled={savingPrefs} className="bg-[#1E7F4E] hover:bg-[#145C38] text-white">
                    {savingPrefs ? t('Saving...') : t('Save Preferences')}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
