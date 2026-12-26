import React from 'react';
import { cn } from "file:///D:/Course_plateform/frontend/tests/.tmp_dur_utils_ts_1798288653479_g622ye1r0rn.mjs";
export function Card({ className, ...props }) {
    return (React.createElement("div", { className: cn('rounded-xl border border-slate-200/80 bg-white text-slate-900 shadow-sm transition-all dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100', className), ...props }));
}
export function CardHeader({ className, ...props }) {
    return React.createElement("div", { className: cn('flex flex-col space-y-1.5 p-6', className), ...props });
}
export function CardTitle({ className, ...props }) {
    return (React.createElement("h3", { className: cn('text-xl font-bold tracking-tight text-slate-900 dark:text-white', className), ...props }));
}
export function CardDescription({ className, ...props }) {
    return (React.createElement("p", { className: cn('text-sm text-slate-500 dark:text-slate-400', className), ...props }));
}
export function CardContent({ className, ...props }) {
    return React.createElement("div", { className: cn('p-6 pt-0', className), ...props });
}
export function CardFooter({ className, ...props }) {
    return (React.createElement("div", { className: cn('flex items-center p-6 pt-0 border-t border-slate-100 dark:border-slate-800/60 mt-4', className), ...props }));
}
