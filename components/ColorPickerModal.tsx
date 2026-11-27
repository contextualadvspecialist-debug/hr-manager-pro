import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { NeumorphicButton } from './NeumorphicButton';
import { ResetIcon } from './icons';

interface ColorPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  accentColor: string;
  setAccentColor: (color: string) => void;
  lightBaseColor: string;
  setLightBaseColor: (color: string) => void;
  darkBaseColor: string;
  setDarkBaseColor: (color: string) => void;
  onReset: () => void;
}

const predefinedColors = [
  '#4ECDC4', '#FF6B6B', '#F7B733', '#6A89CC', '#45B8AC', '#E84393',
  '#0984E3', '#00B894', '#F0932B', '#D63031', '#6C5CE7', '#FD79A8'
];

const ColorInput: React.FC<{
    id: string;
    label: string;
    color: string;
    setColor: (color: string) => void;
}> = ({ id, label, color, setColor }) => {
    const handleHexInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value;
        if (!value.startsWith('#')) {
            value = '#' + value.replace(/[^0-9a-fA-F]/g, '').substring(0, 6);
        }
        setColor(value);
    };

    return (
        <div className="flex-1 min-w-[150px]">
            <label htmlFor={id} className="block text-sm font-medium text-text-secondary mb-2">{label}</label>
            <div className="flex items-center gap-3 bg-base p-2 rounded-xl shadow-neumorphic-inset">
                <div className="w-10 h-10 rounded-lg shadow-neumorphic-inset p-1 bg-base relative overflow-hidden flex-shrink-0">
                    <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="w-full h-full cursor-pointer border-none bg-transparent"
                        aria-label={`Выбрать ${label}`}
                    />
                </div>
                <input
                    type="text"
                    id={id}
                    value={color}
                    onChange={handleHexInputChange}
                    className="w-full bg-transparent text-text-primary focus:outline-none"
                />
            </div>
        </div>
    );
};

export const ColorPickerModal: React.FC<ColorPickerModalProps> = ({ 
    isOpen, 
    onClose, 
    accentColor, 
    setAccentColor, 
    lightBaseColor, 
    setLightBaseColor,
    darkBaseColor,
    setDarkBaseColor,
    onReset
}) => {
  const [currentAccent, setCurrentAccent] = useState(accentColor);
  const [currentLightBase, setCurrentLightBase] = useState(lightBaseColor);
  const [currentDarkBase, setCurrentDarkBase] = useState(darkBaseColor);
  const [defaultReengVariant, setDefaultReengVariant] = useState<string>(
    () => localStorage.getItem('defaultReengagementVariant') || 'classic'
  );

  const REENG_VARIANTS = [
    { key: 'classic', label: 'Классический' },
    { key: 'a', label: 'Вариант A' },
    { key: 'b', label: 'Вариант B' },
  ];

  const handleSetReengVariant = (key: string) => {
    setDefaultReengVariant(key);
    localStorage.setItem('defaultReengagementVariant', key);
  };

  useEffect(() => {
    if (isOpen) {
        setCurrentAccent(accentColor);
        setCurrentLightBase(lightBaseColor);
        setCurrentDarkBase(darkBaseColor);
    }
  }, [isOpen, accentColor, lightBaseColor, darkBaseColor]);
  
  const handleSave = () => {
    setAccentColor(currentAccent);
    setLightBaseColor(currentLightBase);
    setDarkBaseColor(currentDarkBase);
    onClose();
  };

  const handleReset = () => {
    onReset();
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Настройка темы">
      <div className="space-y-6">
        <div>
            <h3 className="text-lg font-semibold text-text-primary mb-3">Основная тема</h3>
            <p className="text-sm text-text-secondary mb-4">Настройте базовые цвета для светлой и темной тем. Тени и цвета текста будут рассчитаны автоматически.</p>
            <div className="flex flex-col sm:flex-row gap-4">
                <ColorInput id="light-base" label="Светлая тема" color={currentLightBase} setColor={setCurrentLightBase} />
                <ColorInput id="dark-base" label="Темная тема" color={currentDarkBase} setColor={setCurrentDarkBase} />
            </div>
        </div>
        
        <div className="pt-6 border-t border-border-color">
          <h3 className="text-lg font-semibold text-text-primary mb-3">Акцентный цвет</h3>
          <div className="flex items-center gap-4 mb-4">
            <ColorInput id="accent-color" label="Текущий акцент" color={currentAccent} setColor={setCurrentAccent} />
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-12 gap-3">
            {predefinedColors.map(color => (
              <button
                key={color}
                onClick={() => setCurrentAccent(color)}
                className={`w-8 h-8 rounded-full shadow-neumorphic-sm transition-transform transform hover:scale-110 focus:outline-none ${currentAccent.toLowerCase() === color.toLowerCase() ? 'ring-2 ring-accent ring-offset-2 ring-offset-base' : ''}`}
                style={{ backgroundColor: color }}
                aria-label={`Выбрать цвет ${color}`}
              />
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-border-color">
          <h3 className="text-lg font-semibold text-text-primary mb-1">Сообщения</h3>
          <p className="text-sm text-text-secondary mb-3">Вариант по умолчанию для окна «Вернуть кандидата»</p>
          <div className="flex gap-2">
            {REENG_VARIANTS.map(v => (
              <button
                key={v.key}
                onClick={() => handleSetReengVariant(v.key)}
                className={`flex-1 py-2 px-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  defaultReengVariant === v.key
                    ? 'shadow-neumorphic-inset text-accent'
                    : 'shadow-neumorphic text-text-secondary hover:text-text-primary'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center gap-4 pt-6 border-t border-border-color">
            <NeumorphicButton type="button" onClick={handleReset} className="!text-accent flex items-center gap-2">
                <ResetIcon size={16} />
                Сбросить по умолчанию
            </NeumorphicButton>
            <div className="flex gap-4">
                <NeumorphicButton type="button" onClick={onClose}>
                    Отмена
                </NeumorphicButton>
                <NeumorphicButton type="button" onClick={handleSave} className="font-bold !text-accent">
                    Применить
                </NeumorphicButton>
            </div>
        </div>
      </div>
    </Modal>
  );
};
