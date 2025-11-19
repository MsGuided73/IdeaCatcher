import React, { useState, useRef } from 'react';
import { 
  ArrowLeft, Play, Pause, Sparkles, Target, AlertTriangle, TrendingUp, 
  CheckCircle, XCircle, Activity, Calendar, CheckSquare, Plus, 
  ChevronDown, ChevronRight, Loader2, Share2, Users, MessageSquare, Send, Copy, X, UserPlus
} from 'lucide-react';
import { Idea, IdeaStatus, Task, Comment } from '../types';
import { analyzeIdeaDeeply, suggestActionPlan, suggestSubTasks } from '../services/geminiService';
import { v4 as uuidv4 } from 'uuid';

// Simple UUID generator if uuidv4 import fails or for consistent usage
const generateId = () => Math.random().toString(36).substring(2, 15);

interface AnalysisViewProps {
  idea: Idea;
  onBack: () => void;
  onUpdateIdea: (updatedIdea: Idea) => void;
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({ idea, onBack, onUpdateIdea }) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [generatingTasks, setGeneratingTasks] = useState(false);
  const [loadingSubtasks, setLoadingSubtasks] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Sharing & Discussion State
  const [showShareModal, setShowShareModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [commentText, setCommentText] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const analysis = await analyzeIdeaDeeply(idea.transcript, idea.category);
      const updatedIdea = { 
        ...idea, 
        analysis, 
        status: IdeaStatus.ANALYZING 
      };
      onUpdateIdea(updatedIdea);
    } catch (e) {
      console.error(e);
      alert("Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateTasks = async () => {
    setGeneratingTasks(true);
    try {
      const taskTitles = await suggestActionPlan(idea.title, idea.transcript, idea.analysis?.summary);
      const newTasks: Task[] = taskTitles.map(t => ({
        id: generateId(),
        title: t,
        completed: false,
        subtasks: []
      }));
      onUpdateIdea({ ...idea, tasks: [...(idea.tasks || []), ...newTasks] });
    } catch (error) {
      console.error(error);
      alert("Failed to suggest tasks.");
    } finally {
      setGeneratingTasks(false);
    }
  };

  const handleGenerateSubtasks = async (taskId: string, taskTitle: string) => {
    setLoadingSubtasks(taskId);
    try {
      const subTitles = await suggestSubTasks(taskTitle, idea.title);
      const subTasks: Task[] = subTitles.map(t => ({
        id: generateId(),
        title: t,
        completed: false
      }));
      
      const updatedTasks = idea.tasks?.map(t => {
        if (t.id === taskId) {
          return { ...t, subtasks: [...(t.subtasks || []), ...subTasks] };
        }
        return t;
      });

      onUpdateIdea({ ...idea, tasks: updatedTasks });
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingSubtasks(null);
    }
  };

  const toggleTask = (taskId: string, isSubtask = false, parentId?: string) => {
    let updatedTasks = [...(idea.tasks || [])];
    
    if (isSubtask && parentId) {
      updatedTasks = updatedTasks.map(t => {
        if (t.id === parentId && t.subtasks) {
          return {
            ...t,
            subtasks: t.subtasks.map(st => st.id === taskId ? { ...st, completed: !st.completed } : st)
          };
        }
        return t;
      });
    } else {
      updatedTasks = updatedTasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t);
    }

    onUpdateIdea({ ...idea, tasks: updatedTasks });
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const timestamp = e.target.value ? new Date(e.target.value).getTime() : undefined;
    onUpdateIdea({ ...idea, dueDate: timestamp });
  };

  const toggleStatus = () => {
    const newStatus = idea.status === IdeaStatus.TODO ? IdeaStatus.POTENTIAL : IdeaStatus.TODO;
    onUpdateIdea({ ...idea, status: newStatus });
  };

