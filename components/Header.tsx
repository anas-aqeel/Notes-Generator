
import React from 'react';
import { SparklesIcon } from './icons';

export const Header: React.FC = () => {
  return (
    <header className="text-center p-6 bg-slate-50">
      <div className="flex items-center justify-center gap-3 mb-2">
        <SparklesIcon className="w-8 h-8 text-indigo-500" />
        <h1 className="text-4xl font-bold text-slate-800">
          Notes Creator
        </h1>
      </div>
      <p className="text-slate-500 text-lg">
        Turn anything into smart, beautiful notes.
      </p>
    </header>
  );
};
