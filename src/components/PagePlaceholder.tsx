import type { ReactNode } from "react";

export function PagePlaceholder({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="page">
      <h1>{title}</h1>
      <div className="surface placeholder-content">
        {children ?? <p className="secondary-text">این صفحه در مرحله‌ی بعد تکمیل خواهد شد.</p>}
      </div>
    </section>
  );
}
