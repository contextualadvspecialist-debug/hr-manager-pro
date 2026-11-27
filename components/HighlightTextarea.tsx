
import React, { useRef } from 'react';

interface HighlightTextareaProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onClick?: (e: React.MouseEvent<HTMLTextAreaElement>) => void;
  onKeyUp?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  className?: string;
}

export const HighlightTextarea: React.FC<HighlightTextareaProps> = ({ value, onChange, onClick, onKeyUp, placeholder, className = '' }) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);

    const handleScroll = () => {
        if (backdropRef.current && textareaRef.current) {
            backdropRef.current.scrollTop = textareaRef.current.scrollTop;
        }
    };

    // Highlight logic
    const renderHighlights = (text: string) => {
        // Split by variable pattern {{...}}
        const parts = text.split(/(\{\{.*?\}\})/g);
        return parts.map((part, index) => {
            if (part.match(/^\{\{.*?\}\}$/)) {
                return <span key={index} className="text-warning font-bold opacity-100">{part}</span>;
            }
            return <span key={index}>{part}</span>;
        });
    };
    
    // Shared styles to ensure perfect alignment
    const commonStyle = "font-mono text-sm leading-relaxed p-4 w-full h-full whitespace-pre-wrap break-words border-none outline-none bg-transparent";

    return (
        <div className={`relative rounded-xl bg-base shadow-neumorphic-inset overflow-hidden group ${className}`}>
            {/* Backdrop for highlighting */}
            <div 
                ref={backdropRef}
                className={`absolute inset-0 z-0 text-text-primary pointer-events-none ${commonStyle} overflow-hidden opacity-80`}
                aria-hidden="true"
            >
                {value ? renderHighlights(value) : <span className="text-text-secondary opacity-50">{placeholder}</span>}
                {/* Add a break at the end to match textarea behavior if ending with newline */}
                {value.endsWith('\n') && <br />}
            </div>

            {/* Actual Textarea */}
            <textarea
                ref={textareaRef}
                value={value}
                onChange={onChange}
                onClick={onClick}
                onKeyUp={onKeyUp}
                onScroll={handleScroll}
                className={`relative z-10 text-transparent caret-text-primary resize-none custom-scrollbar ${commonStyle}`}
                style={{ 
                    backgroundColor: 'transparent', 
                    color: 'transparent', 
                    caretColor: 'var(--color-text-primary)' 
                }}
                spellCheck={false}
                autoCapitalize="off"
            />
        </div>
    );
};
