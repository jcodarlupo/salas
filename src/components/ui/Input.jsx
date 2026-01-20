import React from 'react'
import { cn } from '../../lib/utils'

export const Input = React.forwardRef(({ className, ...props }, ref) => {
    return (
        <input
            className={cn(
                'flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 transition-all duration-200 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:cursor-not-allowed disabled:opacity-50',
                className
            )}
            ref={ref}
            {...props}
        />
    )
})

Input.displayName = "Input"
