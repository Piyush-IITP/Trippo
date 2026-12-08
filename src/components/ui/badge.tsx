import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight transition-colors',
  {
    variants: {
      variant: {
        default: 'border-white/20 bg-white/10 text-white',
        secondary: 'border-white/15 bg-white/[0.06] text-white/75',
        success: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
        warning: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
        danger: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
        accent: 'border-white/40 bg-white text-neutral-950 font-semibold',
        indigo: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
