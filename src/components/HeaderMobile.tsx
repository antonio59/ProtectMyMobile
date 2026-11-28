'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Shield,
  AlertTriangle,
  Menu,
  X,
  Newspaper,
  BarChart3,
  Building2,
  Phone,
  BookOpen,
  HelpCircle,
  ChevronRight,
  ShoppingBag,
  MapPin,
  Search,
  Command
} from 'lucide-react';
import SiteSearch from './SiteSearch';
import ThemeToggle from './ThemeToggle';

// Desktop nav: the editorial spine only. Everything else stays reachable
// via Resources, the footer, search and the mobile menu.
const desktopNavLinks = [
  { href: '/the-problem', label: 'The Problem', icon: AlertTriangle },
  { href: '/statistics', label: 'Statistics', icon: BarChart3 },
  { href: '/prevention', label: 'Prevention', icon: BookOpen },
  { href: '/news', label: 'News', icon: Newspaper },
];

// Mobile menu links (full navigation)
const navLinks = [
  { href: '/the-problem', label: 'The Problem', icon: AlertTriangle },
  { href: '/statistics', label: 'Statistics', icon: BarChart3 },
  { href: '/theft-map', label: 'Theft Map', icon: MapPin },
  { href: '/prevention', label: 'Prevention Guide', icon: BookOpen },
  { href: '/news', label: 'News', icon: Newspaper },
  { href: '/banks', label: 'Banks', icon: Building2 },
  { href: '/mobile-providers', label: 'Mobile Providers', icon: Phone },
  { href: '/london-visitor-safety', label: 'Visitor Safety', icon: MapPin },
  { href: '/news?category=safety_slides', label: 'Safety slides', icon: AlertTriangle },
  { href: '/products', label: 'Product Recommendations', icon: ShoppingBag },
  { href: '/resources', label: 'Resources', icon: HelpCircle },
];

