import React, { useState } from 'react';
import { GeneratedNotes, Subtopic, PracticeQuestion } from '../types';
import { CollapsibleSection } from './CollapsibleSection';
import { MathRenderer } from './MathRenderer';
import { DownloadIcon } from './icons';

declare global {
  interface Window {
    html2canvas: any;
    jspdf: any;
  }
}

interface NoteDisplayProps {
  notes: GeneratedNotes;
}

const PracticeQuestionItem: React.FC<{ item: PracticeQuestion }> = ({ item }) => {
    const [showSolution, setShowSolution] = useState(false);
  
    return (
      <div className="py-3">
        <div className="text-slate-500"><MathRenderer text={item.question} /></div>
        <button 
          onClick={() => setShowSolution(!showSolution)} 
          className="solution-toggle text-sm text-indigo-600 hover:text-indigo-800 font-semibold mt-2"
        >
          {showSolution ? 'Hide Solution' : 'Show Solution'}
        </button>
        <div className={`solution-content transition-all duration-300 ease-in-out overflow-hidden ${showSolution ? 'mt-2 p-3 bg-slate-50 rounded-md border border-slate-200' : 'h-0'}`}>
          {showSolution && <MathRenderer text={item.solution} />}
        </div>
      </div>
    );
};

const renderList = (items: string[], title: string) => (
  <div>
    <h4 className="font-semibold text-slate-600 mb-1">{title}</h4>
    <ul className="list-disc list-inside space-y-1 pl-2">
      {items.map((item, index) => (
        <li key={index} className="text-slate-500">
            <MathRenderer text={item} />
        </li>
      ))}
    </ul>
  </div>
);

const renderPracticeQuestions = (items: PracticeQuestion[]) => (
    <div>
        <h4 className="font-semibold text-slate-600 mb-1">Practice Questions</h4>
        <div className="divide-y divide-slate-200">
        {items.map((item, index) => (
            <PracticeQuestionItem key={index} item={item} />
        ))}
        </div>
    </div>
);


export const NoteDisplay: React.FC<NoteDisplayProps> = ({ notes }) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadPdf = async () => {
    const contentElement = document.getElementById('notes-content');
    if (!contentElement) return;

    setIsDownloading(true);
    contentElement.classList.add('pdf-export');

    try {
        const canvas = await window.html2canvas(contentElement, {
            scale: 2, // Higher scale for better quality
            useCORS: true,
            logging: false,
        });

        const imgData = canvas.toDataURL('image/png');
        
        // A4 paper size: 210mm x 297mm. Give some margin.
        const pdfWidth = 210;
        const pageHeight = 297;
        const margin = 10;
        const contentWidth = pdfWidth - (margin * 2);
        
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const contentHeight = (canvasHeight * contentWidth) / canvasWidth;

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        let position = 0;
        const pageCount = Math.ceil(contentHeight / (pageHeight - (margin * 2)));

        for(let i = 0; i < pageCount; i++) {
            const pageCanvas = document.createElement('canvas');
            const pageCtx = pageCanvas.getContext('2d');
            if(!pageCtx) continue;
            
            // Calculate slice of the original canvas
            const sliceHeight = (pageHeight - margin * 2) * (canvasWidth / contentWidth);
            pageCanvas.width = canvasWidth;
            pageCanvas.height = sliceHeight;
            
            pageCtx.drawImage(canvas, 0, position * sliceHeight, canvasWidth, sliceHeight, 0, 0, canvasWidth, sliceHeight);

            if (i > 0) pdf.addPage();
            pdf.addImage(pageCanvas.toDataURL('image/png'), 'PNG', margin, margin, contentWidth, pageHeight - (margin * 2), undefined, 'FAST');
            position++;
        }
        
        const fileName = `${notes.mainTopic.replace(/[^\w\s]/gi, '').replace(/\s+/g, '_')}.pdf`;
        pdf.save(fileName);

    } catch (error) {
        console.error("Failed to generate PDF:", error);
    } finally {
        contentElement.classList.remove('pdf-export');
        setIsDownloading(false);
    }
  };

  return (
    <div id="notes-content" className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg w-full max-w-4xl mx-auto my-8 animate-fade-in">
      <header className="border-b pb-4 mb-6">
        <div className="flex justify-between items-start">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-800 tracking-tight flex-1 pr-4">
                <MathRenderer text={notes.mainTopic} />
            </h1>
            <button 
                onClick={handleDownloadPdf}
                disabled={isDownloading}
                className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-2 px-4 rounded-md transition-colors disabled:opacity-50 disabled:cursor-wait"
            >
                <DownloadIcon className="w-5 h-5" />
                <span>{isDownloading ? 'Downloading...' : 'Download PDF'}</span>
            </button>
        </div>
        <p className="mt-2 text-slate-500">
            <MathRenderer text={notes.introduction} />
        </p>
      </header>
      <main>
        {notes.subtopics.map((subtopic: Subtopic, index: number) => (
          <CollapsibleSection key={index} title={subtopic.title} defaultOpen={index === 0}>
            <div className="space-y-6">
              <div>
                <h4 className="font-semibold text-slate-600 mb-1">Concept Explanation</h4>
                <div className="text-slate-500"><MathRenderer text={subtopic.explanation} /></div>
              </div>
              <div>
                <h4 className="font-semibold text-slate-600 mb-1">Background & Context</h4>
                <div className="text-slate-500"><MathRenderer text={subtopic.background} /></div>
              </div>
              {subtopic.examples && subtopic.examples.length > 0 && renderList(subtopic.examples, "Real-World Examples")}
              {subtopic.practiceQuestions && subtopic.practiceQuestions.length > 0 && renderPracticeQuestions(subtopic.practiceQuestions)}
              <div>
                <h4 className="font-semibold text-slate-600 mb-1">Applications & Importance</h4>
                <div className="text-slate-500"><MathRenderer text={subtopic.applications} /></div>
              </div>
              {subtopic.keyTakeaways && subtopic.keyTakeaways.length > 0 && renderList(subtopic.keyTakeaways, "Key Takeaways")}
            </div>
          </CollapsibleSection>
        ))}
      </main>
    </div>
  );
};