
import React from 'react';
import { Modal } from './Modal';
import type { Contact } from '../types';

interface AnalyzeModalProps {
  isOpen: boolean;
  onClose: () => void;
  contact: Contact | null;
  onSaveToTimeline: (analysis: string) => void;
  addToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

export const AnalyzeModal: React.FC<AnalyzeModalProps> = ({ isOpen, onClose }) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="AI Анализ">
      <div className="p-4 text-center text-text-secondary">
        Функция AI Анализа отключена.
      </div>
    </Modal>
  );
};
