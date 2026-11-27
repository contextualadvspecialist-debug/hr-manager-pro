

import React from 'react';
import { NeumorphicButton } from './NeumorphicButton';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({ currentPage, totalItems, itemsPerPage, onPageChange }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  if (totalPages <= 1) return null;

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  return (
    <div className="flex items-center justify-between text-text-secondary p-4 flex-wrap gap-4">
      <div>
        Показано <span className="font-bold text-text-primary">{(currentPage - 1) * itemsPerPage + 1}</span> - <span className="font-bold text-text-primary">{Math.min(currentPage * itemsPerPage, totalItems)}</span> из <span className="font-bold text-text-primary">{totalItems}</span>
      </div>
      <div className="flex items-center gap-4">
        <NeumorphicButton
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
        >
          На первую
        </NeumorphicButton>
        <NeumorphicButton
          onClick={handlePrevious}
          disabled={currentPage === 1}
        >
          Назад
        </NeumorphicButton>
        <div className="px-4 py-2 rounded-xl bg-base shadow-neumorphic-inset text-text-primary">
          {currentPage} / {totalPages}
        </div>
        <NeumorphicButton
          onClick={handleNext}
          disabled={currentPage === totalPages}
        >
          Вперед
        </NeumorphicButton>
      </div>
    </div>
  );
};
