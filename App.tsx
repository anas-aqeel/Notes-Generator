import React, { useState, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { Loader } from './components/Loader';
import { NoteDisplay } from './components/NoteDisplay';
import { generateNotes } from './services/geminiService';
import type { GeneratedNotes } from './types';
import { MicrophoneIcon, PaperclipIcon, StopIcon, TrashIcon } from './components/icons';
import type { Part } from '@google/genai';

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = (reader.result as string).split(',')[1];
      resolve(result);
    };
    reader.onerror = (error) => reject(error);
  });
};

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onload = () => {
        const result = (reader.result as string).split(',')[1];
        resolve(result);
      };
      reader.onerror = (error) => reject(error);
    });
};

const App: React.FC = () => {
  const [textInput, setTextInput] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [notes, setNotes] = useState<GeneratedNotes | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [recordedAudio, setRecordedAudio] = useState<{ blob: Blob; url: string } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles(prevFiles => [...prevFiles, ...newFiles]);
      setNotes(null);
      setError(null);
      e.target.value = ''; // Reset input for re-selection of the same file
    }
  };

  const removeFile = (indexToRemove: number) => {
    setFiles(prevFiles => prevFiles.filter((_, index) => index !== indexToRemove));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setIsRecording(true);
      setRecordedAudio(null);
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        setRecordedAudio({ blob: audioBlob, url: audioUrl });
        stream.getTracks().forEach(track => track.stop());
      };
      
      recorder.start();
    } catch (err) {
      console.error("Error starting recording:", err);
      setError("Could not access microphone. Please check permissions and try again.");
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleGenerate = useCallback(async () => {
    const hasTextInput = textInput.trim().length > 0;
    const hasFiles = files.length > 0;
    const hasAudio = recordedAudio !== null;

    if (!hasTextInput && !hasFiles && !hasAudio) {
      setError('Please provide some content to get started.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setNotes(null);

    try {
      const parts: Part[] = [];
      
      let contextText = "Please generate comprehensive notes from the following combination of inputs:\n";
      if (hasTextInput) contextText += "- Text content is provided.\n";
      if (hasFiles) contextText += `- ${files.length} file(s) are provided: ${files.map(f => f.name).join(', ')}\n`;
      if (hasAudio) contextText += "- An audio recording is provided.\n";
      
      parts.push({text: contextText});

      if (hasTextInput) {
        parts.push({ text: textInput });
      }

      for (const file of files) {
        const fileData = await fileToBase64(file);
        parts.push({ inlineData: { data: fileData, mimeType: file.type } });
      }

      if (hasAudio && recordedAudio) {
        const audioData = await blobToBase64(recordedAudio.blob);
        parts.push({ inlineData: { data: audioData, mimeType: recordedAudio.blob.type } });
      }
      
      const generatedData = await generateNotes(parts);
      setNotes(generatedData);
    } catch (err) {
      console.error(err);
      setError('Sorry, something went wrong while generating your notes. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [textInput, files, recordedAudio]);
  

  return (
    <div className="min-h-screen font-sans text-slate-800">
      <Header />
      <main className="container mx-auto px-4 pb-12">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
            
            {/* Text Input */}
            <textarea
              value={textInput}
              onChange={(e) => {setTextInput(e.target.value); setNotes(null); setError(null);}}
              placeholder="Paste your text, article, or transcript here..."
              className="w-full h-32 p-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow duration-200 resize-y"
            />

            {/* File & Audio Controls */}
            <div className="flex flex-col sm:flex-row items-center gap-4">
                <label htmlFor="file-upload" className="w-full sm:w-auto cursor-pointer bg-indigo-50 text-indigo-700 font-semibold py-2 px-4 rounded-md hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2">
                    <PaperclipIcon className="w-5 h-5" />
                    Attach Files
                </label>
                <input id="file-upload" type="file" className="hidden" onChange={handleFileChange} multiple accept=".pdf,image/*,audio/*"/>
                
                {!isRecording ? (
                    <button onClick={startRecording} className="w-full sm:w-auto bg-green-50 text-green-700 font-semibold py-2 px-4 rounded-md hover:bg-green-100 transition-colors flex items-center justify-center gap-2">
                        <MicrophoneIcon className="w-5 h-5" />
                        Record Audio
                    </button>
                ) : (
                    <button onClick={stopRecording} className="w-full sm:w-auto bg-red-500 text-white font-semibold py-2 px-4 rounded-md hover:bg-red-600 transition-colors flex items-center justify-center gap-2 animate-pulse">
                        <StopIcon className="w-5 h-5" />
                        Stop Recording
                    </button>
                )}
            </div>

            {/* File & Audio Preview */}
            <div className="space-y-3">
                {files.map((file, index) => (
                    <div key={index} className="flex items-center justify-between bg-slate-100 p-2 rounded-md text-sm">
                        <span className="text-slate-600 truncate pr-2">{file.name}</span>
                        <button onClick={() => removeFile(index)} className="text-slate-400 hover:text-red-500 p-1 rounded-full">
                            <TrashIcon className="w-4 h-4" />
                        </button>
                    </div>
                ))}
                {recordedAudio && (
                     <div className="flex items-center justify-between bg-slate-100 p-2 rounded-md text-sm">
                        <audio src={recordedAudio.url} controls className="w-full h-10"/>
                        <button onClick={() => setRecordedAudio(null)} className="text-slate-400 hover:text-red-500 p-1 rounded-full ml-2">
                            <TrashIcon className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>
            
            {/* Generate Button */}
            <div className="pt-2">
              <button
                onClick={handleGenerate}
                disabled={isLoading}
                className="w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? 'Generating...' : 'Create Smart Notes'}
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-8 bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-center">
              {error}
            </div>
          )}
        </div>
        
        <div className="mt-8">
            {isLoading && <Loader />}
            {notes && <NoteDisplay notes={notes} />}
        </div>
      </main>
    </div>
  );
};

export default App;
