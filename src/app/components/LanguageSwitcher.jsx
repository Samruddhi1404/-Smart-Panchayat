import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';

export default function LanguageSwitcher({ className }) {
  const { i18n } = useTranslation();
  const [lang, setLang] = useState(i18n.resolvedLanguage || i18n.language || 'en');

  // Keep the dropdown in sync if language is changed elsewhere (e.g. via
  // ProfilePage / SettingsPage).
  useEffect(() => {
    const onChange = (lng) => setLang(lng);
    i18n.on('languageChanged', onChange);
    return () => i18n.off('languageChanged', onChange);
  }, [i18n]);

  const changeLanguage = (e) => {
    const next = e.target.value;
    // localStorage.setItem is also handled by the detector's `caches`
    // configuration, but writing here too means the choice persists even if
    // the language is changed before the detector cache flushes.
    try { localStorage.setItem('i18nextLng', next); } catch (_) {}
    i18n.changeLanguage(next);
    setLang(next);
  };

  return (
    <select
      value={lang}
      onChange={changeLanguage}
      aria-label="Language"
      className={`bg-emerald-50 text-emerald-800 border focus:border-emerald-300 rounded-lg px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer hover:bg-emerald-100 transition-colors shadow-sm ${className || ''}`}
    >
      <option value="en">English</option>
      <option value="hi">हिंदी</option>
      <option value="mr">मराठी</option>
    </select>
  );
}
