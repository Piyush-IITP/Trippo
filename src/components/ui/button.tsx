import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'btn-tactile inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-0 disabled:pointer-events-none disabled:opacity-50 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.95] cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-white text-neutral-950 shadow-xs hover:bg-neutral-100 hover:shadow-md',
        secondary:
          'border border-white/15 bg-white/10 text-white hover:bg-white/20',
        outline:
          'border border-white/25 bg-white/[0.06] text-white backdrop-blur-md hover:border-white/45 hover:bg-white/[0.14]',
        ghost: 'text-white/75 hover:bg-white/10 hover:text-white',
        destructive:
          'bg-rose-600 text-white shadow-xs hover:bg-rose-500 hover:shadow-md',
        accent:
          'bg-emerald-400 text-neutral-950 shadow-sm hover:bg-emerald-300 hover:shadow-md',
        glass:
          'border border-white/25 bg-white/12 text-white backdrop-blur-md hover:bg-white/22 hover:shadow-lg',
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
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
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
