import React, { useState, useEffect } from 'react';
import { RecordView } from './components/RecordView';
import { AnalysisView } from './components/AnalysisView';
import { MarketResearchView } from './components/MarketResearchView';
import { Idea, ViewState, IdeaStatus } from './types';
import { Mic, List, Lightbulb, Plus, FileText, Calendar, CheckCircle } from 'lucide-react';

const MOCK_STORAGE_KEY = 'idea_catcher_db';

export default function App() {
  const [view, setView] = useState<ViewState>('CAPTURE');
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(MOCK_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setIdeas(parsed);
      } catch (e) {
        console.error("Failed to load ideas", e);
      }
    }
  }, []);

  const saveIdea = (idea: Idea) => {
    const updated = [idea, ...ideas];
    setIdeas(updated);
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(updated));
    setView('LIST');
  };

  const updateIdea = (updatedIdea: Idea) => {
    const updatedList = ideas.map(i => i.id === updatedIdea.id ? updatedIdea : i);
    setIdeas(updatedList);
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(updatedList));
    setSelectedIdea(updatedIdea);
  };

  const handleSelectIdea = (idea: Idea) => {
    setSelectedIdea(idea);
    setView('DETAIL');
  };

  return (
    <div className="h-full flex flex-col bg-dark text-gray-100 overflow-hidden">
      
      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative">
        {view === 'CAPTURE' && <RecordView onSave={saveIdea} />}
        
        {view === 'LIST' && (
          <div className="h-full overflow-y-auto p-4 pb-24 no-scrollbar">
            <div className="flex justify-between items-end mb-6">
              <div>
                <h1 className="text-2xl font-bold">My Ideas</h1>
                <p className="text-gray-400 text-sm">{ideas.length} captured thoughts</p>
              </div>
              <button 
                onClick={() => setView('CAPTURE')} 
                className="bg-primary hover:bg-primary/90 text-white p-3 rounded-full shadow-lg shadow-primary/20 transition-transform hover:scale-105"
              >
                <Plus size={24} />
              </button>
            </div>

            <div className="space-y-3">
              {ideas.length === 0 && (
                <div className="text-center py-12 text-gray-500 border-2 border-dashed border-gray-800 rounded-2xl">
                  <p>No ideas yet. Start recording!</p>
                </div>
              )}
              {ideas.map(idea => (
                <div 
                  key={idea.id} 
                  onClick={() => handleSelectIdea(idea)}
                  className={`bg-surface p-4 rounded-xl border transition-all cursor-pointer hover:border-gray-600 ${idea.status === IdeaStatus.TODO ? 'border-primary/40' : 'border-gray-700'}`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2 pr-2 overflow-hidden">
                       {idea.status === IdeaStatus.TODO && <CheckCircle size={14} className="text-primary flex-shrink-0" />}
                       <h3 className="font-semibold text-white truncate">{idea.title}</h3>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 bg-gray-800 px-2 py-1 rounded flex-shrink-0">
                      {idea.category}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400 line-clamp-2 mb-3">{idea.transcript}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      {idea.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="text-xs text-primary bg-primary/10 px-2 py-0.5 rounded">#{tag}</span>
                      ))}
                    </div>
                    <div className="flex items-center gap-3">
                      {idea.dueDate && (
                        <span className={`text-xs flex items-center gap-1 ${new Date(idea.dueDate) < new Date() ? 'text-red-400' : 'text-gray-400'}`}>
                          <Calendar size={12} /> {new Date(idea.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric'})}
                        </span>
                      )}
                      {idea.analysis && (
                        <span className="text-xs flex items-center gap-1 text-green-400">
                          <Lightbulb size={12} />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'DETAIL' && selectedIdea && (
          <AnalysisView 
            idea={selectedIdea} 
            onBack={() => setView('LIST')} 
            onUpdateIdea={updateIdea}
          />
        )}

        {view === 'MARKET_RESEARCH' && <MarketResearchView />}
      </main>

      {/* Bottom Navigation */}
      {view !== 'DETAIL' && (
        <nav className="h-20 bg-surface/90 backdrop-blur-lg border-t border-gray-800 grid grid-cols-3 items-center px-6 pb-4 absolute bottom-0 w-full z-50">
          <button 
            onClick={() => setView('LIST')}
            className={`flex flex-col items-center gap-1 ${view === 'LIST' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
          >
            <List size={24} />
            <span className="text-[10px] font-medium">Ideas</span>
          </button>
          
          <div className="relative -top-6">
            <button 
              onClick={() => setView('CAPTURE')}
              className="w-16 h-16 bg-gradient-to-tr from-primary to-indigo-500 rounded-full flex items-center justify-center shadow-xl shadow-primary/40 border-4 border-dark transition-transform active:scale-95"
            >
              <Mic size={28} className="text-white" />
            </button>
          </div>

          <button 
            onClick={() => setView('MARKET_RESEARCH')}
            className={`flex flex-col items-center gap-1 ${view === 'MARKET_RESEARCH' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
          >
            <FileText size={24} />
            <span className="text-[10px] font-medium">Research</span>
          </button>
        </nav>
      )}
    </div>
  );
}