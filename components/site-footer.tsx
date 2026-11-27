import { ArrowDown } from 'lucide-react';

export function SiteFooter({ year }: { year: number | null }) {
  return <>
    <section className="bottom-note" id="haqqinda"><div className="note-symbol">✳</div><div><h3>Yorulsan yavaşla amma dayanma.</h3><p>Bir iş, bir nəfəs, bir addım. Özünə uğun planı F-todo ilə tap.</p></div><span className="note-plant">☘</span></section> 
    <footer className="footer"><a className="brand footer-brand" href="#"><img className="brand-image" src="/logo.svg" alt="F-todo" /></a><span>Fikirlərinə yer aç. © {year ?? ''}</span><a href="#necedir">Yuxarı qayıt <ArrowDown size={13}/></a></footer>
  </>;
}
