import React from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { TranslateFn } from '../domain/i18n';

export const PRIVACY_CONTACT_EMAIL = 'lacarreramassurrealist@gmail.com';

interface PrivacyModalProps {
  t: TranslateFn;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ t, onClose }) => {
  const sections = [
    {
      title: t('privacy_s1_title'),
      body: t('privacy_s1_body', { email: PRIVACY_CONTACT_EMAIL }),
    },
    {
      title: t('privacy_s2_title'),
      body: t('privacy_s2_body'),
    },
    {
      title: t('privacy_s3_title'),
      body: t('privacy_s3_body'),
    },
    {
      title: t('privacy_s4_title'),
      body: t('privacy_s4_body'),
    },
    {
      title: t('privacy_s5_title'),
      body: t('privacy_s5_body', { email: PRIVACY_CONTACT_EMAIL }),
    },
    {
      title: t('privacy_s6_title'),
      body: t('privacy_s6_body'),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="f1-panel max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border-t-2 border-t-[#e10600]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-4 h-4 text-[#e10600] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">{t('privacy_title')}</h2>
              <p className="text-xs text-zinc-400 truncate">
                {t('privacy_updated', { email: PRIVACY_CONTACT_EMAIL })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-zinc-400 hover:text-white cursor-pointer shrink-0"
            aria-label={t('close_btn')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto divide-y divide-white/[0.06] space-y-4">
          {sections.map((s) => (
            <section key={s.title} className="pt-4 first:pt-0 space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-200">
                {s.title}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>

        <div className="px-6 py-3.5 border-t border-white/[0.08] flex items-center justify-between gap-3 bg-[#0e0e13] shrink-0">
          <a
            href={`mailto:${PRIVACY_CONTACT_EMAIL}`}
            className="text-xs font-mono-f1 text-zinc-400 hover:text-white"
          >
            {PRIVACY_CONTACT_EMAIL}
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-white hover:bg-zinc-200 text-black font-semibold text-xs cursor-pointer"
          >
            {t('close_btn')}
          </button>
        </div>
      </div>
    </div>
  );
};
