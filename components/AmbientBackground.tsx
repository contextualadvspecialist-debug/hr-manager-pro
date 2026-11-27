import React from 'react';

export const AmbientBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-base">
      {/* Blob 1: Accent Color */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-accent rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob"></div>
      
      {/* Blob 2: Secondary Color (derived from text-secondary or hardcoded variant) */}
      <div className="absolute top-0 -right-4 w-72 h-72 bg-text-secondary rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob animation-delay-2000"></div>
      
      {/* Blob 3: Warning/Tertiary Color */}
      <div className="absolute -bottom-8 left-20 w-72 h-72 bg-accent-hover rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob animation-delay-4000"></div>

      {/* Glassmorphism Overlay: Smooths everything out and adds noise/texture if needed */}
      <div className="absolute inset-0 backdrop-blur-[100px]"></div>
    </div>
  );
};