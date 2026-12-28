'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/providers/auth-provider';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Drawer } from '@/components/ui/drawer';
import { fetchPublicCategoriesWithSubcategories } from '@/lib/api/homepage';
import { BrandLogo } from '@/components/brand/brand-logo';
import { BRAND_CONFIG } from '@/config/brand';
import type { HomepageCategory } from '@/types/homepage';
import {
  Search,
  Menu,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  ChevronRight,
  Compass,
  BookOpen,
  Users,
  Info,
  Mail,
  FileText,
  HelpCircle,
  Home,
  ArrowRight,
  Layers,
} from 'lucide-react';

export interface HeaderProps {
  initialCategories?: HomepageCategory[];
}

export function Header({ initialCategories }: HeaderProps = {}) {
  const pathname = usePathname();
  const { user, isAuthenticated, logout, isLoggingOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [categories, setCategories] = useState<HomepageCategory[]>(
    Array.isArray(initialCategories) ? initialCategories : []
  );

  const megaMenuWrapperRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (Array.isArray(initialCategories) && initialCategories.length > 0) {
      setCategories(initialCategories);
      return;
    }
    let mounted = true;
    fetchPublicCategoriesWithSubcategories().then((items) => {
      if (mounted && items.length > 0) {
        setCategories(items);
      }
    });
    return () => {
      mounted = false;
    };
  }, [initialCategories]);

  useEffect(() => {
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && megaMenuOpen) {
        setMegaMenuOpen(false);
      }
    }
    function handleClickOutside(e: MouseEvent) {
      if (
        megaMenuWrapperRef.current &&
        !megaMenuWrapperRef.current.contains(e.target as Node)
      ) {
        setMegaMenuOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [megaMenuOpen]);

  const handleMegaMouseEnter = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setMegaMenuOpen(true);
  };

  const handleMegaMouseLeave = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setMegaMenuOpen(false);
    }, 160);
  };

  const getDashboardHref = () => {
    if (!user) return '/student/dashboard';
    switch (user.role) {
      case 'admin':
      case 'super_admin':
        return '/admin/dashboard';
      case 'instructor':
        return '/instructor/dashboard';
      case 'counsellor':
        return '/counsellor/dashboard';
      default:
        return '/student/dashboard';
    }
  };

  const getDashboardLabel = () => {
    if (!user || user.role === 'user') return 'Student Dashboard';
    return 'Dashboard';
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'super_admin':
        return 'Super Admin';
      case 'admin':
        return 'Admin';
      case 'instructor':
        return 'Instructor';
      case 'counsellor':
        return 'Counsellor';
      default:
        return 'Student';
    }
  };

  const desktopNavLinks = [
    { href: '/', label: 'Home' },
    { href: '/courses', label: 'All Courses' },
    { href: '/instructors', label: 'Faculty' },
    { href: '/blog', label: 'Blog' },
    { href: '/about', label: 'About Us' },
    { href: '/contact', label: 'Contact Us' },
  ];

  const mobileNavLinks = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/courses', label: 'All Courses', icon: BookOpen },
    { href: '/instructors', label: 'Faculty & Mentors', icon: Users },
    { href: '/blog', label: 'Blog', icon: FileText },
    { href: '/about', label: 'About Us', icon: Info },
    { href: '/faq', label: 'FAQ', icon: HelpCircle },
    { href: '/contact', label: 'Contact Us', icon: Mail },
  ];

  const isNavLinkActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md shadow-[0_2px_16px_-6px_rgba(15,23,42,0.08)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center group focus-ring rounded-lg min-w-0 shrink"
          aria-label={`${BRAND_CONFIG.name} Home`}
        >
          <BrandLogo variant="mark-text" showTagline />
        </Link>

        {/* Desktop Navigation + Mega Menu */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {/* Categories Mega Menu Trigger */}
          <div
            ref={megaMenuWrapperRef}
            className="relative"
            onMouseEnter={handleMegaMouseEnter}
            onMouseLeave={handleMegaMouseLeave}
          >
            <button
              type="button"
              aria-expanded={megaMenuOpen}
              aria-controls="categories-mega-menu"
              onClick={() => setMegaMenuOpen((prev) => !prev)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition-all focus-ring border',
                megaMenuOpen || pathname.startsWith('/categories')
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-700'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
              )}
            >
              <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Categories</span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 transition-transform duration-200',
                  megaMenuOpen && 'rotate-180'
                )}
              />
            </button>

            {megaMenuOpen && (
              <div
                id="categories-mega-menu"
                role="region"
                aria-label="Course Categories Mega Menu"
                className="absolute left-0 top-full pt-2.5 w-[min(720px,calc(100vw-2rem))] z-50"
              >
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5">
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        Explore Curriculum Tracks
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Browse live & self-paced programs organized by engineering domain
                      </p>
                    </div>
                    <Link
                      href="/categories"
                      onClick={() => setMegaMenuOpen(false)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                    >
                      <span>All Categories</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {categories.filter((c) => {
                    const cnt = c.total_courses ?? c.course_count;
                    return cnt === undefined || Number(cnt) > 0;
                  }).length > 0 ? (
                    <div className="grid grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                      {categories
                        .filter((c) => {
                          const cnt = c.total_courses ?? c.course_count;
                          return cnt === undefined || Number(cnt) > 0;
                        })
                        .slice(0, 8)
                        .map((cat) => {
                          const populatedSubs = Array.isArray(cat.subcategories)
                            ? cat.subcategories.filter((sub) => {
                                const subCnt = sub.total_courses ?? sub.course_count;
                                return subCnt === undefined || Number(subCnt) > 0;
                              })
                            : [];
                          return (
                            <div
                              key={cat.id}
                              className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 hover:border-blue-200 hover:bg-blue-50/40 dark:hover:border-blue-800 transition-colors"
                            >
                              <Link
                                href={`/categories/${encodeURIComponent(cat.slug)}`}
                                onClick={() => setMegaMenuOpen(false)}
                                className="flex items-center justify-between gap-2 group"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                                    <Layers className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <span className="block text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 truncate">
                                      {cat.name}
                                    </span>
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                      {cat.total_courses ?? 0}{' '}
                                      {cat.total_courses === 1 ? 'Course' : 'Courses'}
                                    </span>
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                              </Link>

                              {populatedSubs.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap gap-1.5 pl-10">
                                  {populatedSubs.slice(0, 4).map((sub) => (
                                    <Link
                                      key={sub.id}
                                      href={`/categories/${encodeURIComponent(cat.slug)}/${encodeURIComponent(sub.slug)}`}
                                      onClick={() => setMegaMenuOpen(false)}
                                      className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 transition-colors"
                                    >
                                      {sub.name}
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                      <p>Browse our full structured course library.</p>
                    </div>
                  )}

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Need help picking the right cohort?
                    </span>
                    <div className="flex items-center gap-3">
                      <Link
                        href="/contact"
                        onClick={() => setMegaMenuOpen(false)}
                        className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600"
                      >
                        Talk to Counsellor
                      </Link>
                      <Link href="/courses" onClick={() => setMegaMenuOpen(false)}>
                        <Button size="sm" variant="primary" className="rounded-full text-xs">
                          Explore All Courses
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {desktopNavLinks.map((link) => {
            const isActive = link.href === '/' ? pathname === '/' : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'px-2.5 xl:px-3 py-2 rounded-lg text-sm font-semibold transition-colors focus-ring whitespace-nowrap',
                  isActive
                    ? 'text-blue-700 bg-blue-50 dark:text-blue-300 dark:bg-blue-950/60'
                    : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70'
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Action Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <Link
            href="/search"
            aria-label="Search courses"
            className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 transition-colors focus-ring text-xs sm:text-sm"
          >
            <Search className="w-4 h-4 text-slate-400" />
            <span className="hidden md:inline font-medium">Search</span>
          </Link>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              <Link href={getDashboardHref()}>
                <Button
                  size="sm"
                  variant="primary"
                  className="gap-1.5 rounded-full px-2.5 sm:px-3.5 font-semibold shadow-sm"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span className="hidden sm:inline">{getDashboardLabel()}</span>
                </Button>
              </Link>

              <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                {user.avatar_url ? (
                  <Image
                    src={user.avatar_url}
                    alt={user.name || 'User'}
                    width={28}
                    height={28}
                    className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                    unoptimized
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[110px] truncate">
                  {user.name || user.email}
                </span>
                <Badge variant="outline" className="text-[10px] font-semibold px-2">
                  {getRoleLabel(user.role)}
                </Badge>
              </div>

              <Button
                size="sm"
                variant="ghost"
                onClick={logout}
                disabled={isLoggingOut}
                aria-label="Log out"
                className="text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:bg-slate-800 p-2 rounded-full transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Link href="/login">
              <Button
                size="sm"
                variant="primary"
                className="rounded-full px-3 sm:px-4 text-xs sm:text-sm font-semibold shadow-sm shadow-blue-600/20 whitespace-nowrap"
              >
                <span className="min-[420px]:hidden">Login</span>
                <span className="hidden min-[420px]:inline">Login / Register</span>
              </Button>
            </Link>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open mobile navigation menu"
            className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-ring transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <Drawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={`${BRAND_CONFIG.name} Navigation`}
        position="left"
      >
        <div className="flex flex-col gap-4">
          {/* Expandable Categories inside Mobile Drawer */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileCategoriesOpen((v) => !v)}
              aria-expanded={mobileCategoriesOpen}
              className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white"
            >
              <span className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600" />
                Course Categories
              </span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 transition-transform',
                  mobileCategoriesOpen && 'rotate-180'
                )}
              />
            </button>
            {mobileCategoriesOpen && (
              <div className="px-3 pb-3 space-y-1.5 border-t border-slate-200/70 dark:border-slate-700 pt-2">
                {categories
                  .filter((c) => {
                    const cnt = c.total_courses ?? c.course_count;
                    return cnt === undefined || Number(cnt) > 0;
                  })
                  .map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/categories/${encodeURIComponent(cat.slug)}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:text-blue-600"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="text-[11px] text-slate-400">{cat.total_courses ?? 0}</span>
                    </Link>
                  ))}
                <Link
                  href="/categories"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-2.5 py-1.5 text-xs font-bold text-blue-600"
                >
                  View All Categories →
                </Link>
              </div>
            )}
          </div>

          <nav className="flex flex-col gap-1" aria-label="Mobile links">
            {mobileNavLinks.map((link) => {
              const Icon = link.icon;
              const isActive = isNavLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors',
                    isActive
                      ? 'text-white bg-blue-600 font-bold shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-200 dark:hover:bg-slate-800'
                  )}
                >
                  <Icon
                    className={cn(
                      'w-4 h-4',
                      isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                    )}
                  />
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            {isAuthenticated && user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 px-3 py-2.5 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
                  {user.avatar_url ? (
                    <Image
                      src={user.avatar_url}
                      alt={user.name || 'User'}
                      width={36}
                      height={36}
                      className="w-9 h-9 rounded-full object-cover border border-slate-300 dark:border-slate-600"
                      unoptimized
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="font-bold text-slate-900 dark:text-white truncate text-sm">
                      {user.name || 'User'}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 truncate text-xs">{user.email}</p>
                    <Badge variant="default" className="mt-1 text-[10px] py-0 px-2 bg-blue-600 text-white font-semibold">
                      {getRoleLabel(user.role)}
                    </Badge>
                  </div>
                </div>

                <Link
                  href={getDashboardHref()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full block"
                >
                  <Button variant="primary" className="w-full justify-center rounded-xl font-semibold">
                    {getDashboardLabel()}
                  </Button>
                </Link>

                <Button
                  variant="outline"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  disabled={isLoggingOut}
                  className="w-full justify-center rounded-xl text-red-600 hover:text-red-700"
                >
                  Log Out
                </Button>
              </div>
            ) : (
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" className="w-full justify-center rounded-xl font-semibold">
                  Login / Register with Google
                </Button>
              </Link>
            )}
          </div>
        </div>
      </Drawer>
    </header>
  );
}

export default Header;
