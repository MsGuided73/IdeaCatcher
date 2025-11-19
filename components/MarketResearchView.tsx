
import React, { useState, useEffect } from 'react';
import { 
  FileText, Search, Loader2, Clipboard, Check, Folder, Plus, 
  ArrowLeft, Save, MoreVertical, Trash2, FolderPlus, Edit3, Sparkles, X,
  FolderInput, CornerUpLeft
} from 'lucide-react';
import { generateCompetitiveAnalysisReport, improveResearchPrompt } from '../services/geminiService';
import { ResearchFolder, ResearchPrompt } from '../types';

const STORAGE_KEY = 'idea_catcher_research_db';

const DEFAULT_PROMPT = `Objective: Conduct a comprehensive competitive analysis of existing apps and tools that address the problem of capturing, organizing, analyzing, and prioritizing fleeting ideas, in order to inform the development and differentiation of "Idea Catcher".

Key Areas of Investigation:
1. Identify Key Competitors.
2. Analyze Competitor Features.
3. Assess Pricing and Business Models.
4. Evaluate User Experience and Design.
5. Understand Market Positioning.
6. Conduct SWOT Analysis.
7. Evaluate Solutions for "Fleeting Idea" Capture.
8. Assess AI-Powered Analysis Capabilities.
9. Examine Prioritization and Deadline Features.

Desired Output Format:
- Comparative table (Markdown)
- Detailed SWOT analysis
- Summary of strengths/weaknesses
- Assessment of AI capabilities`;

const generateId = () => Math.random().toString(36).substring(2, 15);

