
import React, { useState, useEffect } from 'react';
import type { UsefulNote } from '../types';
import { Modal } from './Modal';
import { NeumorphicButton } from './NeumorphicButton';

export const UsefulNoteModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSave: (note: UsefulNote | Omit<UsefulNote, 'id' | 'createdAt' | 'updatedAt'>) => void;
  note: UsefulNote | Omit<UsefulNote, 'id' | 'createdAt' | 'updatedAt'> | null;
}> = ({ isOpen, onClose, onSave, note }) => {
  const [currentNote, setCurrentNote] = useState<UsefulNote | Omit<UsefulNote, 'id' | 'createdAt' | 'updatedAt'> | null>(note);

  useEffect(() => {
    setCurrentNote(note);
  }, [note]);

  if (!isOpen || !currentNote) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setCurrentNote(prev => prev ? { ...prev, [name]: value } : null);
  };
  
  const handleSave = () => {
      if (currentNote) {
          onSave(currentNote);
      }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={'id' in currentNote ? "Редактировать заметку" : "Новая заметка"} size="large">
      <div className="space-y-4">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-text-secondary mb-1">Название</label>
          <input
            type="text"
            id="title"
            name="title"
            value={currentNote.title || ''}
            onChange={handleChange}
            placeholder="Название заметки"
            className="w-full px-3 py-2 rounded-lg bg-base text-text-primary border-transparent placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset"
          />
        </div>
        <div>
          <label htmlFor="content" className="block text-sm font-medium text-text-secondary mb-1">Содержание</label>
          <textarea
            id="content"
            name="content"
            value={currentNote.content || ''}
            onChange={handleChange}
            rows={12}
            className="w-full px-3 py-2 rounded-lg bg-base text-text-primary border-transparent placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent custom-scrollbar"
            placeholder="Введите текст заметки..."
          />
        </div>
        <div className="flex justify-end gap-4 pt-4">
          <NeumorphicButton type="button" onClick={onClose}>
            Отмена
          </NeumorphicButton>
          <NeumorphicButton type="button" onClick={handleSave} className="font-bold !text-accent">
            Сохранить
          </NeumorphicButton>
        </div>
      </div>
    </Modal>
  );
};
