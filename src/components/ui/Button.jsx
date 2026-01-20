import { cn } from '../../lib/utils'

export const Button = ({ className, variant = 'primary', size = 'md', ...props }) => {
    const variants = {
        primary: 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-500/30',
        secondary: 'bg-white text-slate-900 border border-slate-200 hover:bg-slate-50',
        danger: 'bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-500/30',
        ghost: 'hover:bg-primary-50 text-slate-700 hover:text-primary-700',
    }

    const sizes = {
        sm: 'px-3 py-1.5 text-sm',
        md: 'px-5 py-2.5',
        lg: 'px-6 py-3 text-lg',
    }

    return (
        <button
            className={cn(
                'inline-flex items-center justify-center rounded-xl font-heading font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]',
                variants[variant],
                sizes[size],
                className
            )}
            {...props}
        />
    )
}
