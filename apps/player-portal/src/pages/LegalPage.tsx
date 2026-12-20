import { useParams } from 'react-router-dom';
import { useSeo } from '../hooks/useSeo';

const LEGAL_DOCS: Record<string, { title: string; sections: Array<{ heading: string; body: string }> }> = {
  terms: {
    title: 'Terms of Service',
    sections: [
      {
        heading: 'Using Games World',
        body: 'Games World provides instant HTML5 browser games free of charge. Do not exploit, scrape, abuse comments, or attempt to bypass platform security controls.',
      },
      {
        heading: 'Accounts & Moderation',
        body: 'We may suspend accounts or remove games that violate community standards, spam other players, or infringe third-party rights.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'Data We Collect',
        body: 'Guests can play without creating an account. Optional accounts store email, username, favorites, cloud saves, and play history. Country codes help studios view aggregate traffic.',
      },
      {
        heading: 'Cookies & Security',
        body: 'Signed-in sessions use httpOnly cookies and Argon2id password hashes. Payout details for developers are encrypted at rest with AES-256-GCM.',
      },
    ],
  },
  dmca: {
    title: 'DMCA & Copyright Policy',
    sections: [
      {
        heading: 'Reporting Infringement',
        body: 'If you own rights to a game, image, or audio file hosted on Games World and believe it was uploaded without permission, use the Report button on the game page or contact our moderation team with proof of ownership.',
      },
    ],
  },
  'developer-agreement': {
    title: 'Developer Distribution Agreement',
    sections: [
      {
        heading: 'Ownership & License',
        body: 'You keep full copyright to your games. Uploading a build grants Games World a non-exclusive license to host, sandbox, and display the game to players.',
      },
      {
        heading: 'Revenue Share & Payouts',
        body: 'Eligible ad revenue is split 70% developer / 30% Games World unless a custom percentage is configured on your studio profile. Payouts are processed once your balance exceeds the platform minimum.',
      },
    ],
  },
};

export function LegalPage() {
  const { doc = 'terms' } = useParams();
  const content = LEGAL_DOCS[doc] ?? LEGAL_DOCS.terms;
  useSeo({ title: `${content.title} — Games World`, description: content.title });

  return (
    <article className="max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
        {content.title}
      </h1>
      <div className="space-y-5">
        {content.sections.map((s) => (
          <section key={s.heading} className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{s.heading}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
