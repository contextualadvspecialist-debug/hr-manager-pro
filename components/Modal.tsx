
import React, { useEffect, useRef } from 'react';
import { XIcon } from './icons';
import { motion, AnimatePresence } from 'framer-motion';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'default' | 'large' | 'xl';
}

const dropIn = {
  hidden: {
    y: "-100vh",
    opacity: 0,
  },
  visible: {
    y: "0",
    opacity: 1,
    transition: {
      duration: 0.1,
      type: "spring",
      damping: 25,
      stiffness: 500,
    },
  },
  exit: {
    y: "100vh",
    opacity: 0,
  },
};

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'default' }) => {
  const modalRef = useRef<HTMLDivElement>(null);

  // Effect 1: Handle Focus (Run only when isOpen changes)
  useEffect(() => {
    if (isOpen) {
      // Небольшая задержка, чтобы элемент успел появиться в DOM перед фокусом
      const timer = setTimeout(() => {
        modalRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Effect 2: Handle Escape Key (Run when isOpen or onClose changes)
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  const sizeClasses = {
    default: 'max-w-2xl',
    large: 'max-w-4xl',
    xl: 'max-w-6xl',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            ref={modalRef}
            variants={dropIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={`relative bg-base w-full mx-4 rounded-2xl border border-border-color p-6 md:p-8 focus:outline-none ${sizeClasses[size]}`}
            onClick={(e) => e.stopPropagation()}
            tabIndex={-1}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 id="modal-title" className="text-2xl font-bold text-accent">{title}</h2>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-shadow-light transition-colors focus:outline-none"
                aria-label="Close modal"
              >
                <XIcon className="text-text-secondary" />
              </button>
            </div>
            <div>
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
