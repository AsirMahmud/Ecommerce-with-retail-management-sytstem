"use client";

import React, { useState, useRef, useEffect } from 'react';
import { ArrowUp, Paperclip, Mic, MicOff, X, Square, CornerDownLeft } from 'lucide-react';
import { useAICopilot } from '@/contexts/ai-copilot-context';
import { TorongoIcon, TorongoWave } from './torongo-icon';

interface ChatInputProps {
  onSendMessage: (text: string, image?: string) => void;
  isLoading: boolean;
  activeStatus: string | null;
}

export function ChatInput({ onSendMessage, isLoading, activeStatus }: ChatInputProps) {
  const [text, setText] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { stopGeneration } = useAICopilot();

  // Web Speech API Voice Recognition setup
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleVoice = () => {
    if (!recognitionRef.current) {
      alert('Voice dictation is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = () => setImagePreview(reader.result as string);
          reader.readAsDataURL(file);
        }
      }
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!text.trim() && !imagePreview) || isLoading) return;

    onSendMessage(text, imagePreview || undefined);
    setText('');
    setImagePreview(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  };

  const hasContent = Boolean(text.trim() || imagePreview);

  return (
    <div className="relative p-3 pt-1 bg-gradient-to-t from-white via-white/95 to-transparent dark:from-[#070b12] dark:via-[#070b12]/95 dark:to-transparent shrink-0">
      {/* Floating Stop/Pause Pill while generating */}
      {isLoading && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-20 flex justify-center pointer-events-auto">
          <button
            type="button"
            onClick={stopGeneration}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 shadow-lg text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-all hover:scale-105 active:scale-95 group backdrop-blur-md"
          >
            <Square className="h-3 w-3 fill-rose-500 text-rose-500 group-hover:scale-110 transition-transform" />
            <span>Stop Generation</span>
          </button>
        </div>
      )}

      {/* Selected Image Thumbnail preview */}
      {imagePreview && (
        <div className="relative inline-block mb-2 rounded-2xl border border-emerald-300 dark:border-emerald-800/60 overflow-hidden shadow-sm">
          <img src={imagePreview} alt="Upload preview" className="h-16 w-16 object-cover" />
          <button
            onClick={() => setImagePreview(null)}
            className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black transition-colors"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Floating Command Dock */}
      <div className="relative rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-lg shadow-slate-200/40 dark:shadow-black/40 backdrop-blur-xl focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500/60 transition-all p-3">
        {/* Multiline Textarea */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={
            isListening
              ? 'Listening to voice dictation...'
              : isLoading
              ? 'Torongo Agent is responding...'
              : 'Ask Torongo Agent or attach receipts & data...'
          }
          className="w-full resize-none text-xs md:text-[13px] leading-relaxed bg-transparent text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none min-h-[44px] max-h-36 overflow-y-auto"
        />

        {/* Bottom Command Toolbar */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-zinc-800/60">
          {/* Left Actions: Attach, Mic, Model Badge */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-7 w-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800/80 flex items-center justify-center transition-colors"
              title="Attach photo or receipt"
            >
              <Paperclip className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleVoice}
              className={`h-7 px-2 rounded-lg flex items-center gap-1.5 transition-colors ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800/80'
              }`}
              title={isListening ? 'Stop listening' : 'Voice dictation'}
            >
              {isListening ? (
                <>
                  <MicOff className="h-3.5 w-3.5" />
                  <TorongoWave active={true} className="h-3" />
                </>
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
            </button>

            {/* Model Pill */}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50/80 dark:bg-emerald-950/50 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-800/60 ml-0.5 shadow-2xs">
              <TorongoIcon className="h-2.5 w-2.5" />
              <span>Torongo Core</span>
            </span>
          </div>

          {/* Right Action: Send / Stop Button with Enter badge */}
          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center text-[10px] text-slate-400 font-medium">
              <CornerDownLeft className="h-2.5 w-2.5 mr-0.5" />
              Enter
            </span>

            {isLoading ? (
              <button
                type="button"
                onClick={stopGeneration}
                className="h-7 w-7 rounded-xl flex items-center justify-center bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-transform active:scale-95 cursor-pointer"
                title="Stop generation"
              >
                <Square className="h-3 w-3 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!hasContent}
                className={`h-7 w-7 rounded-xl flex items-center justify-center transition-all active:scale-95 ${
                  hasContent
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/30 hover:scale-105 cursor-pointer'
                    : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed opacity-60'
                }`}
                title="Send message (Enter)"
              >
                <ArrowUp className="h-4 w-4 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
