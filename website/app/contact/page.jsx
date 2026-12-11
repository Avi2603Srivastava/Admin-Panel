'use client';

import { useEffect, useState } from 'react';
import { FiMail, FiPhone, FiMapPin, FiSend, FiCheckCircle, FiExternalLink } from 'react-icons/fi';
import StorefrontShell from '../components/storefront/layout/StorefrontShell';
import { getPublicWebsiteSettings } from '../services/settingsService';
import { getPageBySlugOrKeywords } from '../services/pageService';
import { submitContactInquiry } from '../services/contactService';
import { sanitizeCmsHtml } from '../services/storefrontApi';
import EmptyState from '../components/storefront/common/EmptyState';

export default function ContactPage() {
  const [settings, setSettings] = useState(null);
  const [contactPage, setContactPage] = useState(null);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      getPublicWebsiteSettings(),
      getPageBySlugOrKeywords(['contact', 'contact-us', 'concierge']),
    ])
      .then(([settingsRes, pageRes]) => {
        if (!active) return;
        if (settingsRes.status === 'fulfilled') setSettings(settingsRes.value);
        if (pageRes.status === 'fulfilled') setContactPage(pageRes.value?.page || null);
      })
      .finally(() => {
        if (active) setLoadingMeta(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      await submitContactInquiry({
        ...form,
        source: 'website-contact-page',
      });
      setSuccessMsg('Thank you. Our private client concierge has received your inquiry.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to submit your inquiry. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const mapUrl = (settings?.googleMapsUrl || '').trim();
  const isEmbedUrl = mapUrl.includes('/maps/embed') || mapUrl.includes('output=embed');

  return (
    <StorefrontShell>
      {/* Header */}
      <section className="bg-[#FAF7F0] border-b border-[#E8DDC9] py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 text-center space-y-3">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#A6823F] font-semibold m-0">
            Private Concierge
          </p>
          <h1 className="font-luxury-serif text-4xl sm:text-5xl font-semibold text-[#252525] m-0">
            {contactPage?.pageHeading || 'Contact Our Atelier'}
          </h1>
          <p className="text-sm text-[#5C554B] max-w-2xl mx-auto m-0">
            {contactPage?.metaDescriptions ||
              'Connect with our specialists for bespoke jewellery commissions and private appointments.'}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Business Details from WebsiteSettings & CMS Page */}
          <div className="lg:col-span-5 space-y-6 bg-[#FAF7F0] border border-[#E8DDC9] p-7 sm:p-9">
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] text-[#A6823F] font-semibold m-0">
                Boutique Details
              </p>
              <h2 className="font-luxury-serif text-3xl font-semibold text-[#252525] m-0 mt-1">
                {settings?.siteName || 'Boutique Information'}
              </h2>
            </div>

            {loadingMeta ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-4 w-3/4 bg-[#E8DDC9]" />
                <div className="h-4 w-2/3 bg-[#E8DDC9]" />
                <div className="h-4 w-full bg-[#E8DDC9]" />
              </div>
            ) : (
              <div className="space-y-4 text-sm text-[#4A4A4A]">
                {settings?.contactEmail && (
                  <div className="flex items-start gap-3">
                    <FiMail className="w-4 h-4 text-[#C6A15B] mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#7A6B52] m-0">
                        Email
                      </p>
                      <p className="font-medium text-[#252525] m-0">{settings.contactEmail}</p>
                      {settings.supportEmail && (
                        <p className="text-xs text-[#5C554B] m-0 mt-0.5">
                          Support: {settings.supportEmail}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {settings?.phone && (
                  <div className="flex items-start gap-3">
                    <FiPhone className="w-4 h-4 text-[#C6A15B] mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#7A6B52] m-0">
                        Telephone
                      </p>
                      <p className="font-medium text-[#252525] m-0">{settings.phone}</p>
                      {settings.alternatePhone && (
                        <p className="text-xs text-[#5C554B] m-0 mt-0.5">
                          Alt: {settings.alternatePhone}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {settings?.address && (
                  <div className="flex items-start gap-3">
                    <FiMapPin className="w-4 h-4 text-[#C6A15B] mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#7A6B52] m-0">
                        Address
                      </p>
                      <p className="font-medium text-[#252525] m-0">{settings.address}</p>
                    </div>
                  </div>
                )}

                {!settings?.contactEmail && !settings?.phone && !settings?.address && (
                  <p className="text-xs text-[#7A6B52] m-0">
                    Configure boutique email, phone, address, and Google Maps link in CMS Website Settings.
                  </p>
                )}
              </div>
            )}

            {contactPage?.pageBody && (
              <div
                className="luxury-prose text-sm pt-4 border-t border-[#E8DDC9]"
                dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(contactPage.pageBody) }}
              />
            )}
          </div>

          {/* Right: Contact Form -> POST /api/contacts */}
          <div className="lg:col-span-7 border border-[#E8DDC9] bg-white p-7 sm:p-10">
            <h2 className="font-luxury-serif text-3xl font-semibold text-[#252525] mb-2">
              Send an Inquiry
            </h2>
            <p className="text-xs sm:text-sm text-[#5C554B] mb-6">
              Submissions are saved directly to the CMS Contact Management dashboard (`POST /api/contacts`).
            </p>

            {successMsg && (
              <div
                role="status"
                className="mb-5 p-4 border border-[#9EC5AB] bg-[#F3FAF5] text-[#2E6B47] text-xs sm:text-sm flex items-center gap-2.5"
              >
                <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 p-4 border border-[#D8B4A0] bg-[#FDF8F5] text-[#9E4A3B] text-xs sm:text-sm"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.16em] font-semibold text-[#252525] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Your name"
                    className="w-full px-4 py-3 border border-[#E8DDC9] focus:border-[#C6A15B] text-sm outline-none bg-[#FAF7F0]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.16em] font-semibold text-[#252525] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 border border-[#E8DDC9] focus:border-[#C6A15B] text-sm outline-none bg-[#FAF7F0]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.16em] font-semibold text-[#252525] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 ..."
                    className="w-full px-4 py-3 border border-[#E8DDC9] focus:border-[#C6A15B] text-sm outline-none bg-[#FAF7F0]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.16em] font-semibold text-[#252525] mb-1.5">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="Bridal Consultation / Inquiry"
                    className="w-full px-4 py-3 border border-[#E8DDC9] focus:border-[#C6A15B] text-sm outline-none bg-[#FAF7F0]/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.16em] font-semibold text-[#252525] mb-1.5">
                  Message *
                </label>
                <textarea
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Share how our specialists can assist you..."
                  className="w-full px-4 py-3 border border-[#E8DDC9] focus:border-[#C6A15B] text-sm outline-none bg-[#FAF7F0]/30"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#252525] hover:bg-[#C6A15B] text-white hover:text-[#252525] text-xs uppercase tracking-[0.22em] font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <FiSend className="w-3.5 h-3.5" />
                <span>{sending ? 'Sending...' : 'Send Inquiry'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Google Maps Section (Dynamic from WebsiteSettings.googleMapsUrl) */}
        <div className="space-y-4">
          <h2 className="font-luxury-serif text-3xl font-semibold text-[#252525] m-0">
            Boutique Location
          </h2>
          {isEmbedUrl ? (
            <div className="w-full h-80 sm:h-96 border border-[#E8DDC9] overflow-hidden">
              <iframe
                src={mapUrl}
                title="Boutique Google Map"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          ) : mapUrl ? (
            <div className="border border-[#E8DDC9] bg-[#FAF7F0] p-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-[#252525] m-0">
                  {settings?.address || 'View Boutique Location on Google Maps'}
                </p>
                <p className="text-xs text-[#5C554B] m-0 mt-1">{mapUrl}</p>
              </div>
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#252525] text-white hover:bg-[#C6A15B] hover:text-[#252525] text-xs uppercase tracking-[0.2em] font-semibold no-underline"
              >
                <span>Open in Maps</span>
                <FiExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : (
            <EmptyState
              title="Google Maps URL Not Configured"
              description="Add a Google Maps embed or link inside CMS Website Settings to display your boutique map here."
              ctaHref="/Dashboard/settings"
              ctaLabel="Configure in Website Settings"
            />
          )}
        </div>
      </section>
    </StorefrontShell>
  );
}
