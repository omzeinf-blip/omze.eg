import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Mail, Phone, MapPin, Clock, Send, CheckCircle2,
  Facebook, Twitter, Instagram, Linkedin,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { FadeIn, Stagger, StaggerItem } from '../components/ui/Animation';

const CONTACT_INFO = [
  { key: 'email', icon: Mail, value: 'support@omze.com', href: 'mailto:support@omze.com' },
  { key: 'phone', icon: Phone, value: '+20 100 123 4567', href: 'tel:+201001234567' },
  { key: 'address', icon: MapPin, value: 'Cairo, Egypt', href: null },
  { key: 'hours', icon: Clock, value: null, href: null },
];

const SOCIALS = [
  { icon: Facebook, href: 'https://facebook.com', label: 'Facebook' },
  { icon: Twitter, href: 'https://twitter.com', label: 'Twitter' },
  { icon: Instagram, href: 'https://instagram.com', label: 'Instagram' },
  { icon: Linkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
];

export default function Contact() {
  const { t } = useTranslation();
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    // Simulate sending
    setTimeout(() => {
      setSending(false);
      setSubmitted(true);
      setForm({ name: '', email: '', subject: '', message: '' });
    }, 1200);
  };

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-background pt-24">
      {/* Hero */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <FadeIn>
            <h1 className="text-4xl font-extrabold text-primary-900 dark:text-white sm:text-5xl">
              {t('contact.hero.title')}
            </h1>
            <p className="mt-6 text-lg text-gray-600 dark:text-slate-300">
              {t('contact.hero.subtitle')}
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Contact info cards */}
      <section className="py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CONTACT_INFO.map((info) => {
              const content = (
                <div className="card h-full p-6 text-center transition-transform hover:-translate-y-1">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-50 text-secondary-600 dark:bg-secondary-600/10 dark:text-secondary-400">
                    <info.icon className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-primary-900 dark:text-white">
                    {t(`contact.info.${info.key}`)}
                  </h3>
                  <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                    {info.value ?? t(`contact.info.${info.key}Value`)}
                  </p>
                </div>
              );
              return (
                <StaggerItem key={info.key}>
                  {info.href ? (
                    <a href={info.href} className="block h-full">
                      {content}
                    </a>
                  ) : (
                    content
                  )}
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* Form + Map */}
      <section className="pb-16 lg:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Form */}
            <FadeIn>
              <div className="card p-8">
                <h2 className="text-2xl font-bold text-primary-900 dark:text-white">
                  {t('contact.form.title')}
                </h2>

                {submitted ? (
                  <div className="mt-8 flex flex-col items-center justify-center py-12 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                      <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                    </div>
                    <h3 className="mt-6 text-xl font-bold text-primary-900 dark:text-white">
                      {t('contact.form.success')}
                    </h3>
                    <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                      {t('contact.form.successDesc')}
                    </p>
                    <Button
                      variant="outline"
                      className="mt-6"
                      onClick={() => setSubmitted(false)}
                    >
                      {t('contact.form.sendAnother')}
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-primary-900 dark:text-white">
                        {t('contact.form.name')}
                      </label>
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => handleChange('name', e.target.value)}
                        placeholder={t('contact.form.namePlaceholder')}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-primary-900 dark:text-white">
                        {t('contact.form.email')}
                      </label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => handleChange('email', e.target.value)}
                        placeholder={t('contact.form.emailPlaceholder')}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-primary-900 dark:text-white">
                        {t('contact.form.subject')}
                      </label>
                      <input
                        type="text"
                        required
                        value={form.subject}
                        onChange={(e) => handleChange('subject', e.target.value)}
                        placeholder={t('contact.form.subjectPlaceholder')}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-primary-900 dark:text-white">
                        {t('contact.form.message')}
                      </label>
                      <textarea
                        required
                        rows={5}
                        value={form.message}
                        onChange={(e) => handleChange('message', e.target.value)}
                        placeholder={t('contact.form.messagePlaceholder')}
                        className="input-field resize-none"
                      />
                    </div>
                    <Button type="submit" size="lg" fullWidth loading={sending}>
                      {!sending && <Send className="h-5 w-5" />}
                      {sending ? t('contact.form.sending') : t('contact.form.send')}
                    </Button>
                  </form>
                )}
              </div>
            </FadeIn>

            {/* Map + Socials */}
            <FadeIn delay={0.15}>
              <div className="flex h-full flex-col gap-6">
                <div className="card flex-1 overflow-hidden">
                  <div className="border-b border-gray-100 px-6 py-4 dark:border-slate-700">
                    <h3 className="text-lg font-bold text-primary-900 dark:text-white">
                      {t('contact.map.title')}
                    </h3>
                  </div>
                  <div className="relative h-64 bg-gradient-to-br from-primary-100 to-secondary-100 dark:from-slate-700 dark:to-slate-800 lg:h-72">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <MapPin className="mx-auto h-12 w-12 text-secondary-600" />
                        <p className="mt-2 text-sm font-medium text-primary-900 dark:text-white">
                          {t('contact.info.addressValue')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card p-6">
                  <h3 className="text-lg font-bold text-primary-900 dark:text-white">
                    {t('contact.social.title')}
                  </h3>
                  <div className="mt-4 flex gap-3">
                    {SOCIALS.map((s) => (
                      <a
                        key={s.label}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={s.label}
                        className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gray-100 text-primary-900 transition-all hover:bg-secondary-600 hover:text-white dark:bg-slate-700 dark:text-white"
                      >
                        <s.icon className="h-5 w-5" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>
    </div>
  );
}
