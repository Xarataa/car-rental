import type { ReactNode } from "react";

export default function AuthCard({
  icon,
  title,
  subtitle,
  children,
  footer,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="flex justify-center px-4 py-12 sm:py-20">
      <div className="w-full max-w-md">
        <div className="card p-6 shadow-lift sm:p-8">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-strong">
            {icon}
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle ? <p className="mt-1.5 text-sm text-muted">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
        {footer ? <p className="mt-6 text-center text-sm text-muted">{footer}</p> : null}
      </div>
    </main>
  );
}
