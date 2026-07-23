import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tight?: boolean;
  hover?: boolean;
  children: ReactNode;
}

export function Card({ tight, hover, className = '', children, ...rest }: CardProps) {
  const classes = ['card', tight ? 'card-tight' : '', hover ? 'card-hover' : '', className]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={classes} {...rest}>
      {children}
    </div>
  );
}
