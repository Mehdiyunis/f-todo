import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Download, Smartphone } from 'lucide-react';
import { APP_VERSION } from '@/lib/app-version';

export const metadata: Metadata = {
  title: 'Mobil appı endir — F-todo',
  description: 'F-todo Android APK pulsuz və daimi linkdən endir.',
};

export default function DownloadPage() {
  return (
    <main className="download-page">
      <header className="info-nav">
        <Link className="download-brand" href="/">F-todo</Link>
        <Link className="back-link" href="/"><ArrowLeft size={15}/> Ana səhifə</Link>
      </header>

      <section className="download-hero">
        <div className="download-kicker">F-TODO / ANDROID</div>
        <h1>F-todo cebində.<br/><em>İstədiyin yerdə.</em></h1>
        <p>Qeydlər, todolar və gündəlik vərdişlər — saytdakı Hesabın ilə sinxronlaşır. Tətbiq tamamilə pulsuzdur.</p>
      </section>

      <section className="download-card" aria-label="APK endirmə">
        <div className="download-icon"><Smartphone size={24}/></div>
        <div className="download-copy">
          <h2>F-todo — Android</h2>
          <p>APK faylı · Versiya {APP_VERSION}</p>
          <a
            className="download-button"
            href={`/downloads/f-todo.apk?v=${APP_VERSION}`}
            download="F-todo.apk"
          >
            <Download size={16}/> Endir
          </a>
        </div>
      </section>

      <section className="download-steps">
        <h2>Quraşdırma</h2>
        <ol>
          <li>APK-nı endir və faylı aç.</li>
          <li>Android “Naməlum mənbələrdən quraşdırma” icazəsini soruşsa, icazə ver.</li>
          <li>Quraşdırıldıqdan sonra yeni dəyişikliklər tətbiq içində avtomatik yenilənir.</li>
        </ol>
      </section>

      <footer className="info-contact">
        <div><span className="section-kicker">ƏLAQƏ</span><h2>Təklifin və ya iradın var?</h2><p>Mənimlə bu e-poçt ünvanından əlaqə saxlaya bilərsən.</p></div>
        <a href="mailto:dev.mehdi.quluzade@gmail.com">dev.mehdi.quluzade@gmail.com <ArrowRight size={15}/></a>
      </footer>
    </main>
  );
}
