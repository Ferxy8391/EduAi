import type { PropsWithChildren } from "react";
import { Logo } from "./Logo";

interface AuthLayoutProps {
  kicker: string;
  title: string;
  description: string;
  wide?: boolean;
}

export function AuthLayout({
  kicker,
  title,
  description,
  wide,
  children
}: PropsWithChildren<AuthLayoutProps>) {
  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <Logo />
        <div className="auth-brand-copy">
          <span className="auth-brand-copy__tag">Akıllı İngilizce öğrenme</span>
          <h1>
            Her gün biraz <em>daha iyi</em>.
          </h1>
          <p>
            Seviyene uygun dersler, testler ve kişisel ilerleme takibi tek
            platformda.
          </p>
        </div>
        <div className="auth-brand-proof">
          <span>CEFR seviyeleri</span>
          <span>Gerçek ilerleme</span>
          <span>Güvenli hesap</span>
        </div>
      </section>

      <section className="auth-form-panel">
        <div
          className={`auth-form-card${wide ? " auth-form-card--wide" : ""}`}
        >
          <div className="auth-mobile-brand">
            <Logo />
          </div>
          <span className="auth-kicker">{kicker}</span>
          <h2>{title}</h2>
          <p className="auth-form-card__intro">{description}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
