import { cn } from '../../lib/utils'

export const Card = ({ className, children, ...props }) => {
    return (
        <div className={cn('rounded-2xl border border-slate-100 bg-white/50 backdrop-blur-sm shadow-soft', className)} {...props}>
            {children}
        </div>
    )
}

export const CardHeader = ({ className, children, ...props }) => (
    <div className={cn('flex flex-col space-y-1.5 p-6', className)} {...props}>{children}</div>
)

export const CardTitle = ({ className, children, ...props }) => (
    <h3 className={cn('font-heading font-semibold leading-none tracking-tight text-slate-900', className)} {...props}>{children}</h3>
)

export const CardDescription = ({ className, children, ...props }) => (
    <p className={cn('text-sm text-slate-500', className)} {...props}>{children}</p>
)

export const CardContent = ({ className, children, ...props }) => (
    <div className={cn('p-6 pt-0', className)} {...props}>{children}</div>
)

export const CardFooter = ({ className, children, ...props }) => (
    <div className={cn('flex items-center p-6 pt-0', className)} {...props}>{children}</div>
)
