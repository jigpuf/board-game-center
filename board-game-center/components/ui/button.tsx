import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

const buttonVariants = cva(
  'bgc:inline-flex bgc:items-center bgc:justify-center bgc:gap-2 bgc:whitespace-nowrap bgc:rounded-full bgc:font-semibold bgc:transition bgc:focus-visible:outline-none bgc:focus-visible:ring-2 bgc:focus-visible:ring-brass bgc:focus-visible:ring-offset-2 bgc:focus-visible:ring-offset-ink bgc:disabled:pointer-events-none bgc:disabled:opacity-40',
  {
    variants: {
      variant: {
        default: 'bgc:bg-brass bgc:text-ink bgc:hover:bg-[#f0c56f] bgc:active:bg-[#f0c56f]',
        secondary: 'bgc:bg-white/10 bgc:text-cream bgc:hover:bg-white/15 bgc:active:bg-white/15',
        outline: 'bgc:border bgc:border-white/20 bgc:bg-transparent bgc:text-cream bgc:hover:bg-white/10 bgc:active:bg-white/10',
        ghost: 'bgc:bg-transparent bgc:text-cream bgc:hover:bg-white/10 bgc:active:bg-white/10',
      },
      size: {
        default: 'bgc:h-11 bgc:min-h-11 bgc:px-4 bgc:text-sm',
        sm: 'bgc:h-11 bgc:min-h-11 bgc:px-3 bgc:text-sm',
        lg: 'bgc:h-12 bgc:min-h-12 bgc:px-6 bgc:text-base',
        icon: 'bgc:h-11 bgc:min-h-11 bgc:w-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, type, ...props },
  ref,
) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      type={asChild ? undefined : (type ?? 'button')}
      {...props}
    />
  )
})
