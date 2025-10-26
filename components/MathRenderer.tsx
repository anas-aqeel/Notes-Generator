
import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    MathJax: {
      typesetPromise: (elements?: (HTMLElement | Document)[]) => Promise<void>;
    };
  }
}

interface MathRendererProps {
  text: string;
}

// Heuristic to determine if a chunk of text is likely a list
const isList = (text: string): boolean => {
    const lines = text.trim().split('\n');
    // If there's more than one line and at least half of them start with a list marker, treat it as a list.
    if (lines.length <= 1) return false;
    const listLikeLines = lines.filter(line => /^\s*[-*•] |^\s*\d+\./.test(line)).length;
    return listLikeLines / lines.length >= 0.5;
};


export const MathRenderer: React.FC<MathRendererProps> = ({ text }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const typeset = () => {
      if (window.MathJax && ref.current) {
        window.MathJax.typesetPromise([ref.current]).catch((err) =>
          console.log('MathJax typeset error:', err)
        );
      }
    };

    if (window.MathJax) {
        typeset();
    } else {
      const script = document.getElementById('MathJax-script');
      script?.addEventListener('load', typeset);
      return () => {
        script?.removeEventListener('load', typeset);
      };
    }
  }, [text]);

  // 1. Split the entire text into chunks based on paragraph breaks (two or more newlines).
  // 2. Filter out any empty chunks that result from the split.
  const paragraphs = text.split(/\n\s*\n/).filter(p => p && p.trim() !== '');

 return (
  <div ref={ref}>
    {paragraphs.map((chunk, index) => {
      if (isList(chunk)) {
        return (
          <div key={index} className="whitespace-pre-wrap" style={{ marginBottom: '1rem' }}>
            {chunk}
          </div>
        );
      } else {
        // Replace only double newlines (paragraph breaks), not single newlines
        const processedChunk = chunk.replace(/\n(?!\n)/g, ' ').trim();
        return (
          <div key={index} style={{ marginBottom: '1rem', display: 'inline' }}>
            {processedChunk}
          </div>
        );
      }
    })}
  </div>
);

);

};
