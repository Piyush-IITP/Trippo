import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'btn-tactile inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 focus-visible:ring-offset-0 disabled:pointer-events-none disabled:opacity-50 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96] cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'border border-cyan-400/80 bg-[#061824]/80 text-white backdrop-blur-md shadow-[0_0_16px_rgba(34,211,238,0.26),inset_0_0_12px_rgba(34,211,238,0.12)] hover:border-cyan-300 hover:bg-cyan-400/18 hover:shadow-[0_0_24px_rgba(34,211,238,0.48),inset_0_0_16px_rgba(34,211,238,0.2)]',
        secondary:
          'border border-cyan-300/35 bg-[#061824]/55 text-cyan-50 backdrop-blur-md shadow-[0_0_10px_rgba(34,211,238,0.12)] hover:border-cyan-300/75 hover:bg-cyan-400/14 hover:text-white',
        outline:
          'border border-cyan-300/40 bg-black/45 text-white/95 backdrop-blur-md hover:border-cyan-300/85 hover:bg-cyan-400/14 hover:text-white hover:shadow-[0_0_18px_rgba(34,211,238,0.26)]',
        ghost: 'text-white/80 hover:bg-cyan-400/12 hover:text-cyan-100',
        destructive:
          'border border-rose-400/80 bg-[#240812]/78 text-rose-100 backdrop-blur-md shadow-[0_0_14px_rgba(251,113,133,0.25),inset_0_0_10px_rgba(251,113,133,0.12)] hover:border-rose-300 hover:bg-rose-500/20 hover:text-white',
        accent:
          'border border-emerald-400/80 bg-[#06201c]/78 text-emerald-100 backdrop-blur-md shadow-[0_0_16px_rgba(52,211,153,0.28),inset_0_0_12px_rgba(52,211,153,0.12)] hover:border-emerald-300 hover:bg-emerald-400/20 hover:text-white',
        glass:
          'border border-cyan-300/50 bg-cyan-950/35 text-white backdrop-blur-md shadow-[0_0_14px_rgba(34,211,238,0.18)] hover:border-cyan-300/90 hover:bg-cyan-400/18 hover:shadow-[0_0_22px_rgba(34,211,238,0.38)]',
      },
      size: {
        default: 'h-10 px-5 py-2',
        sm: 'h-8 px-3.5 text-xs',
        lg: 'h-12 px-6 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';
