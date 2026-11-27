import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

interface CustomProps {
  children: React.ReactNode;
  variant?: 'outer' | 'inner';
  shape?: 'rounded' | 'pill' | 'circle';
  className?: string;
}

// We intersect React.ButtonHTMLAttributes to ensure all standard button attributes (onClick, disabled, type, etc.) are explicitly supported.
// HTMLMotionProps<"button"> adds the animation props.
type NeumorphicButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & HTMLMotionProps<"button"> & CustomProps;

export const NeumorphicButton: React.FC<NeumorphicButtonProps> = ({
  children,
  variant = 'outer',
  shape = 'rounded',
  className = '',
  disabled,
  ...props
}) => {
  // CSS Variables defined in index.html :root
  const outerShadow = '6px 6px 12px var(--color-shadow-dark), -6px -6px 12px var(--color-shadow-light)';
  const innerShadow = 'inset 6px 6px 12px var(--color-shadow-dark), inset -6px -6px 12px var(--color-shadow-light)';

  const baseClasses =
    'transition-colors duration-200 focus:outline-none text-text-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center select-none';
  
  const variantClasses =
    variant === 'outer'
      ? 'bg-base hover:text-accent'
      : 'bg-base text-accent';
  
  const shapeClasses = {
    rounded: 'px-4 py-2 rounded-xl',
    pill: 'px-6 py-2 rounded-full',
    circle: 'p-3 rounded-full aspect-square',
  };

  return (
    <motion.button
      className={`${baseClasses} ${variantClasses} ${shapeClasses[shape]} ${className}`}
      disabled={disabled}
      // Start with the correct shadow based on variant immediately (no mount animation)
      initial={false}
      animate={{
        boxShadow: variant === 'outer' ? outerShadow : innerShadow,
        scale: 1,
      }}
      whileHover={!disabled ? { 
        scale: 1.05,
      } : {}}
      whileTap={!disabled ? { 
        scale: 0.95, 
        boxShadow: innerShadow, // "Press" the button into the surface
      } : {}}
      transition={{ 
        type: "spring", 
        stiffness: 400, 
        damping: 17 
      }}
      {...props}
    >
      {children}
    </motion.button>
  );
};