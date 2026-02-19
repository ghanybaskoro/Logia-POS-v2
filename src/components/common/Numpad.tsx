import React from 'react';
import { Delete } from 'lucide-react';

interface NumpadProps {
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
}

export function Numpad({ value, onChange, maxLength = 15 }: NumpadProps) {
  const handlePress = (digit: string) => {
    if (value.length >= maxLength) return;
    const newValue = value + digit;
    onChange(newValue);
  };

  const handleBackspace = () => {
    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    onChange('');
  };

  const buttons = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['C', '0', 'DEL'],
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {buttons.flat().map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => {
            if (key === 'C') handleClear();
            else if (key === 'DEL') handleBackspace();
            else handlePress(key);
          }}
          className={`
            h-14 rounded-lg text-lg font-medium transition-colors
            ${key === 'C' ? 'bg-error/20 text-error hover:bg-error/30' :
              key === 'DEL' ? 'bg-surface-elevated text-text-secondary hover:bg-surface hover:text-text-primary' :
              'bg-surface-elevated text-text-primary hover:bg-surface hover:border-primary border border-border'}
          `}
        >
          {key === 'DEL' ? <Delete className="w-5 h-5 mx-auto" /> : key}
        </button>
      ))}
    </div>
  );
}