export default function HeaderMobile() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const lastSearchTriggerRef = useRef<HTMLElement | null>(null);

  const openSearch = (trigger?: HTMLElement | null) => {
    if (trigger) lastSearchTriggerRef.current = trigger;
    setSearchOpen(true);
  };

  const closeMenu = (returnFocus = true) => {
    setIsOpen(false);
    if (returnFocus) toggleRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    if (!panel) return;

    panel.querySelector<HTMLElement>('a[href], button:not([disabled])')?.focus();
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMenu();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
      ).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <>
      {/* Skip to main content link for keyboard users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-lg focus:font-medium"
      >
        Skip to main content
      </a>

      <header className="bg-background/95 backdrop-blur-md sticky top-0 z-50 border-b-[3px] border-foreground">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Wordmark */}
            <a href="/" className="flex items-baseline gap-2.5 group min-w-0 shrink" aria-label="ProtectMyMobile - Go to homepage">
              <span className="font-serif text-lg sm:text-2xl font-bold text-foreground tracking-tight truncate">
                ProtectMyMobile
              </span>
              <span className="hidden xl:inline whitespace-nowrap text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Track the theft. Protect your phone.
              </span>
            </a>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-6" aria-label="Main navigation">
              {desktopNavLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center min-h-11 py-2 text-sm font-medium text-foreground hover:text-destructive transition-colors whitespace-nowrap"
                >
                  {link.label}
                </a>
              ))}
            </nav>

          {/* Search + Desktop CTA */}
          <div className="hidden lg:flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={(e) => openSearch(e.currentTarget)}
              className="flex items-center gap-2 min-h-11 px-3 py-2 bg-neutral-100 hover:bg-neutral-200 rounded-lg text-muted-foreground transition-colors text-sm"
              aria-label="Open search (Cmd+K)"
            >
              <Search className="size-4" aria-hidden="true" />
              <span>Search...</span>
              <kbd className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-card rounded text-xs font-medium border border-border">
                <Command className="size-3" aria-hidden="true" />
                <span>K</span>
              </kbd>
            </button>
            <a
              href="/emergency"
              className="inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 bg-destructive text-destructive-foreground rounded-lg font-bold uppercase tracking-wide hover:bg-destructive-hover transition text-xs whitespace-nowrap"
            >
              <AlertTriangle className="size-4" aria-hidden="true" />
              Phone Stolen?
            </a>
          </div>

          {/* Mobile Search + Emergency + Menu */}
          <div className="lg:hidden flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden min-[420px]:block"><ThemeToggle /></div>
            <button
              type="button"
              onClick={(e) => openSearch(e.currentTarget)}
              className="size-11 flex items-center justify-center rounded-xl bg-neutral-100 hover:bg-neutral-200 text-muted-foreground transition-colors"
              aria-label="Open search"
            >
              <Search className="size-5" aria-hidden="true" />
            </button>
            <a
              href="/emergency"
              className="min-h-11 px-2.5 sm:px-3 inline-flex items-center justify-center gap-1.5 bg-destructive text-destructive-foreground rounded-xl font-bold text-xs uppercase tracking-wide hover:bg-destructive-hover active:scale-95 transition whitespace-nowrap"
              aria-label="Emergency - Phone stolen?"
            >
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              <span>Stolen?</span>
            </a>
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="size-11 flex items-center justify-center rounded-xl bg-neutral-100 hover:bg-neutral-200 transition-colors hover:scale-105 active:scale-90 transition-transform duration-150"
              aria-expanded={isOpen}
              aria-controls="mobile-menu"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
            >
              {isOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </header>

      {/* Single SiteSearch modal rendered outside <header> so backdrop-blur cannot trap fixed positioning */}
      <SiteSearch
        isOpen={searchOpen}
        onOpen={() => setSearchOpen(true)}
        onClose={() => setSearchOpen(false)}
        returnFocusRef={lastSearchTriggerRef}
      />

      {/* Mobile Menu Overlay (must live OUTSIDE the header: its backdrop-blur
          creates a containing block that would trap fixed positioning) */}
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity duration-200 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => closeMenu()}
        aria-hidden="true"
      />

      {/* Slide-out Menu */}
      <div
        id="mobile-menu"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={`fixed top-0 right-0 h-dvh w-[85%] max-w-sm z-50 shadow-2xl lg:hidden overflow-hidden bg-card flex flex-col transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        inert={!isOpen}
      >
        {/* Menu Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-card shrink-0">
          <span className="font-bold text-lg text-primary">Menu</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => closeMenu()}
              className="size-11 flex items-center justify-center rounded-xl bg-neutral-200 hover:bg-neutral-300 hover:scale-105 active:scale-90 transition duration-150"
              aria-label="Close menu"
            >
              <X className="size-6 text-foreground" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="p-4 space-y-3 border-b border-border bg-neutral shrink-0">
          <a
            href="/emergency"
            className="flex items-center justify-center gap-2 min-h-11 w-full px-4 py-3 bg-destructive text-destructive-foreground rounded-xl font-bold shadow-lg hover:bg-destructive-hover active:scale-[0.99] transition"
            onClick={() => setIsOpen(false)}
          >
            <AlertTriangle className="size-5" aria-hidden="true" />
            Phone Stolen? Act Now
          </a>
          <a
            href="/security-checkup"
            className="flex items-center justify-center gap-2 min-h-11 w-full px-4 py-3 border-2 border-primary text-primary rounded-xl font-semibold hover:bg-primary-subtle active:scale-[0.99] transition"
            onClick={() => setIsOpen(false)}
          >
            <Shield className="size-5" aria-hidden="true" />
            Security Checkup
          </a>
        </div>

        {/* Navigation Links */}
        <nav
          className="flex-1 min-h-0 p-4 bg-card overflow-y-auto"
          aria-label="Mobile navigation"
        >
          <ul className="space-y-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="flex items-center gap-3 min-h-11 px-4 py-2.5 rounded-xl text-foreground hover:bg-neutral-100 active:bg-neutral-200 transition-colors group"
                  onClick={() => setIsOpen(false)}
                >
                  <link.icon className="size-5 text-muted-foreground group-hover:text-primary group-focus-within:text-primary transition-colors" aria-hidden="true" />
                  <span className="font-medium flex-1">{link.label}</span>
                  <ChevronRight className="size-4 text-neutral-300 group-hover:text-primary group-focus-within:text-primary transition-colors" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Footer */}
        <div className="shrink-0 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-border bg-neutral">
          <p className="text-xs text-muted-foreground text-center">
            Protecting UK residents from mobile theft
          </p>
        </div>
      </div>
    </>
  );
}