  const toggleAudio = () => {
    if (!audioRef.current || !idea.audioUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  // --- Sharing & Comments Logic ---

  const handleInvite = () => {
    if (!inviteEmail.trim()) return;
    if (!inviteEmail.includes('@')) {
        alert("Please enter a valid email address.");
        return;
    }
    const updatedCollaborators = [...(idea.collaborators || []), inviteEmail];
    onUpdateIdea({ ...idea, collaborators: updatedCollaborators });
    setInviteEmail('');
  };

  const removeCollaborator = (email: string) => {
    const updatedCollaborators = idea.collaborators?.filter(c => c !== email) || [];
    onUpdateIdea({ ...idea, collaborators: updatedCollaborators });
  };

  const copyLink = () => {
    // Mock link generation
    navigator.clipboard.writeText(`https://ideacatcher.app/share/${idea.id}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handlePostComment = () => {
    if (!commentText.trim()) return;
    const newComment: Comment = {
      id: generateId(),
      author: 'You', // In a real app this would be the logged in user
      text: commentText,
      createdAt: Date.now()
    };
    const updatedComments = [...(idea.comments || []), newComment];
    onUpdateIdea({ ...idea, comments: updatedComments });
    setCommentText('');
    
    // Auto-scroll to bottom
    setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const getRecommendationColor = (rec: string) => {
    if (rec === 'PURSUE') return 'text-green-400 border-green-400 bg-green-400/10';
    if (rec === 'PIVOT') return 'text-yellow-400 border-yellow-400 bg-yellow-400/10';
    return 'text-red-400 border-red-400 bg-red-400/10';
  };

  return (
    <div className="h-full overflow-y-auto bg-dark pb-32 no-scrollbar relative">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-dark/95 backdrop-blur-sm border-b border-gray-800 p-4 flex items-center gap-4">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-800 text-gray-300">
          <ArrowLeft size={24} />
        </button>
        <h2 className="font-semibold text-lg truncate text-gray-100 flex-1">{idea.title}</h2>
        
        <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowShareModal(true)}
              className="p-2 rounded-full hover:bg-gray-800 text-gray-300 relative"
            >
              <Share2 size={20} />
              {(idea.collaborators?.length || 0) > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full"></span>
              )}
            </button>
            <button 
              onClick={toggleStatus}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${idea.status === IdeaStatus.TODO ? 'bg-primary text-white border-primary' : 'border-gray-600 text-gray-400'}`}
            >
              {idea.status === IdeaStatus.TODO ? 'In Progress' : 'Mark To-Do'}
            </button>
        </div>
      </div>

      <div className="p-6 space-y-8 max-w-3xl mx-auto">
        {/* Content Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
             <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-primary/20 text-primary border border-primary/30">
                    {idea.category}
                </span>
                {idea.collaborators && idea.collaborators.length > 0 && (
                    <div className="flex -space-x-2">
                        {idea.collaborators.map((email, i) => (
                            <div key={i} className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 border border-dark flex items-center justify-center text-[10px] text-white font-bold" title={email}>
                                {email.charAt(0).toUpperCase()}
                            </div>
                        ))}
                    </div>
                )}
             </div>
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-gray-400" />
              <input 
                type="date" 
                className="bg-transparent text-gray-300 text-sm border-b border-gray-700 focus:border-primary outline-none pb-1"
                value={idea.dueDate ? new Date(idea.dueDate).toISOString().split('T')[0] : ''}
                onChange={handleDateChange}
              />
            </div>
          </div>
          
          {/* Audio Player */}
          {idea.audioUrl && (
            <div className="flex items-center gap-4 p-4 bg-surface rounded-xl border border-gray-700">
              <button 
                onClick={toggleAudio}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-primary text-white hover:bg-primary/90 transition-colors"
              >
                {isPlaying ? <Pause size={20} /> : <Play size={20} />}
              </button>
              <div className="flex-1">
                <div className="h-1 bg-gray-700 rounded-full overflow-hidden">
                   <div className={`h-full bg-primary ${isPlaying ? 'animate-pulse w-full' : 'w-0'} transition-all duration-[3000ms]`}></div>
                </div>
                <p className="text-xs text-gray-400 mt-2">Voice Memo</p>
              </div>
              <audio 
                ref={audioRef} 
                src={idea.audioUrl} 
                onEnded={() => setIsPlaying(false)} 
                className="hidden"
              />
            </div>
          )}

          <div className="p-4 bg-surface rounded-xl border border-gray-700">
            <h3 className="text-sm font-medium text-gray-400 mb-2 uppercase tracking-wider">Transcript</h3>
            <p className="text-gray-200 leading-relaxed whitespace-pre-wrap">{idea.transcript}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {idea.tags.map(tag => (
              <span key={tag} className="px-2 py-1 bg-gray-800 rounded text-xs text-gray-400 border border-gray-700">
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Analysis Section */}
        {!idea.analysis ? (
          <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-700 rounded-2xl space-y-4">
            <Sparkles className="text-yellow-400 w-12 h-12" />
            <p className="text-gray-400 text-center">Unlock AI insights for this idea. Get SWOT analysis, feasibility scores, and next steps.</p>
            <button
              onClick={handleAnalyze}
              disabled={analyzing}
              className="px-6 py-3 bg-white text-dark font-bold rounded-xl shadow hover:bg-gray-200 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {analyzing ? (
                <>
                  <Activity className="animate-spin" /> Analyzing...
                </>
              ) : (
                <>
                  Analyze Idea <Sparkles size={18} />
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-6 animate-in slide-in-from-bottom-10 fade-in duration-500">
            <div className="grid grid-cols-2 gap-4">
              <div className={`p-6 rounded-2xl border flex flex-col items-center justify-center text-center space-y-2 ${getRecommendationColor(idea.analysis.recommendation)}`}>
                <div className="text-3xl font-black">{idea.analysis.recommendation}</div>
                <div className="text-xs uppercase tracking-widest opacity-75">Recommendation</div>
              </div>
              <div className="p-6 bg-surface rounded-2xl border border-gray-700 flex flex-col items-center justify-center text-center space-y-2">
                <div className={`text-4xl font-black ${idea.analysis.feasibilityScore > 70 ? 'text-green-400' : idea.analysis.feasibilityScore > 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {idea.analysis.feasibilityScore}%
                </div>
                <div className="text-xs uppercase tracking-widest text-gray-500">Feasibility</div>
              </div>
            </div>

            <div className="bg-surface p-6 rounded-2xl border border-gray-700 space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Target className="text-primary" /> Executive Summary
              </h3>
              <p className="text-gray-300">{idea.analysis.summary}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SwotCard title="Strengths" items={idea.analysis.swot.strengths} icon={<CheckCircle className="text-green-400" />} color="green" />
              <SwotCard title="Weaknesses" items={idea.analysis.swot.weaknesses} icon={<AlertTriangle className="text-red-400" />} color="red" />
              <SwotCard title="Opportunities" items={idea.analysis.swot.opportunities} icon={<TrendingUp className="text-blue-400" />} color="blue" />
              <SwotCard title="Threats" items={idea.analysis.swot.threats} icon={<XCircle className="text-orange-400" />} color="orange" />
            </div>
          </div>
        )}

        {/* Action Plan / Tasks Section */}
        <div className="space-y-4 border-t border-gray-800 pt-8">
           <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <CheckSquare className="text-secondary" /> Action Plan
              </h3>
              {(!idea.tasks || idea.tasks.length === 0) && (
                <button 
                  onClick={handleGenerateTasks} 
                  disabled={generatingTasks}
                  className="text-xs bg-surface border border-gray-600 hover:bg-gray-700 px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors"
                >
                  {generatingTasks ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14} className="text-yellow-400"/>}
                  Generate Tasks
                </button>
              )}
           </div>
           
           {idea.tasks && idea.tasks.length > 0 ? (
             <div className="space-y-3">
                {idea.tasks.map(task => (
                  <div key={task.id} className="bg-surface rounded-xl border border-gray-700 p-3 transition-colors hover:border-gray-600">
                     <div className="flex items-start gap-3">
                        <button onClick={() => toggleTask(task.id)} className="mt-1 flex-shrink-0 text-gray-400 hover:text-primary">
                          {task.completed ? <CheckCircle size={20} className="text-secondary" /> : <div className="w-5 h-5 rounded-full border-2 border-gray-500"></div>}
                        </button>
                        <div className="flex-1">
                           <span className={`text-sm ${task.completed ? 'text-gray-500 line-through' : 'text-gray-200'}`}>
                             {task.title}
                           </span>
                           
                           {/* Subtasks */}
                           {task.subtasks && task.subtasks.length > 0 && (
                             <div className="mt-3 pl-2 space-y-2 border-l-2 border-gray-700">
                                {task.subtasks.map(st => (
                                  <div key={st.id} className="flex items-start gap-2 pl-2">
                                     <button onClick={() => toggleTask(st.id, true, task.id)} className="mt-0.5 flex-shrink-0">
                                       {st.completed ? <CheckCircle size={14} className="text-secondary" /> : <div className="w-3.5 h-3.5 rounded-full border border-gray-500"></div>}
                                     </button>
                                     <span className={`text-xs ${st.completed ? 'text-gray-600 line-through' : 'text-gray-400'}`}>{st.title}</span>
                                  </div>
                                ))}
                             </div>
                           )}

                           {(!task.subtasks || task.subtasks.length === 0) && !task.completed && (
                             <button 
                                onClick={() => handleGenerateSubtasks(task.id, task.title)}
                                disabled={loadingSubtasks === task.id}
                                className="mt-2 text-[10px] text-primary hover:text-primary/80 flex items-center gap-1"
                              >
                                {loadingSubtasks === task.id ? <Loader2 size={10} className="animate-spin"/> : <ChevronDown size={12}/>}
                                Break down this task
                             </button>
                           )}
                        </div>
                     </div>
                  </div>
                ))}
                 <button 
                  onClick={handleGenerateTasks} 
                  disabled={generatingTasks}
                  className="w-full py-2 mt-4 text-xs text-gray-500 border border-dashed border-gray-700 rounded-lg hover:bg-gray-800 flex items-center justify-center gap-2"
                >
                  <Plus size={14} /> Add more tasks with AI
                </button>
             </div>
           ) : (
             <div className="text-center py-8 text-gray-500 text-sm">
                No tasks yet. Generate a plan to get started.
             </div>
           )}
        </div>

        {/* Discussion Section */}
        <div className="space-y-4 border-t border-gray-800 pt-8 pb-8">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <MessageSquare className="text-blue-400" /> Discussion
            </h3>
            
            <div className="bg-surface border border-gray-700 rounded-xl overflow-hidden">
                <div className="p-4 bg-gray-800/50 min-h-[150px] max-h-[300px] overflow-y-auto space-y-4">
                    {(!idea.comments || idea.comments.length === 0) && (
                        <div className="text-center text-gray-500 text-sm italic py-4">
                            Start a discussion about this idea...
                        </div>
                    )}
                    {idea.comments?.map(comment => (
                        <div key={comment.id} className={`flex flex-col ${comment.author === 'You' ? 'items-end' : 'items-start'}`}>
                            <div className={`flex items-end gap-2 max-w-[85%] ${comment.author === 'You' ? 'flex-row-reverse' : 'flex-row'}`}>
                                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-gray-600 to-gray-700 flex items-center justify-center text-[10px] text-white flex-shrink-0">
                                    {comment.author.charAt(0)}
                                </div>
                                <div className={`p-3 rounded-2xl text-sm ${
                                    comment.author === 'You' 
                                        ? 'bg-primary/20 text-gray-100 rounded-tr-none' 
                                        : 'bg-gray-700 text-gray-200 rounded-tl-none'
                                }`}>
                                    <p>{comment.text}</p>
                                </div>
                            </div>
                            <span className="text-[10px] text-gray-600 mt-1 px-1">
                                {new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>
                
                <div className="p-3 bg-dark border-t border-gray-700 flex gap-2">
                    <input 
                        type="text" 
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handlePostComment()}
                        placeholder="Type a message..."
                        className="flex-1 bg-gray-800 text-gray-200 text-sm rounded-full px-4 border border-gray-700 focus:border-primary outline-none"
                    />
                    <button 
                        onClick={handlePostComment}
                        disabled={!commentText.trim()}
                        className="p-2 bg-primary hover:bg-primary/90 text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-dark/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-surface w-full max-w-md rounded-2xl border border-gray-700 shadow-2xl overflow-hidden scale-100">
                <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-800/50">
                    <h3 className="font-bold text-white flex items-center gap-2">
                        <Users size={18} className="text-primary" /> Share Idea
                    </h3>
                    <button onClick={() => setShowShareModal(false)} className="text-gray-400 hover:text-white">
                        <X size={20} />
                    </button>
                </div>
                
                <div className="p-6 space-y-6">
                    {/* Copy Link Section */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase">Public Link</label>
                        <div className="flex gap-2">
                            <div className="flex-1 bg-dark border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-400 truncate font-mono">
                                https://ideacatcher.app/share/{idea.id}
                            </div>
                            <button 
                                onClick={copyLink}
                                className="p-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                                title="Copy Link"
                            >
                                {copiedLink ? <CheckCircle size={20} className="text-green-400"/> : <Copy size={20} />}
                            </button>
                        </div>
                    </div>

                    {/* Collaborators Section */}
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-gray-400 uppercase">Collaborators</label>
                        
                        <div className="flex gap-2">
                            <input 
                                type="email" 
                                placeholder="Enter email address"
                                value={inviteEmail}
                                onChange={(e) => setInviteEmail(e.target.value)}
                                className="flex-1 bg-dark border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:border-primary outline-none"
                            />
                            <button 
                                onClick={handleInvite}
                                className="px-3 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg flex items-center gap-2 text-sm font-medium"
                            >
                                <UserPlus size={16} /> Invite
                            </button>
                        </div>

                        <div className="mt-2 space-y-2 max-h-32 overflow-y-auto">
                            {(!idea.collaborators || idea.collaborators.length === 0) && (
                                <div className="text-xs text-gray-500 italic">No collaborators yet.</div>
                            )}
                            {idea.collaborators?.map((email, idx) => (
                                <div key={idx} className="flex items-center justify-between bg-dark/50 px-3 py-2 rounded-lg border border-gray-800">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-[10px] text-white font-bold">
                                            {email.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="text-sm text-gray-300 truncate">{email}</span>
                                    </div>
                                    <button 
                                        onClick={() => removeCollaborator(email)}
                                        className="text-gray-500 hover:text-red-400 p-1"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}

    </div>
  );
};

const SwotCard = ({ title, items, icon, color }: { title: string, items: string[], icon: React.ReactNode, color: string }) => (
  <div className="bg-surface p-5 rounded-xl border border-gray-700 hover:border-gray-600 transition-colors">
    <div className="flex items-center gap-2 mb-3">
      {icon}
      <h4 className="font-semibold text-gray-200">{title}</h4>
    </div>
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="text-sm text-gray-400 flex items-start gap-2">
          <span className="mt-1.5 w-1 h-1 rounded-full bg-gray-500"></span>
          {item}
        </li>
      ))}
    </ul>
  </div>
);