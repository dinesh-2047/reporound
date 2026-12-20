import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { twMerge } from 'tailwind-merge'
import { clsx } from 'clsx'
import type { ComponentProps } from 'react'
const variants = cva('btn', {
  variants: { variant: { primary: 'primary', secondary: 'secondary', ghost: 'ghost' } },
  defaultVariants: { variant: 'secondary' },
})
export function Button({
  variant,
  className,
  asChild,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof variants> & { asChild?: boolean }) {
  const C = asChild ? Slot : 'button'
  return <C className={twMerge(clsx(variants({ variant }), className))} {...props} />
}
