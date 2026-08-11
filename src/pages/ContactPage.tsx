import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, AlertCircle, Linkedin, Github } from 'lucide-react';
import { Card, SectionTitle } from '@/components/ui';
import { Reveal } from '@/components/Reveal';

export function ContactPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="w-4 h-4" /> Back to home
      </Link>

      <Reveal>
        <header className="py-2">
          <h1 className="font-sans font-bold text-3xl text-ink">Contact</h1>
          <p className="text-sm text-ink-muted mt-1">Get in touch, report an issue, or follow the project.</p>
        </header>
      </Reveal>

      <Reveal delay={100}>
        <Card className="p-6">
        <SectionTitle sub="We'd love to hear from you">Get in touch</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ContactCard
            href="mailto:contact.jainilm@gmail.com"
            icon={<Mail className="w-6 h-6" />}
            title="Email Us"
            desc="Questions, feedback, or just want to say hello."
          />
          <ContactCard
            href="mailto:contact.jainilm@gmail.com?subject=FinVerse%20Issue%20Report"
            icon={<AlertCircle className="w-6 h-6" />}
            title="Report an Issue"
            desc="Found a bug or data error? Let us know."
          />
          <ContactCard
            href="https://www.linkedin.com/in/jainilmajmundar"
            icon={<Linkedin className="w-6 h-6" />}
            title="LinkedIn"
            desc="Connect with the builder."
            external
          />
          <ContactCard
            href="https://github.com/jxinill/FinVerse"
            icon={<Github className="w-6 h-6" />}
            title="GitHub"
            desc="View the source code and contribute."
            external
          />
        </div>
      </Card>
      </Reveal>
    </div>
  );
}

function ContactCard({
  href,
  icon,
  title,
  desc,
  external,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="flex items-start gap-4 p-5 rounded-card border border-line hover:border-bull/40 hover:bg-bull/5 transition-colors group"
    >
      <span className="p-2.5 rounded-card bg-bull/10 text-bull group-hover:bg-bull/20 transition-colors">
        {icon}
      </span>
      <div>
        <p className="font-data font-medium text-sm text-ink">{title}</p>
        <p className="text-xs text-ink-muted mt-1 leading-relaxed">{desc}</p>
      </div>
    </a>
  );
}
