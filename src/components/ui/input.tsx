import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-lg border border-white/20 bg-white/[0.06] px-3 py-2 text-sm text-white placeholder:text-white/40 transition-colors focus:border-emerald-400/80 focus:bg-white/[0.1] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 [color-scheme:dark]',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[80px] w-full rounded-lg border border-white/20 bg-white/[0.06] px-3 py-2 text-sm text-white placeholder:text-white/40 transition-colors focus:border-emerald-400/80 focus:bg-white/[0.1] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 [color-scheme:dark]',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-lg border border-white/20 bg-neutral-900/85 px-3 py-2 text-sm text-white transition-colors focus:border-emerald-400/80 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 [color-scheme:dark]',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';
