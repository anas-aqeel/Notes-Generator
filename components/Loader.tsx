
import React from 'react';

const thinkingMessages = [
  "Brewing up some knowledge...",
  "Untangling complex ideas...",
  "Connecting the dots for you...",
  "Turning chaos into clarity...",
  "Distilling the essentials...",
  "Crafting your personal lesson...",
  "AI gears are turning...",
];

export const Loader: React.FC = () => {
    const [message, setMessage] = React.useState(thinkingMessages[0]);

    React.useEffect(() => {
        const intervalId = setInterval(() => {
            setMessage(prev => {
                const currentIndex = thinkingMessages.indexOf(prev);
                const nextIndex = (currentIndex + 1) % thinkingMessages.length;
                return thinkingMessages[nextIndex];
            });
        }, 2500);

        return () => clearInterval(intervalId);
    }, []);


  return (
    <div className="flex flex-col items-center justify-center space-y-4 p-8">
      <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-indigo-500"></div>
      <p className="text-slate-600 text-lg font-medium transition-opacity duration-500">{message}</p>
    </div>
  );
};
