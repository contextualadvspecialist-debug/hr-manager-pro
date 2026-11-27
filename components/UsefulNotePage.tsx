
import React from 'react';
import type { UsefulNote, ToastMessage } from '../types';
import { useUsefulNotes } from '../hooks/useContacts';
import { NeumorphicButton } from './NeumorphicButton';
import { PlusIcon, TrashIcon } from './icons';

const NoteCard: React.FC<{
  note: UsefulNote;
  onClick: () => void;
  onDelete: (id: number) => void;
}> = ({ note, onClick, onDelete }) => {
  const title = note.title || 'Без названия';
  const contentPreview = note.content ? (note.content.substring(0, 150) + (note.content.length > 150 ? '...' : '')) : 'Нет содержания';

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (note.id && window.confirm('Вы уверены, что хотите удалить эту заметку?')) {
      onDelete(note.id);
    }
  };

  const formatDate = (iso: string) => {
      return new Date(iso).toLocaleString('ru-RU', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
      })
  }

  return (
    <div
      className="bg-base rounded-2xl shadow-neumorphic p-4 flex flex-col gap-3 cursor-pointer hover:bg-shadow-dark transition-colors duration-200"
      onClick={onClick}
      aria-label={`Открыть заметку: ${title}`}
    >
      <h4 className="font-bold text-accent text-lg truncate" title={title}>{title}</h4>
      <div className="flex-grow min-h-[60px] text-text-secondary text-sm overflow-hidden text-ellipsis">
        <p className="whitespace-pre-wrap break-words">{contentPreview}</p>
      </div>
      <div className="flex justify-between items-center text-xs text-text-secondary pt-2 mt-auto border-t border-border-color">
        <button
          onClick={handleDelete}
          className="p-2 rounded-full text-text-secondary hover:text-error transition-colors focus:outline-none"
          aria-label="Удалить заметку"
        >
          <TrashIcon size={16} />
        </button>
        <span title={`Обновлено: ${formatDate(note.updatedAt)}`}>
            {formatDate(note.updatedAt)}
        </span>
      </div>
    </div>
  );
};

export const UsefulPage: React.FC<{ 
    addToast: (message: string, type: ToastMessage['type']) => void,
    onEditNote: (note: UsefulNote) => void
}> = ({ addToast, onEditNote }) => {
  const { notes, addNote, updateNote, deleteNote } = useUsefulNotes();

  const handleAddClick = () => {
    onEditNote({
        title: '',
        content: '',
        createdAt: '',
        updatedAt: ''
    } as UsefulNote);
  };

  return (
    <>
      <main className="flex-grow w-full overflow-y-auto custom-scrollbar p-6">
          <div className="flex justify-between items-center mb-6 gap-4">
              <h2 className="text-3xl font-bold text-text-primary">Полезное</h2>
              <div className="flex items-center gap-2">
                <NeumorphicButton
                    onClick={handleAddClick}
                    className="flex items-center gap-2"
                    aria-label="Добавить новую заметку"
                >
                    <PlusIcon />
                    <span className="hidden sm:inline">Добавить</span>
                </NeumorphicButton>
              </div>
          </div>
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6"
        >
          {notes.map(note => (
            <NoteCard
              key={note.id}
              note={note}
              onClick={() => onEditNote(note)}
              onDelete={deleteNote}
            />
          ))}
        </div>
        {notes.length === 0 && (
            <div className="text-center text-text-secondary py-16">
                <p>Здесь пока пусто.</p>
                <p>Нажмите "Добавить", чтобы создать свою первую заметку.</p>
            </div>
        )}
      </main>
    </>
  );
};
