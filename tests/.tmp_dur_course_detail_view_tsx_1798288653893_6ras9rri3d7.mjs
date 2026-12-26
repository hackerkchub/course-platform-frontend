import React from 'react';
'use client';
const { useState } = React;
import Link from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_link_1798288653708.mjs";
import { useRouter } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_nav_1798288653699.mjs";
import { useAuth } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_auth_1798288653712.mjs";
import { useWishlist } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_wish_1798288653714.mjs";
import { CourseCard } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_sub_1798288653718.mjs";
import { CourseReviewsSection } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_sub_1798288653718.mjs";
import { resolveCoursePricing } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_pricing_ts_1798288653502_vrycqb60krm.mjs";
import { sanitizeCourseHtml } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_san_1798288653717.mjs";
import { Badge } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_badge_tsx_1798288653617_dfa8sxvfx2q.mjs";
import { Button } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_button_tsx_1798288653651_ab31t9jb1ew.mjs";
import { Card } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_card_tsx_1798288653696_brelrazeamr.mjs";
import { buildCourseCurriculumSummary, formatCourseDaysLabel, formatCourseDurationLabel, formatCourseHoursLabel, hasPositiveLessons, shouldShowCourseRating, } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_metrics_ts_1798288653544_e5xmz8x7px.mjs";
import { Star, Clock, BookOpen, Calendar, CheckCircle2, Video, Award, Users, ChevronDown, ChevronRight, PlayCircle, HelpCircle, ArrowRight, Flame, Sparkles, FileText, Code2, ShieldCheck, Globe, Terminal, UserCheck, Check, Layers, GraduationCap, Briefcase, Lightbulb, Heart, } from 'lucide-react';
import { DemoBookingModal } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_sub_1798288653718.mjs";
import { EligibilityCheckModal } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_sub_1798288653718.mjs";
import { FreeEnrollButton } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_sub_1798288653718.mjs";
import { ShareButton, WhatsAppEnquiryButton } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_sub_1798288653718.mjs";
import { CourseTelemetry } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_sub_1798288653718.mjs";
export function CourseDetailView({ course, relatedCourses = [] }) {
    const router = useRouter();
    const { user } = useAuth();
    const { isWishlisted: checkWishlisted, isToggling, toggleWishlist } = useWishlist();
    const [demoModalOpen, setDemoModalOpen] = useState(false);
    const [eligibilityModalOpen, setEligibilityModalOpen] = useState(false);
    const [openModuleIds, setOpenModuleIds] = useState(course.curriculum?.[0]?.module_id ? [course.curriculum[0].module_id] : []);
    const [openFaqIds, setOpenFaqIds] = useState([1]);
    const basic = course.basic;
    const pricing = course.pricing;
    const instructor = course.instructor;
    const socialProof = course.social_proof;
    const learning = course.learning;
    const batches = course.batches || [];
    const benefits = course.benefits;
    const durationHoursLabel = formatCourseHoursLabel(basic.duration_hours);
    const durationDaysLabel = formatCourseDaysLabel(basic.duration_days);
    const durationLabel = formatCourseDurationLabel(basic.duration_hours, basic.duration_days);
    const hasLessons = hasPositiveLessons(basic.total_lessons);
    const hasModules = Number(basic.total_modules || 0) > 0;
    const showHeroRating = Boolean(socialProof?.reviews_summary &&
        shouldShowCourseRating(socialProof.reviews_summary.average_rating, socialProof.reviews_summary.review_count));
    const curriculumSummary = buildCourseCurriculumSummary(basic.total_modules, basic.total_lessons, basic.duration_hours, basic.duration_days);
    const { isFree } = resolveCoursePricing(pricing);
    const isDemoAvailable = Boolean(course.demo?.demo_enabled && course.demo?.demo_request_enabled);
    const isEnrolled = Boolean(course.user_state?.is_enrolled ?? course.user_state?.enrolled);
    const initialWishlistedHint = Boolean(course.user_state?.is_wishlisted ?? course.user_state?.wishlisted);
    const isWishlisted = checkWishlisted(basic.id, initialWishlistedHint);
    const isTogglingWishlist = isToggling(basic.id);
    const handleToggleWishlist = async () => {
        await toggleWishlist(basic.id, basic.slug, initialWishlistedHint);
    };
    // Combined verified technologies and tools
    const verifiedSkills = Array.from(new Set([
        ...(learning?.tools_covered || []),
        ...(basic.tags || []),
    ])).filter(Boolean);
    const toggleModule = (id) => {
        setOpenModuleIds((prev) => prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]);
    };
    const toggleAllModules = () => {
        if (!course.curriculum)
            return;
        if (openModuleIds.length === course.curriculum.length) {
            setOpenModuleIds([]);
        }
        else {
            setOpenModuleIds(course.curriculum.map((m) => m.module_id));
        }
    };
    const toggleFaq = (id) => {
        setOpenFaqIds((prev) => prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]);
    };
    const handleOpenDemoModal = () => {
        if (!user) {
            router.push(`/login?returnUrl=/courses/${basic.slug}`);
            return;
        }
        setDemoModalOpen(true);
    };
    const handleHeroPrimaryAction = () => {
        if (isEnrolled) {
            router.push('/student/dashboard');
            return;
        }
        if (isFree) {
            // Handled by FreeEnrollButton or scroll
            const pricingEl = document.getElementById('enrollment-card');
            if (pricingEl) {
                pricingEl.scrollIntoView({ behavior: 'smooth' });
            }
            else {
                router.push(`/login?returnUrl=/courses/${basic.slug}`);
            }
            return;
        }
        if (isDemoAvailable) {
            handleOpenDemoModal();
            return;
        }
        router.push(`/contact?course=${basic.slug}`);
    };
    const handleScrollToCurriculum = (e) => {
        e.preventDefault();
        const el = document.getElementById('curriculum');
        if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
        }
    };
    // Compile course FAQs combining verified course metadata
    const verifiedFaqs = [
        ...(socialProof?.faqs || []),
    ];
    if (verifiedFaqs.length === 0) {
        if (basic.course_level) {
            verifiedFaqs.push({
                id: 1,
                question: 'Who should enroll in this course?',
                answer: `This course is designed for ${basic.course_level.replace(/_/g, ' ')} learners. All required concepts are introduced with structured, practical exercises and guided mentorship.`,
            });
        }
        if (learning?.prerequisites && learning.prerequisites.length > 0) {
            verifiedFaqs.push({
                id: 2,
                question: 'What are the prerequisites for this course?',
                answer: `Prerequisites: ${learning.prerequisites.join(', ')}. All necessary setup guides and initial tool installations are covered in the opening module.`,
            });
        }
        else {
            verifiedFaqs.push({
                id: 2,
                question: 'Are there any prerequisites required?',
                answer: 'No prior advanced prerequisites are required. Foundational concepts and development environments are established from step one.',
            });
        }
        if (benefits?.certificate_enabled) {
            verifiedFaqs.push({
                id: 3,
                question: 'Will I receive an official certificate upon completion?',
                answer: 'Yes. Upon completing 100% of the lessons and successfully submitting the required assessments and course projects, you will receive an official, verifiable Vidyarthiwala digital certificate.',
            });
        }
        if (pricing.refund_days > 0) {
            verifiedFaqs.push({
                id: 4,
                question: 'What is the refund policy?',
                answer: `This course is protected by a ${pricing.refund_days}-day refund policy. If the cohort does not align with your learning goals, you can request a refund within this period.`,
            });
        }
    }
    return (React.createElement(React.Fragment, null,
        React.createElement(CourseTelemetry, { courseId: basic.id }),
        React.createElement("section", { className: "relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white pt-8 pb-16 lg:pb-24 border-b border-slate-800" },
            React.createElement("div", { className: "absolute top-0 right-1/4 w-[32rem] h-[32rem] bg-blue-600/15 rounded-full blur-3xl pointer-events-none" }),
            React.createElement("div", { className: "absolute bottom-0 left-10 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" }),
            React.createElement("div", { className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10" },
                React.createElement("nav", { "aria-label": "Breadcrumb", className: "flex items-center gap-2 text-xs text-slate-400 mb-6" },
                    React.createElement(Link, { href: "/", className: "hover:text-blue-400 transition-colors" }, "Home"),
                    React.createElement(ChevronRight, { className: "w-3.5 h-3.5 text-slate-600" }),
                    React.createElement(Link, { href: "/courses", className: "hover:text-blue-400 transition-colors" }, "Courses"),
                    basic.category && (React.createElement(React.Fragment, null,
                        React.createElement(ChevronRight, { className: "w-3.5 h-3.5 text-slate-600" }),
                        React.createElement(Link, { href: `/courses?category=${basic.category.slug}`, className: "hover:text-blue-400 transition-colors capitalize" }, basic.category.name))),
                    React.createElement(ChevronRight, { className: "w-3.5 h-3.5 text-slate-600" }),
                    React.createElement("span", { className: "text-slate-200 truncate max-w-xs" }, basic.course_name)),
                React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-12 items-start" },
                    React.createElement("div", { className: "lg:col-span-2 min-w-0 space-y-6" },
                        React.createElement("div", { className: "flex flex-wrap items-center gap-2" },
                            React.createElement(Badge, { variant: "secondary", className: "capitalize text-xs font-semibold bg-slate-800 text-blue-300 border border-blue-500/30" }, basic.course_level.replace(/_/g, ' ')),
                            React.createElement(Badge, { variant: "outline", className: "border-slate-700 text-slate-300 text-xs capitalize" }, basic.mode.replace(/_/g, ' ')),
                            basic.category && (React.createElement(Link, { href: `/courses?category=${basic.category.slug}` },
                                React.createElement(Badge, { variant: "outline", className: "border-slate-700 text-slate-300 hover:text-blue-400 text-xs" }, basic.category.name))),
                            basic.badges?.is_trending && (React.createElement(Badge, { variant: "warning", className: "gap-1 bg-amber-500 text-white font-semibold text-xs border-0" },
                                React.createElement(Flame, { className: "w-3.5 h-3.5 fill-current" }),
                                "Trending")),
                            basic.badges?.is_featured && (React.createElement(Badge, { variant: "accent", className: "gap-1 bg-indigo-600 text-white font-semibold text-xs border-0" },
                                React.createElement(Sparkles, { className: "w-3.5 h-3.5 fill-current" }),
                                "Featured")),
                            basic.badges?.is_new && (React.createElement(Badge, { variant: "success", className: "bg-emerald-600 text-white font-semibold text-xs border-0" }, "New"))),
                        React.createElement("h1", { className: "text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight text-white break-words [overflow-wrap:anywhere]" }, basic.course_name),
                        React.createElement("p", { className: "text-base sm:text-lg text-slate-300 leading-relaxed max-w-3xl" }, basic.short_description),
                        React.createElement("div", { className: "flex flex-wrap items-center gap-5 sm:gap-6 text-xs sm:text-sm pt-2 text-slate-300" },
                            showHeroRating && socialProof?.reviews_summary && (React.createElement("a", { href: "#reviews", className: "flex items-center gap-1.5 font-semibold text-amber-400 hover:underline" },
                                React.createElement(Star, { className: "w-4 h-4 fill-current" }),
                                React.createElement("span", { className: "text-white" }, Number(socialProof.reviews_summary.average_rating).toFixed(1)),
                                React.createElement("span", { className: "text-slate-400 font-normal" },
                                    "(",
                                    socialProof.reviews_summary.review_count,
                                    " ratings)"))),
                            Number(course.stats?.enrollment_count || 0) > 0 && (React.createElement("div", { className: "flex items-center gap-1.5" },
                                React.createElement(Users, { className: "w-4 h-4 text-blue-400" }),
                                React.createElement("span", null,
                                    course.stats?.enrollment_count,
                                    "+ Students Enrolled"))),
                            durationLabel && (React.createElement("div", { className: "flex items-center gap-1.5" },
                                React.createElement(Clock, { className: "w-4 h-4 text-blue-400" }),
                                React.createElement("span", null,
                                    durationLabel,
                                    " Curriculum"))),
                            hasModules && (React.createElement("div", { className: "flex items-center gap-1.5" },
                                React.createElement(Layers, { className: "w-4 h-4 text-blue-400" }),
                                React.createElement("span", null,
                                    basic.total_modules,
                                    " Modules"))),
                            hasLessons && (React.createElement("div", { className: "flex items-center gap-1.5" },
                                React.createElement(BookOpen, { className: "w-4 h-4 text-blue-400" }),
                                React.createElement("span", null,
                                    basic.total_lessons,
                                    " Lessons"))),
                            basic.language && (React.createElement("div", { className: "flex items-center gap-1.5" },
                                React.createElement(Globe, { className: "w-4 h-4 text-blue-400" }),
                                React.createElement("span", null, basic.language)))),
                        instructor && (React.createElement("div", { className: "flex items-center gap-3 pt-4 border-t border-slate-800" },
                            instructor.photo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            React.createElement("img", { src: instructor.photo_url, alt: instructor.name, className: "w-11 h-11 rounded-full object-cover ring-2 ring-blue-500/40" })) : (React.createElement("div", { className: "w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm" }, instructor.name.charAt(0))),
                            React.createElement("div", null,
                                React.createElement("span", { className: "text-xs text-slate-400 block font-medium" }, "Lead Instructor"),
                                React.createElement(Link, { href: `/instructors/${instructor.id}`, className: "text-sm font-semibold text-white hover:text-blue-400 transition-colors" }, instructor.name),
                                instructor.designation && (React.createElement("span", { className: "text-xs text-slate-400 ml-2" },
                                    "\u2022 ",
                                    instructor.designation))))),
                        React.createElement("div", { className: "flex flex-wrap items-center gap-4 pt-4" },
                            isEnrolled ? (React.createElement(Link, { href: "/student/dashboard" },
                                React.createElement(Button, { variant: "success", size: "lg", className: "font-bold gap-2 text-base shadow-lg shadow-emerald-500/20" },
                                    React.createElement(CheckCircle2, { className: "w-5 h-5" }),
                                    "Go to Dashboard"))) : isFree ? (React.createElement("div", { className: "w-full sm:w-auto" },
                                React.createElement(FreeEnrollButton, { courseId: basic.id, courseSlug: basic.slug, isAlreadyEnrolled: isEnrolled }))) : isDemoAvailable ? (React.createElement(Button, { variant: "primary", size: "lg", onClick: handleOpenDemoModal, className: "font-bold gap-2 text-base shadow-lg shadow-blue-500/25" },
                                React.createElement(Video, { className: "w-5 h-5" }),
                                "Book Free Demo Class")) : (React.createElement(Button, { variant: "primary", size: "lg", onClick: handleHeroPrimaryAction, className: "font-bold gap-2 text-base shadow-lg shadow-blue-500/25" },
                                React.createElement(ArrowRight, { className: "w-5 h-5" }),
                                "Enquire About Course")),
                            React.createElement(Button, { variant: "outline", size: "lg", onClick: handleScrollToCurriculum, className: "font-semibold bg-transparent dark:bg-transparent text-slate-200 border-slate-700 hover:bg-slate-800 gap-2 text-base" },
                                React.createElement(BookOpen, { className: "w-5 h-5 text-blue-400" }),
                                "Explore Curriculum"))),
                    React.createElement("div", { className: "hidden lg:block lg:col-span-1", id: "enrollment-card" },
                        React.createElement(Card, { className: "p-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl text-slate-900 dark:text-white space-y-6 sticky top-24" },
                            React.createElement("div", { className: "relative aspect-video rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center group" },
                                course.media?.thumbnail_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                React.createElement("img", { src: course.media.thumbnail_url, alt: basic.course_name, className: "w-full h-full object-cover" })) : (React.createElement("div", { className: "w-full h-full bg-gradient-to-tr from-blue-900 to-indigo-900 flex items-center justify-center" },
                                    React.createElement(GraduationCap, { className: "w-14 h-14 text-white/80" }))),
                                course.media?.demo_video_url && (React.createElement("div", { className: "absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/40 transition-colors" },
                                    React.createElement(PlayCircle, { className: "w-12 h-12 text-white drop-shadow-md" })))),
                            React.createElement("div", { className: "space-y-3" },
                                isEnrolled ? (React.createElement(Button, { variant: "success", size: "lg", onClick: () => router.push('/student/dashboard'), className: "w-full font-bold gap-2 text-base" },
                                    React.createElement(CheckCircle2, { className: "w-5 h-5" }),
                                    "Go to Dashboard")) : isFree ? (React.createElement(FreeEnrollButton, { courseId: basic.id, courseSlug: basic.slug, isAlreadyEnrolled: isEnrolled })) : isDemoAvailable ? (React.createElement(Button, { variant: "primary", size: "lg", onClick: handleOpenDemoModal, className: "w-full font-bold shadow-lg shadow-blue-500/25 gap-2 text-base" },
                                    React.createElement(Video, { className: "w-5 h-5" }),
                                    "Book Free Demo Class")) : (React.createElement(Button, { variant: "primary", size: "lg", onClick: () => router.push(`/contact?course=${basic.slug}`), className: "w-full font-bold shadow-lg shadow-blue-500/25 gap-2 text-base" },
                                    React.createElement(HelpCircle, { className: "w-5 h-5" }),
                                    "Enquire About Course")),
                                React.createElement(Button, { type: "button", variant: "outline", size: "sm", disabled: isTogglingWishlist, onClick: handleToggleWishlist, "aria-pressed": isWishlisted, className: `w-full text-xs font-semibold gap-2 ${isWishlisted
                                        ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400'
                                        : ''}` },
                                    React.createElement(Heart, { className: `w-4 h-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}` }),
                                    isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'),
                                React.createElement("div", { className: "grid grid-cols-2 gap-2" },
                                    React.createElement(Button, { variant: "outline", size: "sm", onClick: () => setEligibilityModalOpen(true), className: "text-xs font-semibold" }, "Check Eligibility"),
                                    React.createElement(ShareButton, { courseId: basic.id, courseTitle: basic.course_name, className: "w-full" })),
                                React.createElement(WhatsAppEnquiryButton, { courseId: basic.id, courseTitle: basic.course_name, whatsapp: course.whatsapp })),
                            React.createElement("div", { className: "pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs text-slate-600 dark:text-slate-300" },
                                React.createElement("span", { className: "font-bold text-slate-900 dark:text-white block uppercase tracking-wider text-[11px]" }, "This cohort includes:"),
                                durationHoursLabel && (React.createElement("div", { className: "flex items-center gap-2" },
                                    React.createElement(CheckCircle2, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                                    React.createElement("span", null,
                                        durationHoursLabel.toLowerCase(),
                                        " structured curriculum"))),
                                hasLessons ? (React.createElement("div", { className: "flex items-center gap-2" },
                                    React.createElement(CheckCircle2, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                                    React.createElement("span", null,
                                        basic.total_lessons,
                                        " ",
                                        Number(basic.total_lessons) === 1 ? 'lesson' : 'lessons',
                                        " & guided modules"))) : hasModules ? (React.createElement("div", { className: "flex items-center gap-2" },
                                    React.createElement(CheckCircle2, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                                    React.createElement("span", null,
                                        basic.total_modules,
                                        " guided curriculum ",
                                        Number(basic.total_modules) === 1 ? 'module' : 'modules'))) : null,
                                durationDaysLabel && (React.createElement("div", { className: "flex items-center gap-2" },
                                    React.createElement(CheckCircle2, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                                    React.createElement("span", null,
                                        durationDaysLabel.toLowerCase(),
                                        " course duration"))),
                                Boolean(benefits?.certificate_enabled) && (React.createElement("div", { className: "flex items-center gap-2" },
                                    React.createElement(Award, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                                    React.createElement("span", null, "Verifiable Vidyarthiwala digital certificate"))),
                                Boolean(benefits?.placement_assistance) && (React.createElement("div", { className: "flex items-center gap-2" },
                                    React.createElement(Briefcase, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                                    React.createElement("span", null, "Career assistance & portfolio review"))),
                                Boolean(course.enrollment?.lifetime_access) && (React.createElement("div", { className: "flex items-center gap-2" },
                                    React.createElement(CheckCircle2, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                                    React.createElement("span", null, "Lifetime access to course materials"))),
                                Number(benefits?.project_count || 0) > 0 && (React.createElement("div", { className: "flex items-center gap-2" },
                                    React.createElement(Code2, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                                    React.createElement("span", null,
                                        benefits?.project_count,
                                        ' ',
                                        Number(benefits?.project_count) === 1
                                            ? 'production-grade portfolio project'
                                            : 'production-grade portfolio projects'))),
                                Number(pricing.refund_days || 0) > 0 && (React.createElement("div", { className: "flex items-center gap-2" },
                                    React.createElement(ShieldCheck, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                                    React.createElement("span", null,
                                        pricing.refund_days,
                                        "-day satisfaction guarantee"))))))))),
        React.createElement("div", { className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12" },
            React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-12" },
                React.createElement("div", { className: "lg:col-span-2 min-w-0 space-y-12" },
                    learning?.what_you_will_learn && learning.what_you_will_learn.length > 0 && (React.createElement("section", { className: "p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4" },
                        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-semibold" },
                            React.createElement(Check, { className: "w-3.5 h-3.5" }),
                            React.createElement("span", null, "Target Competencies")),
                        React.createElement("h2", { className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" }, "What You'll Learn"),
                        React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2" }, learning.what_you_will_learn.map((item, idx) => (React.createElement("div", { key: idx, className: "flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300" },
                            React.createElement(CheckCircle2, { className: "w-4 h-4 text-emerald-500 shrink-0 mt-0.5" }),
                            React.createElement("span", null, item))))))),
                    verifiedSkills.length > 0 && (React.createElement("section", { className: "p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4" },
                        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 text-xs font-semibold" },
                            React.createElement(Terminal, { className: "w-3.5 h-3.5" }),
                            React.createElement("span", null, "Modern Tooling")),
                        React.createElement("h2", { className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" }, "Skills & Technologies You'll Master"),
                        React.createElement("p", { className: "text-xs sm:text-sm text-slate-600 dark:text-slate-400" }, "Practical tools, modern frameworks, and engineering standards integrated throughout this curriculum."),
                        React.createElement("div", { className: "flex flex-wrap items-center gap-2 pt-2" }, verifiedSkills.map((skill, idx) => (React.createElement("span", { key: idx, className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-2xs" },
                            React.createElement(Code2, { className: "w-3.5 h-3.5 text-blue-600 dark:text-blue-400" }),
                            React.createElement("span", null, skill))))))),
                    React.createElement("section", { className: "space-y-4" },
                        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 text-xs font-semibold" },
                            React.createElement(FileText, { className: "w-3.5 h-3.5" }),
                            React.createElement("span", null, "Program Details")),
                        React.createElement("h2", { className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" }, "Course Overview"),
                        (() => {
                            const sanitizedDescription = sanitizeCourseHtml(basic.description);
                            const hasHtmlMarkup = /<[a-z][\s\S]*>/i.test(sanitizedDescription);
                            if (hasHtmlMarkup) {
                                return (React.createElement("div", { className: "prose dark:prose-invert max-w-none min-w-0 break-words [overflow-wrap:anywhere] text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed space-y-4", dangerouslySetInnerHTML: { __html: sanitizedDescription } }));
                            }
                            return (React.createElement("div", { className: "prose dark:prose-invert max-w-none min-w-0 break-words [overflow-wrap:anywhere] text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed space-y-4" },
                                React.createElement("p", { className: "whitespace-pre-line" }, sanitizedDescription || basic.description)));
                        })()),
                    React.createElement("section", { className: "space-y-4" },
                        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-semibold" },
                            React.createElement(Layers, { className: "w-3.5 h-3.5" }),
                            React.createElement("span", null, "Format Specifications")),
                        React.createElement("h2", { className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" }, "Course Structure & Delivery"),
                        React.createElement("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-4" },
                            durationLabel && (React.createElement("div", { className: "p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1" },
                                React.createElement("span", { className: "text-xs text-slate-500 dark:text-slate-400 block font-medium" }, "Total Duration"),
                                React.createElement("span", { className: "font-bold text-sm sm:text-base text-slate-900 dark:text-white" }, durationLabel))),
                            hasModules && (React.createElement("div", { className: "p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1" },
                                React.createElement("span", { className: "text-xs text-slate-500 dark:text-slate-400 block font-medium" }, "Curriculum"),
                                React.createElement("span", { className: "font-bold text-sm sm:text-base text-slate-900 dark:text-white" },
                                    basic.total_modules,
                                    " Modules"))),
                            hasLessons && (React.createElement("div", { className: "p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1" },
                                React.createElement("span", { className: "text-xs text-slate-500 dark:text-slate-400 block font-medium" }, "Lessons"),
                                React.createElement("span", { className: "font-bold text-sm sm:text-base text-slate-900 dark:text-white" },
                                    basic.total_lessons,
                                    " Lessons"))),
                            React.createElement("div", { className: "p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1" },
                                React.createElement("span", { className: "text-xs text-slate-500 dark:text-slate-400 block font-medium" }, "Delivery Mode"),
                                React.createElement("span", { className: "font-bold text-sm sm:text-base text-slate-900 dark:text-white capitalize" }, basic.mode.replace(/_/g, ' '))),
                            React.createElement("div", { className: "p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1" },
                                React.createElement("span", { className: "text-xs text-slate-500 dark:text-slate-400 block font-medium" }, "Language"),
                                React.createElement("span", { className: "font-bold text-sm sm:text-base text-slate-900 dark:text-white" }, basic.language || 'English')),
                            React.createElement("div", { className: "p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1" },
                                React.createElement("span", { className: "text-xs text-slate-500 dark:text-slate-400 block font-medium" }, "Skill Level"),
                                React.createElement("span", { className: "font-bold text-sm sm:text-base text-slate-900 dark:text-white capitalize" }, basic.course_level.replace(/_/g, ' '))))),
                    React.createElement("section", { className: "space-y-4" },
                        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-semibold" },
                            React.createElement(UserCheck, { className: "w-3.5 h-3.5" }),
                            React.createElement("span", null, "Eligibility & Fit")),
                        React.createElement("h2", { className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" }, "Is This Course Right for You?"),
                        React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-4" },
                            React.createElement("div", { className: "p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2" },
                                React.createElement("div", { className: "w-9 h-9 rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400 flex items-center justify-center" },
                                    React.createElement(GraduationCap, { className: "w-5 h-5" })),
                                React.createElement("h3", { className: "font-bold text-sm text-slate-900 dark:text-white" }, "Students & Early Learners"),
                                React.createElement("p", { className: "text-xs text-slate-600 dark:text-slate-400 leading-relaxed" }, "Build rock-solid engineering intuition with step-by-step guidance and structured foundations.")),
                            React.createElement("div", { className: "p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2" },
                                React.createElement("div", { className: "w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 flex items-center justify-center" },
                                    React.createElement(Briefcase, { className: "w-5 h-5" })),
                                React.createElement("h3", { className: "font-bold text-sm text-slate-900 dark:text-white" }, "Working Developers"),
                                React.createElement("p", { className: "text-xs text-slate-600 dark:text-slate-400 leading-relaxed" }, "Upskill with modern frameworks, distributed backend patterns, and production engineering practices.")),
                            React.createElement("div", { className: "p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2" },
                                React.createElement("div", { className: "w-9 h-9 rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-400 flex items-center justify-center" },
                                    React.createElement(Lightbulb, { className: "w-5 h-5" })),
                                React.createElement("h3", { className: "font-bold text-sm text-slate-900 dark:text-white" }, "Career Switchers"),
                                React.createElement("p", { className: "text-xs text-slate-600 dark:text-slate-400 leading-relaxed" }, "Bridge your technical gaps with portfolio-ready codebases and guided mentorship.")))),
                    React.createElement("section", { id: "curriculum", className: "space-y-4 pt-4 scroll-mt-24" },
                        React.createElement("div", { className: "flex items-center justify-between" },
                            React.createElement("div", null,
                                React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-semibold mb-2" },
                                    React.createElement(BookOpen, { className: "w-3.5 h-3.5" }),
                                    React.createElement("span", null, "Syllabus Breakdown")),
                                React.createElement("h2", { className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" }, "Course Curriculum"),
                                curriculumSummary && (React.createElement("p", { className: "text-xs text-slate-500 dark:text-slate-400" }, curriculumSummary))),
                            course.curriculum && course.curriculum.length > 0 && (React.createElement(Button, { variant: "ghost", size: "sm", onClick: toggleAllModules, className: "text-xs text-blue-600 dark:text-blue-400 font-semibold" }, openModuleIds.length === course.curriculum.length ? 'Collapse All' : 'Expand All'))),
                        course.curriculum && course.curriculum.length > 0 ? (React.createElement("div", { className: "space-y-3" }, course.curriculum.map((module, mIdx) => {
                            const isOpen = openModuleIds.includes(module.module_id);
                            return (React.createElement("div", { key: module.module_id, className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs" },
                                React.createElement("button", { type: "button", onClick: () => toggleModule(module.module_id), "aria-expanded": isOpen, className: "w-full flex items-center justify-between p-4 sm:p-5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50" },
                                    React.createElement("div", { className: "flex items-center gap-3" },
                                        React.createElement("span", { className: "w-7 h-7 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0" }, mIdx + 1),
                                        React.createElement("span", { className: "font-bold text-sm sm:text-base text-slate-900 dark:text-white" }, module.title)),
                                    React.createElement("div", { className: "flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400" },
                                        React.createElement("span", null,
                                            module.lessons?.length || 0,
                                            " lessons"),
                                        React.createElement(ChevronDown, { className: `w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}` }))),
                                isOpen && module.lessons && module.lessons.length > 0 && (React.createElement("div", { className: "px-5 pb-4 space-y-2 border-t border-slate-100 dark:border-slate-800/80 pt-3" }, module.lessons.map((lesson) => (React.createElement("div", { key: lesson.lesson_id, className: "flex items-center justify-between py-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300" },
                                    React.createElement("div", { className: "flex items-center gap-2.5" },
                                        lesson.lesson_type === 'article' ? (React.createElement(FileText, { className: "w-4 h-4 text-slate-400 shrink-0" })) : lesson.lesson_type === 'quiz' ? (React.createElement(HelpCircle, { className: "w-4 h-4 text-slate-400 shrink-0" })) : (React.createElement(PlayCircle, { className: "w-4 h-4 text-slate-400 shrink-0" })),
                                        React.createElement("span", { className: "truncate max-w-sm sm:max-w-md" }, lesson.title)),
                                    React.createElement("div", { className: "flex items-center gap-2" },
                                        lesson.is_preview && (React.createElement(Badge, { variant: "secondary", className: "text-[10px] uppercase font-bold py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border-0" }, "Preview")),
                                        lesson.duration_seconds > 0 && (React.createElement("span", { className: "text-xs text-slate-400" },
                                            Math.round(lesson.duration_seconds / 60),
                                            "m"))))))))));
                        }))) : (React.createElement("div", { className: "p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 text-sm" }, "Curriculum details are being finalized for upcoming cohorts."))),
                    React.createElement("section", { className: "space-y-3" },
                        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 text-xs font-semibold" },
                            React.createElement(ShieldCheck, { className: "w-3.5 h-3.5" }),
                            React.createElement("span", null, "Readiness")),
                        React.createElement("h2", { className: "text-xl font-bold text-slate-900 dark:text-white" }, "What You Should Know Before Starting"),
                        learning?.prerequisites && learning.prerequisites.length > 0 ? (React.createElement("ul", { className: "space-y-2 text-sm text-slate-600 dark:text-slate-300" }, learning.prerequisites.map((req, idx) => (React.createElement("li", { key: idx, className: "flex items-center gap-2" },
                            React.createElement(CheckCircle2, { className: "w-4 h-4 text-emerald-500 shrink-0" }),
                            React.createElement("span", null, req)))))) : (React.createElement("p", { className: "text-sm text-slate-600 dark:text-slate-300" }, "No advanced prerequisites required. Basic computer literacy and enthusiasm to write code are all you need to begin."))),
                    batches.length > 0 && (React.createElement("section", { className: "space-y-4" },
                        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-semibold" },
                            React.createElement(Calendar, { className: "w-3.5 h-3.5" }),
                            React.createElement("span", null, "Cohort Timings")),
                        React.createElement("h2", { className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" }, "Upcoming Cohort Schedules"),
                        React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4" }, batches.map((batch) => (React.createElement("div", { key: batch.batch_id, className: "p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 shadow-2xs" },
                            React.createElement("div", { className: "flex items-center justify-between" },
                                React.createElement("span", { className: "font-bold text-sm text-slate-900 dark:text-white" }, batch.batch_name),
                                React.createElement(Badge, { variant: "primary", className: "text-xs bg-blue-600 text-white font-semibold" },
                                    batch.seats_available,
                                    " seats left")),
                            React.createElement("div", { className: "text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2" },
                                React.createElement(Calendar, { className: "w-3.5 h-3.5 text-blue-600 dark:text-blue-400" }),
                                React.createElement("span", null,
                                    "Starts: ",
                                    new Date(batch.start_date).toLocaleDateString('en-IN', { dateStyle: 'medium' }))),
                            batch.class_timing && (React.createElement("div", { className: "text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2" },
                                React.createElement(Clock, { className: "w-3.5 h-3.5 text-blue-600 dark:text-blue-400" }),
                                React.createElement("span", null,
                                    batch.class_timing,
                                    " (",
                                    batch.class_days,
                                    ")"))))))))),
                    benefits?.certificate_enabled && (React.createElement("section", { className: "p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white shadow-lg space-y-6" },
                        React.createElement("div", { className: "space-y-2" },
                            React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold border border-blue-400/30" },
                                React.createElement(Award, { className: "w-3.5 h-3.5" }),
                                React.createElement("span", null, "Verified Credential")),
                            React.createElement("h2", { className: "text-xl sm:text-2xl font-bold tracking-tight" }, "Earn Your Certificate"),
                            React.createElement("p", { className: "text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl" }, "Demonstrate your competence with an official, tamper-proof Vidyarthiwala digital certificate recognized across modern technology organizations.")),
                        React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2" },
                            React.createElement("div", { className: "p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2" },
                                React.createElement(CheckCircle2, { className: "w-5 h-5 text-emerald-400" }),
                                React.createElement("h4", { className: "font-bold text-sm text-white" }, "100% Completion"),
                                React.createElement("p", { className: "text-xs text-slate-300 leading-relaxed" }, "Complete all curriculum lessons, interactive exercises, and lecture checkpoints.")),
                            React.createElement("div", { className: "p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2" },
                                React.createElement(CheckCircle2, { className: "w-5 h-5 text-emerald-400" }),
                                React.createElement("h4", { className: "font-bold text-sm text-white" }, "Project Evaluation"),
                                React.createElement("p", { className: "text-xs text-slate-300 leading-relaxed" }, "Submit and successfully pass practical project evaluations evaluated by mentors.")),
                            React.createElement("div", { className: "p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2" },
                                React.createElement(CheckCircle2, { className: "w-5 h-5 text-emerald-400" }),
                                React.createElement("h4", { className: "font-bold text-sm text-white" }, "Online Verification"),
                                React.createElement("p", { className: "text-xs text-slate-300 leading-relaxed" }, "Includes unique verification code and shareable URL for LinkedIn & resumes."))))),
                    instructor && (React.createElement("section", { className: "space-y-4" },
                        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-semibold" },
                            React.createElement(Users, { className: "w-3.5 h-3.5" }),
                            React.createElement("span", null, "Expert Faculty")),
                        React.createElement("h2", { className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" }, "Meet Your Instructor"),
                        React.createElement("div", { className: "p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row gap-6 items-start" },
                            instructor.photo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            React.createElement("img", { src: instructor.photo_url, alt: instructor.name, className: "w-20 h-20 rounded-2xl object-cover ring-2 ring-blue-500/20 shrink-0" })) : (React.createElement("div", { className: "w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-2xl shrink-0" }, instructor.name.charAt(0))),
                            React.createElement("div", { className: "space-y-2 flex-1" },
                                React.createElement("div", null,
                                    React.createElement(Link, { href: `/instructors/${instructor.id}`, className: "text-lg font-bold text-slate-900 dark:text-white hover:text-blue-600 transition-colors" }, instructor.name),
                                    instructor.designation && (React.createElement("p", { className: "text-xs text-slate-500 dark:text-slate-400" },
                                        instructor.designation,
                                        " ",
                                        instructor.experience_years ? `• ${instructor.experience_years}+ Years Experience` : ''))),
                                instructor.bio && (React.createElement("p", { className: "text-sm text-slate-600 dark:text-slate-300 leading-relaxed" }, instructor.bio)),
                                React.createElement(Link, { href: `/instructors/${instructor.id}`, className: "inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline pt-2" },
                                    React.createElement("span", null, "View full profile & courses"),
                                    React.createElement(ArrowRight, { className: "w-3.5 h-3.5" })))))),
                    React.createElement(CourseReviewsSection, { courseId: basic.id, courseSlug: basic.slug, isEnrolled: isEnrolled, initialSummary: socialProof?.reviews_summary }),
                    verifiedFaqs.length > 0 && (React.createElement("section", { className: "space-y-4" },
                        React.createElement("div", { className: "flex items-center gap-2" },
                            React.createElement(HelpCircle, { className: "w-5 h-5 text-blue-600 dark:text-blue-400" }),
                            React.createElement("h2", { className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-white" }, "Frequently Asked Questions")),
                        React.createElement("div", { className: "space-y-3" }, verifiedFaqs.map((faq) => {
                            const isOpen = openFaqIds.includes(faq.id);
                            return (React.createElement("div", { key: faq.id, className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs" },
                                React.createElement("button", { type: "button", onClick: () => toggleFaq(faq.id), "aria-expanded": isOpen, className: "w-full flex items-center justify-between p-4 sm:p-5 text-left font-semibold text-sm sm:text-base text-slate-900 dark:text-white" },
                                    React.createElement("span", null, faq.question),
                                    React.createElement(ChevronDown, { className: `w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ml-4 ${isOpen ? 'rotate-180' : ''}` })),
                                isOpen && (React.createElement("div", { className: "px-5 pb-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3" }, faq.answer))));
                        }))))),
                React.createElement("div", { className: "hidden lg:block lg:col-span-1" }))),
        relatedCourses.length > 0 && (React.createElement("section", { className: "py-16 bg-slate-50/50 dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800" },
            React.createElement("div", { className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" },
                React.createElement("div", { className: "flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8" },
                    React.createElement("div", null,
                        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-xs font-semibold mb-2" },
                            React.createElement(Sparkles, { className: "w-3.5 h-3.5" }),
                            React.createElement("span", null, "Curated Recommendations")),
                        React.createElement("h2", { className: "text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight" }, "Explore Related Programs")),
                    React.createElement(Link, { href: "/courses" },
                        React.createElement(Button, { variant: "outline", size: "sm", className: "gap-1.5 font-semibold" },
                            React.createElement("span", null, "View Full Catalog"),
                            React.createElement(ArrowRight, { className: "w-4 h-4" })))),
                React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" }, relatedCourses.map((relCourse) => (React.createElement(CourseCard, { key: relCourse.id, course: relCourse }))))))),
        React.createElement("section", { className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16" },
            React.createElement("div", { className: "p-8 sm:p-12 rounded-3xl bg-slate-900 text-white text-center space-y-6 shadow-xl relative overflow-hidden" },
                React.createElement("div", { className: "absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" }),
                React.createElement("div", { className: "max-w-2xl mx-auto space-y-3 relative z-10" },
                    React.createElement("h2", { className: "text-2xl sm:text-3xl font-extrabold tracking-tight" }, "Ready to Start Your Learning Journey?"),
                    React.createElement("p", { className: "text-sm sm:text-base text-slate-300 leading-relaxed" }, "Take the next step towards developing practical skills and building your knowledge with Vidyarthiwala.")),
                React.createElement("div", { className: "pt-2 relative z-10" }, isEnrolled ? (React.createElement(Link, { href: "/student/dashboard" },
                    React.createElement(Button, { variant: "success", size: "lg", className: "font-bold gap-2 text-base px-8" },
                        React.createElement(CheckCircle2, { className: "w-5 h-5" }),
                        "Go to Dashboard"))) : isFree ? (React.createElement("div", { className: "inline-block" },
                    React.createElement(FreeEnrollButton, { courseId: basic.id, courseSlug: basic.slug, isAlreadyEnrolled: isEnrolled, className: "px-8" }))) : isDemoAvailable ? (React.createElement(Button, { variant: "primary", size: "lg", onClick: handleOpenDemoModal, className: "font-bold gap-2 text-base px-8 shadow-lg shadow-blue-500/25" },
                    React.createElement(Video, { className: "w-5 h-5" }),
                    "Book Free Demo Class")) : (React.createElement(Button, { variant: "primary", size: "lg", onClick: handleHeroPrimaryAction, className: "font-bold gap-2 text-base px-8 shadow-lg shadow-blue-500/25" },
                    React.createElement(ArrowRight, { className: "w-5 h-5" }),
                    "Enroll in This Course"))))),
        React.createElement("div", { className: "lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-4 shadow-2xl" },
            React.createElement("div", { className: "max-w-md mx-auto" }, isEnrolled ? (React.createElement(Button, { variant: "success", onClick: () => router.push('/student/dashboard'), className: "w-full font-bold" }, "Go to Dashboard")) : isFree ? (React.createElement(FreeEnrollButton, { courseId: basic.id, courseSlug: basic.slug, isAlreadyEnrolled: isEnrolled })) : isDemoAvailable ? (React.createElement(Button, { variant: "primary", onClick: handleOpenDemoModal, className: "w-full font-bold shadow-md shadow-blue-500/20" }, "Book Demo")) : (React.createElement(Button, { variant: "primary", onClick: () => router.push(`/contact?course=${basic.slug}`), className: "w-full font-bold shadow-md shadow-blue-500/20" }, "Enquire Now")))),
        React.createElement(DemoBookingModal, { isOpen: demoModalOpen, onClose: () => setDemoModalOpen(false), courseId: basic.id, courseSlug: basic.slug, courseTitle: basic.course_name }),
        React.createElement(EligibilityCheckModal, { isOpen: eligibilityModalOpen, onClose: () => setEligibilityModalOpen(false), courseId: basic.id, courseTitle: basic.course_name, minQualification: course.eligibility?.minimum_qualification, experienceRequired: course.eligibility?.experience_required })));
}
export default CourseDetailView;
