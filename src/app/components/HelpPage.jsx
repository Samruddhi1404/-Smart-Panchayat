import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from "./ui/accordion";
import { ArrowLeft, HelpCircle, FileText, Phone, Mail } from "lucide-react";

const homeForRole = (role) => {
  if (role === 'officer' || role === 'admin') return '/officer/dashboard';
  if (role === 'appellate') return '/appellate/dashboard';
  return '/citizen/dashboard';
};

// FAQ items keyed for i18n. The default English copy lives here; translated
// values can be overridden via locale files.
const FAQS = [
  {
    q: 'How do I file a new complaint?',
    a: 'On your citizen dashboard, click "New Grievance" (or "Raise Complaint" from the home page). Fill in category, subject, description, address, and optionally attach photos. After submission, you will receive a tracking ID and an SMS confirmation.',
  },
  {
    q: 'How do I track my complaint?',
    a: 'Use the "Track Complaint" page or click any complaint from your dashboard. You will see status, timeline, officer remarks, and uploaded media.',
  },
  {
    q: 'What happens after my complaint is marked resolved?',
    a: 'You will be asked to submit feedback. If you accept the resolution, the complaint is closed. If you mark it as not resolved, the complaint is escalated to the Appellate Authority for independent review.',
  },
  {
    q: 'What is the Appellate Authority?',
    a: 'A higher reviewing officer who handles escalated complaints. They examine the citizen feedback, prior officer actions, and issue a final binding decision within 7 working days.',
  },
  {
    q: 'How is my data protected?',
    a: 'All communications use HTTPS. Your phone number, address, and uploaded media are only visible to assigned officers and the Appellate Authority. Passwords are hashed and never stored in plain text.',
  },
  {
    q: 'I forgot my password — what should I do?',
    a: 'Use the "Change Password" tab on your profile if you can still log in. For a full password reset, call the helpline shown on this page.',
  },
  {
    q: 'How do I change my preferred language?',
    a: 'Use the language switcher in the top-right of any page, or visit Settings → Language for a persistent preference saved to your account.',
  },
  {
    q: 'How do I turn off SMS notifications?',
    a: 'Go to Settings → Notification Channels, and toggle off SMS. In-app notifications cannot be turned off.',
  },
];

export default function HelpPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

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

      <div className="max-w-5xl mx-auto px-4 py-8 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-emerald-600" /> {t('Frequently Asked Questions')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {FAQS.map((faq, i) => (
                  <AccordionItem key={i} value={`faq-${i}`}>
                    <AccordionTrigger className="text-left">{t(faq.q)}</AccordionTrigger>
                    <AccordionContent className="text-sm text-slate-600 whitespace-pre-wrap">
                      {t(faq.a)}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="bg-emerald-50 border-emerald-100">
            <CardHeader><CardTitle className="text-base">{t('Quick Links')}</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Link to="/profile" className="block text-emerald-700 hover:underline">{t('My Profile')}</Link>
              <Link to="/settings" className="block text-emerald-700 hover:underline">{t('Settings')}</Link>
              <Link to="/notifications" className="block text-emerald-700 hover:underline">{t('Notifications')}</Link>
              {user?.role === 'citizen' && (
                <>
                  <Link to="/citizen/raise-grievance" className="block text-emerald-700 hover:underline">{t('Raise a Complaint')}</Link>
                  <Link to="/citizen/track-complaint" className="block text-emerald-700 hover:underline">{t('Track a Complaint')}</Link>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">{t('Reach Us Directly')}</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <Phone className="h-4 w-4 text-emerald-600 mt-0.5" />
                <div>
                  <p className="font-medium">{t('Helpline')}</p>
                  <p className="text-slate-500">1800-111-2222</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Mail className="h-4 w-4 text-emerald-600 mt-0.5" />
                <div>
                  <p className="font-medium">{t('Email')}</p>
                  <p className="text-slate-500">support@panchayat.gov.in</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <FileText className="h-4 w-4 text-emerald-600 mt-0.5" />
                <div>
                  <p className="font-medium">{t('Office Hours')}</p>
                  <p className="text-slate-500">{t('Mon–Sat, 9 AM – 6 PM')}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