export const MarketResearchView: React.FC = () => {
  // Data State
  const [folders, setFolders] = useState<ResearchFolder[]>([]);
  const [prompts, setPrompts] = useState<ResearchPrompt[]>([]);
  
  // Navigation State
  const [currentFolderId, setCurrentFolderId] = useState<string | undefined>(undefined);
  const [viewMode, setViewMode] = useState<'BROWSER' | 'EDITOR' | 'REPORT'>('BROWSER');
  
  // Editor State
  const [editingPrompt, setEditingPrompt] = useState<ResearchPrompt | null>(null);
  const [editorContent, setEditorContent] = useState('');
  const [editorTitle, setEditorTitle] = useState('');
  
  // Report State
  const [report, setReport] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Refinement State
  const [isRefining, setIsRefining] = useState(false);
  const [refinedPrompt, setRefinedPrompt] = useState<string | null>(null);

  // UI Utils - Folders
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // UI Utils - File Management
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [renamingFolder, setRenamingFolder] = useState<ResearchFolder | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [movingPrompt, setMovingPrompt] = useState<ResearchPrompt | null>(null);

  // Load Data
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setFolders(parsed.folders || []);
        setPrompts(parsed.prompts || []);
      } catch (e) {
        console.error("Failed to load research data", e);
      }
    } else {
      // Initialize with default if empty
      const defaultId = generateId();
      const defaultPrompt: ResearchPrompt = {
        id: defaultId,
        title: 'Competitive Analysis Template',
        content: DEFAULT_PROMPT,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      setPrompts([defaultPrompt]);
      saveToStorage([], [defaultPrompt]);
    }
  }, []);

  // Close menus on click outside
  useEffect(() => {
    const closeMenu = () => setActiveMenuId(null);
    if (activeMenuId) {
        window.addEventListener('click', closeMenu);
    }
    return () => window.removeEventListener('click', closeMenu);
  }, [activeMenuId]);

  const saveToStorage = (updatedFolders: ResearchFolder[], updatedPrompts: ResearchPrompt[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      folders: updatedFolders,
      prompts: updatedPrompts
    }));
  };

  // --- File Manager Actions ---

  const createFolder = () => {
    if (!newFolderName.trim()) return;
    const newFolder: ResearchFolder = {
      id: generateId(),
      name: newFolderName,
      createdAt: Date.now()
    };
    const updatedFolders = [...folders, newFolder];
    setFolders(updatedFolders);
    saveToStorage(updatedFolders, prompts);
    setNewFolderName('');
    setShowNewFolderInput(false);
  };

  const deleteFolder = (folderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this folder? Prompts inside will be moved to root.")) return;
    
    const updatedFolders = folders.filter(f => f.id !== folderId);
    const updatedPrompts = prompts.map(p => p.folderId === folderId ? { ...p, folderId: undefined } : p);
    
    setFolders(updatedFolders);
    setPrompts(updatedPrompts);
    saveToStorage(updatedFolders, updatedPrompts);
    setActiveMenuId(null);
  };

  const initiateRename = (folder: ResearchFolder, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingFolder(folder);
    setRenameValue(folder.name);
    setActiveMenuId(null);
  };

  const submitRename = () => {
    if (!renamingFolder || !renameValue.trim()) return;
    const updatedFolders = folders.map(f => f.id === renamingFolder.id ? { ...f, name: renameValue } : f);
    setFolders(updatedFolders);
    saveToStorage(updatedFolders, prompts);
    setRenamingFolder(null);
  };

  const deletePrompt = (promptId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this prompt?")) return;
    const updatedPrompts = prompts.filter(p => p.id !== promptId);
    setPrompts(updatedPrompts);
    saveToStorage(folders, updatedPrompts);
    setActiveMenuId(null);
  };

  const initiateMove = (prompt: ResearchPrompt, e: React.MouseEvent) => {
    e.stopPropagation();
    setMovingPrompt(prompt);
    setActiveMenuId(null);
  };

  const submitMove = (targetFolderId: string | undefined) => {
    if (!movingPrompt) return;
    const updatedPrompts = prompts.map(p => p.id === movingPrompt.id ? { ...p, folderId: targetFolderId } : p);
    setPrompts(updatedPrompts);
    saveToStorage(folders, updatedPrompts);
    setMovingPrompt(null);
  };

  const createNewPrompt = () => {
    const newPrompt: ResearchPrompt = {
      id: generateId(),
      title: 'New Research Prompt',
      content: '',
      folderId: currentFolderId,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    openEditor(newPrompt);
  };

  const openEditor = (prompt: ResearchPrompt) => {
    setEditingPrompt(prompt);
    setEditorTitle(prompt.title);
    setEditorContent(prompt.content);
    setReport(prompt.lastReport || "");
    setViewMode('EDITOR');
    setRefinedPrompt(null); // Reset refinement state
  };

  const savePrompt = () => {
    if (!editingPrompt) return;
    
    const updatedPrompt = {
      ...editingPrompt,
      title: editorTitle,
      content: editorContent,
      updatedAt: Date.now(),
      lastReport: report || editingPrompt.lastReport // Save the report association if it exists
    };

    let updatedPrompts;
    if (prompts.find(p => p.id === updatedPrompt.id)) {
      updatedPrompts = prompts.map(p => p.id === updatedPrompt.id ? updatedPrompt : p);
    } else {
      updatedPrompts = [...prompts, updatedPrompt];
    }

    setPrompts(updatedPrompts);
    setEditingPrompt(updatedPrompt);
    saveToStorage(folders, updatedPrompts);
  };

  // --- Generation Actions ---

  const handleGenerate = async () => {
    if (!editorContent.trim()) return;
    setLoading(true);
    setViewMode('REPORT');
    try {
      const result = await generateCompetitiveAnalysisReport(editorContent);
      setReport(result);
      
      // Auto-save the result to the prompt if it exists
      if (editingPrompt) {
        const updatedPrompt = { ...editingPrompt, lastReport: result, updatedAt: Date.now() };
        const updatedPrompts = prompts.map(p => p.id === editingPrompt.id ? updatedPrompt : p);
        setPrompts(updatedPrompts);
        setEditingPrompt(updatedPrompt);
        saveToStorage(folders, updatedPrompts);
      }
    } catch (error) {
      console.error(error);
      setReport("Failed to generate report. Please check your API key or internet connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleRefinePrompt = async () => {
    if (!editorContent.trim()) return;
    setIsRefining(true);
    try {
      const improved = await improveResearchPrompt(editorContent);
      setRefinedPrompt(improved);
    } catch (error) {
      console.error(error);
      alert("Could not improve prompt at this time.");
    } finally {
      setIsRefining(false);
    }
  };

  const applyRefinement = () => {
    if (refinedPrompt) {
      setEditorContent(refinedPrompt);
      setRefinedPrompt(null);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- Render Views ---

  const renderBrowser = () => {
    const currentFolders = folders; 
    const currentPrompts = prompts.filter(p => p.folderId === currentFolderId);
    const visibleFolders = currentFolderId ? [] : folders;
    const currentFolderName = folders.find(f => f.id === currentFolderId)?.name || "Research Files";

    return (
      <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in duration-300 relative">
        {/* Header */}
        <div className="p-4 border-b border-gray-800 flex items-center justify-between bg-dark/50 backdrop-blur">
          <div className="flex items-center gap-2">
             {currentFolderId && (
               <button onClick={() => setCurrentFolderId(undefined)} className="p-1 rounded hover:bg-gray-800">
                 <ArrowLeft size={20} className="text-gray-400" />
               </button>
             )}
             <h2 className="text-xl font-bold text-white truncate max-w-[200px]">{currentFolderName}</h2>
          </div>
          <div className="flex gap-2">
             {!currentFolderId && (
               <button 
                 onClick={() => setShowNewFolderInput(!showNewFolderInput)}
                 className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-colors"
                 title="New Folder"
               >
                 <FolderPlus size={20} />
               </button>
             )}
             <button 
               onClick={createNewPrompt}
               className="p-2 text-primary hover:text-primary/80 hover:bg-primary/10 rounded-full transition-colors"
               title="New Prompt"
             >
               <Plus size={24} />
             </button>
          </div>
        </div>

        {/* New Folder Input */}
        {showNewFolderInput && (
          <div className="p-4 bg-gray-900 border-b border-gray-800 flex gap-2 animate-in slide-in-from-top-2">
            <input 
              autoFocus
              type="text"
              placeholder="Folder Name"
              className="bg-gray-800 text-white text-sm rounded-lg px-3 py-2 flex-1 border border-gray-700 focus:border-primary outline-none"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && createFolder()}
            />
            <button onClick={createFolder} className="bg-primary text-white px-4 py-2 rounded-lg text-xs font-bold">Create</button>
            <button onClick={() => setShowNewFolderInput(false)} className="text-gray-400 px-2">Cancel</button>
          </div>
        )}

        {/* Grid Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-3">
            {/* Folders */}
            {visibleFolders.map(folder => (
              <div 
                key={folder.id}
                onClick={() => setCurrentFolderId(folder.id)}
                className="aspect-[4/3] bg-surface border border-gray-700 rounded-xl p-4 flex flex-col justify-between hover:bg-gray-800 hover:border-gray-600 cursor-pointer group transition-all relative"
              >
                <div className="flex justify-between items-start">
                  <Folder size={32} className="text-blue-400 fill-blue-400/20" />
                  <button 
                    onClick={(e) => { 
                        e.stopPropagation(); 
                        setActiveMenuId(activeMenuId === folder.id ? null : folder.id); 
                    }}
                    className="p-1 rounded-full hover:bg-gray-700 text-gray-500 hover:text-white transition-colors z-10"
                  >
                    <MoreVertical size={16} />
                  </button>
                </div>
                
                {/* Context Menu for Folder */}
                {activeMenuId === folder.id && (
                    <div className="absolute top-10 right-2 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-20 flex flex-col w-32 overflow-hidden">
                         <button 
                            onClick={(e) => initiateRename(folder, e)}
                            className="px-3 py-2 text-left text-sm hover:bg-gray-800 text-gray-200 flex items-center gap-2"
                        >
                             <Edit3 size={14} /> Rename
                         </button>
                         <button 
                            onClick={(e) => deleteFolder(folder.id, e)}
                            className="px-3 py-2 text-left text-sm hover:bg-gray-800 text-red-400 flex items-center gap-2"
                        >
                             <Trash2 size={14} /> Delete
                         </button>
                    </div>
                )}

                <div>
                   <div className="font-medium text-gray-200 truncate">{folder.name}</div>
                   <div className="text-xs text-gray-500">{prompts.filter(p => p.folderId === folder.id).length} files</div>
                </div>
              </div>
            ))}

            {/* Files */}
            {currentPrompts.map(prompt => (
              <div 
                key={prompt.id}
                onClick={() => openEditor(prompt)}
                className="aspect-[4/3] bg-surface border border-gray-700 rounded-xl p-4 flex flex-col justify-between hover:bg-gray-800 hover:border-gray-600 cursor-pointer group transition-all relative"
              >
                <div className="flex justify-between items-start">
                  <FileText size={32} className="text-emerald-400" />
                  <button 
                    onClick={(e) => { 
                        e.stopPropagation(); 
                        setActiveMenuId(activeMenuId === prompt.id ? null : prompt.id); 
                    }}
                    className="p-1 rounded-full hover:bg-gray-700 text-gray-500 hover:text-white transition-colors z-10"
                  >
                    <MoreVertical size={16} />
                  </button>
                </div>

                {/* Context Menu for Prompt */}
                {activeMenuId === prompt.id && (
                    <div className="absolute top-10 right-2 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-20 flex flex-col w-32 overflow-hidden">
                         <button 
                            onClick={(e) => initiateMove(prompt, e)}
                            className="px-3 py-2 text-left text-sm hover:bg-gray-800 text-gray-200 flex items-center gap-2"
                        >
                             <CornerUpLeft size={14} /> Move to...
                         </button>
                         <button 
                            onClick={(e) => deletePrompt(prompt.id, e)}
                            className="px-3 py-2 text-left text-sm hover:bg-gray-800 text-red-400 flex items-center gap-2"
                        >
                             <Trash2 size={14} /> Delete
                         </button>
                    </div>
                )}

                <div>
                   <div className="font-medium text-gray-200 truncate leading-tight mb-1">{prompt.title}</div>
                   <div className="text-xs text-gray-500">
                     {new Date(prompt.updatedAt).toLocaleDateString()}
                   </div>
                </div>
              </div>
            ))}
          </div>

          {visibleFolders.length === 0 && currentPrompts.length === 0 && (
             <div className="h-64 flex flex-col items-center justify-center text-gray-500 text-center">
               <div className="bg-gray-800/50 p-4 rounded-full mb-3">
                 <Folder size={24} className="text-gray-600" />
               </div>
               <p className="text-sm">This folder is empty.</p>
               <button onClick={createNewPrompt} className="text-primary text-sm mt-2 font-medium">Create a prompt</button>
             </div>
          )}
        </div>

        {/* Rename Modal */}
        {renamingFolder && (
            <div className="absolute inset-0 bg-dark/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-surface w-full max-w-xs p-4 rounded-2xl border border-gray-700 shadow-2xl">
                    <h3 className="text-sm font-bold text-gray-300 mb-3">Rename Folder</h3>
                    <input 
                        autoFocus
                        className="w-full bg-dark border border-gray-600 rounded px-3 py-2 text-white mb-4 focus:border-primary outline-none"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && submitRename()}
                    />
                    <div className="flex justify-end gap-2">
                        <button onClick={() => setRenamingFolder(null)} className="px-3 py-1.5 text-sm text-gray-400">Cancel</button>
                        <button onClick={submitRename} className="px-3 py-1.5 text-sm bg-primary text-white rounded">Save</button>
                    </div>
                </div>
            </div>
        )}

        {/* Move Modal */}
        {movingPrompt && (
            <div className="absolute inset-0 bg-dark/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-surface w-full max-w-xs p-4 rounded-2xl border border-gray-700 shadow-2xl flex flex-col max-h-[400px]">
                    <h3 className="text-sm font-bold text-gray-300 mb-3">Move "{movingPrompt.title}" to...</h3>
                    <div className="overflow-y-auto flex-1 space-y-1">
                        <button 
                            onClick={() => submitMove(undefined)}
                            className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 text-sm ${movingPrompt.folderId === undefined ? 'bg-primary/20 text-primary' : 'hover:bg-gray-800 text-gray-300'}`}
                        >
                            <Folder size={14} /> My Files (Root)
                        </button>
                        {folders.map(f => (
                            <button 
                                key={f.id}
                                onClick={() => submitMove(f.id)}
                                className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 text-sm ${movingPrompt.folderId === f.id ? 'bg-primary/20 text-primary' : 'hover:bg-gray-800 text-gray-300'}`}
                            >
                                <Folder size={14} /> {f.name}
                            </button>
                        ))}
                    </div>
                    <div className="flex justify-end mt-4 pt-2 border-t border-gray-700">
                         <button onClick={() => setMovingPrompt(null)} className="px-3 py-1.5 text-sm text-gray-400">Cancel</button>
                    </div>
                </div>
            </div>
        )}

      </div>
    );
  };

  const renderEditor = () => {
    return (
      <div className="flex-1 flex flex-col overflow-hidden animate-in slide-in-from-right duration-300 relative">
        <div className="p-4 border-b border-gray-800 flex items-center justify-between bg-dark/50 backdrop-blur">
          <button onClick={() => setViewMode('BROWSER')} className="p-2 rounded hover:bg-gray-800 text-gray-400">
            <ArrowLeft size={20} />
          </button>
          <input 
            className="flex-1 mx-4 bg-transparent text-center font-bold text-white focus:border-b border-primary outline-none py-1"
            value={editorTitle}
            onChange={(e) => setEditorTitle(e.target.value)}
            placeholder="Untitled Prompt"
          />
          <button 
            onClick={savePrompt}
            className="p-2 rounded hover:bg-gray-800 text-primary"
            title="Save"
          >
            <Save size={20} />
          </button>
        </div>
        
        <div className="flex-1 p-4 flex flex-col max-w-3xl mx-auto w-full">
          <textarea 
            className="flex-1 bg-surface/50 text-gray-200 p-4 rounded-xl border border-gray-700 focus:border-primary outline-none resize-none font-mono text-sm leading-relaxed"
            value={editorContent}
            onChange={(e) => setEditorContent(e.target.value)}
            placeholder="Enter your research prompt here..."
          />
          
          <div className="mt-4 flex justify-end gap-3 flex-wrap">
             <button 
              onClick={handleRefinePrompt}
              disabled={!editorContent.trim() || isRefining}
              className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 px-4 py-2 rounded-lg text-sm font-bold border border-indigo-500/30 flex items-center gap-2 transition-colors"
            >
              {isRefining ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} 
              Smart Refine
            </button>
            {editingPrompt?.lastReport && (
               <button 
                onClick={() => setViewMode('REPORT')} 
                className="px-4 py-2 text-gray-400 hover:text-white text-sm font-medium"
               >
                 View Last Report
               </button>
            )}
            <button 
              onClick={handleGenerate}
              disabled={!editorContent.trim()}
              className="bg-primary hover:bg-primary/90 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-primary/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Search size={16} /> Generate Analysis
            </button>
          </div>
        </div>

        {/* Refinement Modal */}
        {refinedPrompt && (
          <div className="absolute inset-0 bg-dark/90 backdrop-blur-sm z-50 flex items-center justify-center p-6 animate-in fade-in">
            <div className="bg-surface w-full max-w-2xl rounded-2xl border border-gray-700 shadow-2xl flex flex-col max-h-[90%] overflow-hidden">
              <div className="p-4 border-b border-gray-700 flex items-center justify-between bg-gradient-to-r from-primary/10 to-transparent">
                <div className="flex items-center gap-2">
                  <Sparkles className="text-yellow-400" size={20} />
                  <h3 className="font-bold text-white">AI Suggested Improvements</h3>
                </div>
                <button onClick={() => setRefinedPrompt(null)} className="text-gray-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto">
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <span className="text-xs uppercase text-gray-500 font-bold">Original</span>
                    <div className="bg-dark/50 p-3 rounded-lg text-sm text-gray-400 border border-gray-800 max-h-32 overflow-y-auto">
                      {editorContent}
                    </div>
                  </div>
                  
                  <div className="flex justify-center">
                    <div className="bg-gray-700 rounded-full p-1">
                      <ArrowLeft className="rotate-[-90deg]" size={16} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs uppercase text-primary font-bold">Optimized Version</span>
                    <div className="bg-primary/5 p-4 rounded-xl text-sm text-gray-200 border border-primary/20 font-mono leading-relaxed whitespace-pre-wrap">
                      {refinedPrompt}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-gray-700 flex justify-end gap-3 bg-surface">
                <button 
                  onClick={() => setRefinedPrompt(null)}
                  className="px-4 py-2 rounded-lg text-gray-400 hover:text-white text-sm"
                >
                  Cancel
                </button>
                <button 
                  onClick={applyRefinement}
                  className="bg-primary hover:bg-primary/90 text-white px-6 py-2 rounded-lg text-sm font-bold flex items-center gap-2"
                >
                  <Check size={16} /> Replace Original
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderReport = () => {
     if (loading) {
       return (
        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 animate-in fade-in">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
          <p className="text-gray-300 animate-pulse">Analyzing Market Data...</p>
          <p className="text-xs text-gray-500">Gemini is researching your prompt.</p>
        </div>
       )
     }

     return (
        <div className="flex-1 flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
          <div className="p-4 border-b border-gray-800 flex items-center justify-between bg-dark/50 backdrop-blur">
            <button onClick={() => setViewMode('EDITOR')} className="flex items-center gap-2 px-3 py-1.5 rounded hover:bg-gray-800 text-gray-400 text-sm">
              <ArrowLeft size={16} /> Back to Editor
            </button>
            <button 
              onClick={copyToClipboard}
              className="text-xs bg-dark hover:bg-gray-900 border border-gray-600 px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors"
            >
              {copied ? <Check size={14} className="text-green-400"/> : <Clipboard size={14}/>}
              {copied ? "Copied" : "Copy Report"}
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 prose prose-invert prose-sm max-w-none">
            <pre className="whitespace-pre-wrap font-sans text-sm text-gray-300 leading-relaxed">
              {report}
            </pre>
          </div>
        </div>
     )
  };

  return (
    <div className="h-full flex flex-col bg-dark text-gray-100 pb-24 overflow-hidden">
      {viewMode === 'BROWSER' && renderBrowser()}
      {viewMode === 'EDITOR' && renderEditor()}
      {viewMode === 'REPORT' && renderReport()}
    </div>
  );
};
