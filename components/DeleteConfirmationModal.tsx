import React from 'react';
import type { Contact } from '../types';
import { Modal } from './Modal';
import { NeumorphicButton } from './NeumorphicButton';
import { TrashIcon } from './icons';

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  contact: Contact | null;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({ isOpen, onClose, onConfirm, contact }) => {
  if (!isOpen || !contact) {
    return null;
  }

  const fullName = `${contact.firstName || ''} ${contact.lastName || ''}`.trim() || 'этот контакт';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Подтвердите удаление">
      <div className="space-y-6">
        <p className="text-text-secondary">
          Вы уверены, что хотите удалить <strong>{fullName}</strong>?
        </p>
        <p className="text-sm text-warning bg-base p-3 rounded-lg shadow-neumorphic-inset">
          Это действие нельзя будет отменить. Контакт будет удален как из приложения, так и из связанной Google Таблицы.
        </p>
        <div className="flex justify-end items-center gap-4 pt-4">
          <NeumorphicButton type="button" onClick={onClose}>
            Отмена
          </NeumorphicButton>
          <NeumorphicButton
            type="button"
            onClick={onConfirm}
            className="!text-error hover:!text-red-500 flex items-center gap-2"
          >
            <TrashIcon size={16} />
            Да, удалить
          </NeumorphicButton>
        </div>
      </div>
    </Modal>
  );
};
