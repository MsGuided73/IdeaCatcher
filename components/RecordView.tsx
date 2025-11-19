import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, AlertCircle } from 'lucide-react';
import { transcribeAndTagAudio } from '../services/geminiService';
import { Idea, IdeaStatus } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface RecordViewProps {
  onSave: (idea: Idea) => void;
}

// Simple UUID generator since we can't import crypto safely in all envs without polyfills
const generateId = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

export const RecordView: React.FC<RecordViewProps> = ({ onSave }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = handleStop;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error("Error accessing microphone:", error);
      alert("Microphone access is required to record ideas.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleStop = async () => {
    setIsProcessing(true);
    try {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      const audioUrl = URL.createObjectURL(audioBlob);

      const data = await transcribeAndTagAudio(audioBlob);

      const newIdea: Idea = {
        id: generateId(),
        title: data.title,
        transcript: data.transcript,
        tags: data.tags,
        category: data.category,
        createdAt: Date.now(),
        status: IdeaStatus.NEW,
        audioUrl: audioUrl
      };

      onSave(newIdea);
    } catch (error) {
      console.error("Transcription failed", error);
      alert("Failed to process audio. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 text-center space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold text-white tracking-tight">Capture Your Spark</h2>
        <p className="text-gray-400">Tap to record your fleeting thought.</p>
      </div>

      <div className="relative group">
        {isRecording && (
          <div className="absolute inset-0 bg-primary/30 rounded-full blur-xl animate-pulse-slow"></div>
        )}
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isProcessing}
          className={`relative z-10 flex items-center justify-center w-32 h-32 rounded-full transition-all duration-300 shadow-2xl ${
            isRecording 
              ? 'bg-red-500 hover:bg-red-600 scale-110' 
              : 'bg-primary hover:bg-primary/90 hover:scale-105'
          } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isProcessing ? (
            <Loader2 className="w-12 h-12 text-white animate-spin" />
          ) : isRecording ? (
            <Square className="w-10 h-10 text-white fill-current" />
          ) : (
            <Mic className="w-12 h-12 text-white" />
          )}
        </button>
      </div>

      <div className="h-8">
        {isRecording && (
          <span className="text-2xl font-mono text-red-400 font-bold animate-pulse">
            {formatTime(recordingTime)}
          </span>
        )}
        {isProcessing && (
          <span className="text-lg text-primary animate-pulse">
            Transcribing & Tagging...
          </span>
        )}
      </div>
      
      <div className="text-xs text-gray-500 max-w-xs">
        AI will automatically transcribe, categorize, and tag your recording.
      </div>
    </div>
  );
};