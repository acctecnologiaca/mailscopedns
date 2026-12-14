import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Sparkles } from 'lucide-react';
import { SEO_GUIDES } from '../data/guides';

interface LayoutProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Email Audit', end: true },
  { to: '/generator', label: 'SPF & DMARC Builder' },
  { to: '/headers', label: 'Header Analyzer' },
  { to: '/dns', label: 'DNS Checker' },
  { to: '/guides', label: 'Guides' },
];

export function Layout({ children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/favicon.svg"
              alt="MailScopeDNS logo"
              className="h-9 w-9 rounded-lg object-cover shadow-sm"
            />
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                MailScope<span className="text-blue-600">DNS</span>
              </span>
              <span className="ml-2 hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:inline-block">
                Free Tools
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/kit"
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Free Fix Kit
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/kit"
                onClick={() => setMobileOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              >
                <Sparkles className="h-4 w-4 text-amber-400" />
                Free Deliverability Fix Kit
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-10 text-sm text-slate-600">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-3 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <img
                src="/favicon.svg"
                alt="MailScopeDNS logo"
                className="h-6 w-6 rounded-md object-cover"
              />
              <span className="font-bold text-slate-900">MailScopeDNS</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Fast, browser-based email deliverability, SPF/DMARC/DKIM diagnostics, and DNS
              troubleshooting. Zero server storage — headers and lookups stay private in your
              browser.
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Contact:{' '}
              <a
                href="mailto:contact@mailscopedns.com"
                className="font-medium text-blue-600 hover:underline"
              >
                contact@mailscopedns.com
              </a>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Tools</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/" className="hover:text-blue-600">
                  Email Deliverability & Auth Audit
                </Link>
              </li>
              <li>
                <Link to="/generator" className="hover:text-blue-600">
                  Interactive SPF & DMARC Builder
                </Link>
              </li>
              <li>
                <Link to="/headers" className="hover:text-blue-600">
                  Private Email Header Analyzer
                </Link>
              </li>
              <li>
                <Link to="/dns" className="hover:text-blue-600">
                  Multi-Resolver DNS Propagation Checker
                </Link>
              </li>
              <li>
                <Link to="/kit" className="hover:text-blue-600">
                  Free Email Deliverability Fix Kit
                </Link>
              </li>
              <li>
                <Link to="/sponsor" className="hover:text-blue-600">
                  Contact &amp; Sponsorships
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Popular Setup Guides
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              {SEO_GUIDES.map((g) => (
                <li key={g.slug}>
                  <Link to={`/guides/${g.slug}`} className="hover:text-blue-600">
                    {g.badge}: {g.title.split(':')[0]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-6xl border-t border-slate-100 px-4 pt-6 text-xs text-slate-400 sm:px-6">
          © {new Date().getFullYear()} MailScopeDNS. Live DNS queries powered by public DNS-over-HTTPS
          resolvers.
        </div>
      </footer>
    </div>
  );
}
