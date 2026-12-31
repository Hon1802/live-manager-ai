import type { ReactNode } from "react";

type CardProps = {
  darkMode: boolean;
  children: ReactNode;
  className?: string;
};

export default function Card({ darkMode, children, className = "" }: CardProps) {
  return (
    <section
      data-dark={darkMode}
      className={`workspace-card ${className}`}
    >
      {children}
    </section>
  );
}