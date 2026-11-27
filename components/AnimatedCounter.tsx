
import React, { useEffect } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

interface AnimatedCounterProps {
  value: number;
  duration?: number; // Оставлено для совместимости интерфейса, но useSpring использует физику
  formatter?: (val: number) => string;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({ 
  value, 
  formatter = (val) => val.toString(),
  className = '' 
}) => {
  // Настройка физики пружины:
  // mass: инерция
  // stiffness: жесткость пружины (скорость)
  // damping: гашение колебаний (чтобы цифры не прыгали туда-сюда в конце)
  const spring = useSpring(0, { mass: 0.8, stiffness: 75, damping: 15 });
  
  // Трансформируем "сырое" значение пружины в отформатированную строку для вывода
  const display = useTransform(spring, (current) => {
    // Если целевое значение дробное (например конверсия 12.5%), показываем дроби.
    // Если целое (например 100 кандидатов), округляем до целого в процессе анимации.
    const isFloat = value % 1 !== 0;
    const processed = isFloat ? parseFloat(current.toFixed(1)) : Math.round(current);
    
    return formatter(processed);
  });

  useEffect(() => {
    // При изменении значения плавно переходим к нему
    spring.set(value);
  }, [spring, value]);

  return (
    <motion.span className={className}>
      {display}
    </motion.span>
  );
};
