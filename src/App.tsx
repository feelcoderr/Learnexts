import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Moon, 
  Sun, 
  Search, 
  GraduationCap, 
  BookOpen, 
  Zap, 
  Lightbulb, 
  Target, 
  CheckCircle2, 
  ArrowRight, 
  RotateCcw,
  Trophy,
  History,
  TrendingUp,
  Clock,
  Layout,
  HelpCircle,
  BarChart3,
  LogOut,
  User as UserIcon
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  AreaChart,
  Area,
  XAxis, 
  YAxis, 
  CartesianGrid,
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';
import confetti from 'canvas-confetti';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  setDoc,
  doc
} from 'firebase/firestore';
import { auth, db, signInWithGoogle, logout, OperationType, handleFirestoreError } from './lib/firebase';
import { cn } from './lib/utils';
import { 
  LearningPhase, 
  ExplanationStyle, 
  LearnedConcept, 
  ConceptData 
} from './types';
import { MOCK_CONCEPT, MOCK_HISTORY, SUGGESTIONS } from './constants';

export type View = 'home' | 'library' | 'insights';

export default function App() {
  // --- State ---
  const [user, setUser] = useState<User | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [activeView, setActiveView] = useState<View>('home');
  const [phase, setPhase] = useState<LearningPhase>('input');
  const [currentConcept, setCurrentConcept] = useState('');
  const [difficulty, setDifficulty] = useState(5);
  const [comprehension, setComprehension] = useState(50);
  const [selectedStyle, setSelectedStyle] = useState<ExplanationStyle>('simple');
  const [userAnswer, setUserAnswer] = useState('');
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<LearnedConcept[]>([]);
  const [footerQuizSelected, setFooterQuizSelected] = useState<string | null>(null);
  const [footerFeedback, setFooterFeedback] = useState<string | null>(null);

  // --- Effects ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Ensure user document exists
        const userPath = `users/${currentUser.uid}`;
        setDoc(doc(db, userPath), {
          uid: currentUser.uid,
          email: currentUser.email,
          displayName: currentUser.displayName,
          photoURL: currentUser.photoURL,
          updatedAt: serverTimestamp()
        }, { merge: true }).catch(err => handleFirestoreError(err, OperationType.WRITE, userPath));
      } else {
        setHistory(MOCK_HISTORY);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    
    const historyRef = collection(db, 'users', user.uid, 'history');
    const q = query(historyRef, orderBy('createdAt', 'desc'));
    
    const historyPath = `users/${user.uid}/history`;
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as unknown as LearnedConcept[];
      setHistory(docs.length > 0 ? docs : MOCK_HISTORY);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, historyPath);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // --- Helpers ---
  const getDifficultyLabel = (level: number) => {
    if (level <= 2) return { label: "🌱 Beginner", color: "text-green-500", bg: "bg-green-500" };
    if (level <= 4) return { label: "📚 Elementary", color: "text-yellow-500", bg: "bg-yellow-500" };
    if (level <= 6) return { label: "⭐ Intermediate", color: "text-blue-500", bg: "bg-blue-500" };
    if (level <= 8) return { label: "🚀 Advanced", color: "text-purple-500", bg: "bg-purple-500" };
    return { label: "🧠 Expert", color: "text-red-500", bg: "bg-red-500" };
  };

  const startLearning = useCallback((concept?: string) => {
    const target = concept || currentConcept;
    if (!target) return;
    
    setLoading(true);
    setCurrentConcept(target);
    // Simulate AI thinking
    setTimeout(() => {
      setLoading(false);
      setPhase('learning');
    }, 1200);
  }, [currentConcept]);

  const handleSubmitAnswer = async () => {
    // Simple heuristic for demo scoring
    const score = Math.floor(Math.random() * 40) + 60; // 60-100 range
    setSubmittedScore(score);
    
    if (score >= 85) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#667eea', '#764ba2', '#28a745']
      });
    }

    // Add to history
    const newEntry = {
      name: currentConcept,
      score: score,
      status: score >= 80 ? 'mastered' : score >= 60 ? 'learning' : 'struggling',
      time: Math.floor(Math.random() * 15) + 5,
      level: difficulty,
      createdAt: serverTimestamp()
    };

    if (user) {
      const historyPath = `users/${user.uid}/history`;
      try {
        await addDoc(collection(db, historyPath), newEntry);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, historyPath);
      }
    } else {
      setHistory(prev => [newEntry as any, ...prev]);
    }

    setPhase('feedback');
  };

  const reset = () => {
    setPhase('input');
    setCurrentConcept('');
    setSubmittedScore(null);
    setUserAnswer('');
    setComprehension(50);
  };

  const getComprehensionDetails = (val: number) => {
    if (val < 40) return { label: "Struggling", color: "text-danger", stroke: "stroke-danger", fill: "bg-danger" };
    if (val < 70) return { label: "Getting there", color: "text-warning", stroke: "stroke-warning", fill: "bg-warning" };
    return { label: "Mastered", color: "text-success", stroke: "stroke-success", fill: "bg-success" };
  };

  // --- Render Helpers ---
  const DifficultySlider = () => {
    const { label, color, bg } = getDifficultyLabel(difficulty);
    return (
      <div className="space-y-4">
        <label className="text-sm font-semibold flex justify-between items-center text-text-main">
          <span>📊 Current Difficulty Level</span>
          <span className={cn("font-bold px-2 py-0.5 rounded-md text-[10px] bg-opacity-10", color.replace('text-', 'bg-'), color)}>{label}</span>
        </label>
        <div className="relative group">
          <input 
            type="range" 
            min="1" 
            max="10" 
            value={difficulty}
            onChange={(e) => setDifficulty(parseInt(e.target.value))}
            className="w-full h-2 bg-border-main rounded-lg appearance-none cursor-pointer accent-primary"
          />
          <div className="flex justify-between mt-2 text-[10px] text-text-muted font-mono">
            {Array.from({ length: 10 }).map((_, i) => (
              <span key={i} className={cn(i + 1 === difficulty ? "font-bold scale-125 transition-transform text-primary" : "opacity-50")}>
                {i + 1}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const UnderstandingMeter = () => {
    const details = getComprehensionDetails(comprehension);
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <label className="text-sm font-semibold text-text-main">How much do you understand?</label>
          <span className={cn("text-lg font-black", details.color)}>{comprehension}%</span>
        </div>
        <input 
          type="range" 
          min="0" 
          max="100" 
          value={comprehension}
          onChange={(e) => setComprehension(parseInt(e.target.value))}
          className={cn(
             "w-full h-2 rounded-lg appearance-none cursor-pointer bg-border-main transition-all",
             comprehension < 40 ? "accent-danger" : comprehension < 70 ? "accent-warning" : "accent-success"
          )}
        />
        <p className="text-xs text-text-muted italic leading-relaxed">
          {comprehension < 40 ? "Don't worry, we can try a simpler explanation or an analogy." : 
           comprehension < 70 ? "You're making great progress! Try a technical explanation to dive deeper." : 
           "Excellent mastery! You're ready for the check-up quiz."}
        </p>
      </div>
    );
  };

  const LibraryView = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const filtered = history.filter(h => h.name.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
      <div className="flex-1 overflow-y-auto p-10 space-y-10 custom-scrollbar">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h2 className="text-3xl font-black tracking-tight">Your Knowledge Library</h2>
            <p className="text-text-muted font-medium mt-1">Exploring {history.length} documented concepts</p>
          </div>
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
            <input 
              type="text" 
              placeholder="Search library..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-bg-card border border-border-main rounded-2xl px-12 py-3.5 text-sm focus:ring-2 focus:ring-primary/20 transition-all font-bold shadow-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-bg-card p-6 rounded-3xl border border-border-main shadow-sleek hover:border-primary/30 transition-all group flex flex-col h-full"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-2.5 bg-primary/10 rounded-xl">
                  <GraduationCap className="w-5 h-5 text-primary" />
                </div>
                <span className={cn(
                  "text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-widest",
                  item.status === 'mastered' ? "bg-emerald-500/10 text-emerald-500" : "bg-warning/10 text-warning"
                )}>
                  {item.status}
                </span>
              </div>
              <h3 className="text-lg font-black tracking-tight mb-2 group-hover:text-primary transition-colors">{item.name}</h3>
              <div className="flex-1 mb-6">
                <div className="flex justify-between text-xs font-bold mb-2">
                  <span className="text-text-muted">Mastery</span>
                  <span>{item.score}%</span>
                </div>
                <div className="h-2 bg-bg-app rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${item.score}%` }}
                    className={cn(
                      "h-full transition-all",
                      item.score >= 80 ? "bg-emerald-500" : "bg-warning"
                    )}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-border-main mt-auto">
                <span className="text-[10px] font-black text-text-muted uppercase flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {item.time}m ago
                </span>
                <button className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-1 group-hover:gap-2 transition-all">
                  Review <TrendingUp className="w-3 h-3" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  };

  const InsightsView = () => {
    const data = history.slice(0, 7).reverse();
    const masteryDist = [
      { name: 'Mastered', value: history.filter(h => h.score >= 80).length },
      { name: 'Learning', value: history.filter(h => h.score >= 60 && h.score < 80).length },
      { name: 'Struggling', value: history.filter(h => h.score < 60).length },
    ];

    return (
      <div className="flex-1 overflow-y-auto p-10 space-y-10 custom-scrollbar">
        <div className="space-y-1">
          <h2 className="text-3xl font-black tracking-tight">Advanced Analytics</h2>
          <p className="text-text-muted font-medium">Deep dive into your cognitive growth patterns.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-bg-card p-8 rounded-3xl border border-border-main shadow-sleek space-y-8">
            <div>
              <h4 className="text-sm font-black uppercase tracking-widest text-text-muted mb-1">Learning Momentum</h4>
              <p className="text-xs text-text-muted/60">Mastery score progression over last 7 subjects.</p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#667eea" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#667eea" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" opacity={0.1} />
                  <XAxis dataKey="name" hide />
                  <YAxis domain={[0, 100]} hide />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '12px', fontSize: '10px' }}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                  <Area type="monotone" dataKey="score" stroke="#667eea" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="bg-bg-card p-8 rounded-3xl border border-border-main shadow-sleek flex flex-col">
             <div className="mb-8">
              <h4 className="text-sm font-black uppercase tracking-widest text-text-muted mb-1">Mastery Split</h4>
              <p className="text-xs text-text-muted/60">Distribution of concept retention levels.</p>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="grid grid-cols-3 gap-6 w-full">
                {masteryDist.map((item, i) => (
                  <div key={i} className="text-center group">
                    <div className={cn(
                      "aspect-square rounded-3xl flex flex-col items-center justify-center transition-all group-hover:scale-105",
                      item.name === 'Mastered' ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" :
                      item.name === 'Learning' ? "bg-warning/10 text-warning border border-warning/20" :
                      "bg-danger/10 text-danger border border-danger/20"
                    )}>
                      <span className="text-3xl font-black">{item.value}</span>
                      <span className="text-[8px] font-black uppercase tracking-widest opacity-60">{item.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[10px] text-text-muted font-medium mt-8 italic text-center">
              * Based on {history.length} documented learning sessions.
            </p>
          </section>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <div className="p-6 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-primary/20 rounded-3xl">
              <h4 className="text-[10px] font-black text-primary uppercase tracking-widest mb-4">Focus Recommendation</h4>
              <p className="text-sm font-bold leading-relaxed">Your retention for "Quantum Physics" is dipping. We suggest a refresher analogic session.</p>
           </div>
           <div className="p-6 bg-bg-card border border-border-main rounded-3xl">
              <h4 className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-4">Daily Goal</h4>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-black">2/3</span>
                <span className="text-xs text-text-muted mb-1 font-bold">concepts</span>
              </div>
              <div className="h-1.5 bg-bg-app rounded-full mt-4 overflow-hidden">
                <div className="h-full bg-primary w-2/3" />
              </div>
           </div>
           <div className="p-6 bg-bg-card border border-border-main rounded-3xl">
              <h4 className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-4">Mastery Streak</h4>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-warning/20 flex items-center justify-center text-warning">🔥</div>
                <div>
                  <p className="text-xl font-black">5 Days</p>
                  <p className="text-[10px] text-text-muted font-bold tracking-widest uppercase">Unstoppable!</p>
                </div>
              </div>
           </div>
        </div>
      </div>
    );
  };

  const Dashboard = () => {
    const stats = [
      { label: "Concepts Learned", val: history.length, icon: <GraduationCap className="w-5 h-5 text-purple-500" />, sub: "(ML, Physics, Biology)", color: "purple" },
      { label: "Average Score", val: `${Math.round(history.reduce((a,b) => a + b.score, 0) / history.length)}%`, icon: <TrendingUp className="w-5 h-5 text-yellow-500" />, sub: "Trending: ↗", color: "yellow" },
      { label: "Current Level", val: getDifficultyLabel(difficulty).label.split(' ')[1], icon: <Zap className="w-5 h-5 text-blue-500" />, sub: `(Level ${difficulty}/10)`, color: "blue" },
      { label: "Time Learning", val: `${history.reduce((a,b) => a + b.time, 0)} min`, icon: <Clock className="w-5 h-5 text-red-500" />, sub: "Today: 5 sessions", color: "red" },
    ];

    return (
      <div className="space-y-6">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <BarChart3 className="w-5 h-5" /> Your Progress
        </h3>
        
        <div className="grid grid-cols-2 lg:grid-cols-2 gap-4">
          {stats.map((stat, i) => (
            <motion.div 
              key={i}
              whileHover={{ y: -4 }}
              className="p-4 bg-card border border-border rounded-xl shadow-sm space-y-2"
            >
              <div className="flex justify-between items-start">
                <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">{stat.icon}</div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted font-bold">{stat.label}</p>
                <h4 className="text-xl font-black">{stat.val}</h4>
                <p className="text-[10px] text-muted-foreground">{stat.sub}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="bg-card border border-border p-4 rounded-xl shadow-sm h-[300px]">
          <h4 className="text-sm font-bold mb-4">Learning Velocity</h4>
          <ResponsiveContainer width="100%" height="80%">
            <BarChart data={history.slice(0, 5).reverse()}>
              <XAxis dataKey="name" hide />
              <YAxis hide domain={[0, 100]} />
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                cursor={{ fill: 'transparent' }}
              />
              <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                {history.slice(0, 5).reverse().map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.score >= 80 ? '#28a745' : entry.score >= 60 ? '#ffc107' : '#dc3545'} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card border border-border p-4 rounded-xl shadow-sm space-y-4">
          <h4 className="text-sm font-bold flex items-center gap-2">
            <History className="w-4 h-4" /> Learned Concepts
          </h4>
          <div className="space-y-3 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
            {history.map((item, i) => (
              <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border-b border-border last:border-0 pb-3">
                <div className="flex flex-col">
                  <span className="text-sm font-bold">{item.name}</span>
                  <span className="text-[10px] text-muted flex items-center gap-1">
                    <Clock className="w-2 h-2" /> {item.time}m • Lvl {item.level}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black">{item.score}%</div>
                  <div className={cn(
                    "text-[8px] px-1.5 py-0.5 rounded-full inline-block font-bold uppercase tracking-tight",
                    item.status === 'mastered' ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                    item.status === 'learning' ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" :
                    "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                  )}>
                    {item.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={cn("min-h-screen font-sans flex flex-col bg-bg-app text-text-main transition-colors duration-200", isDarkMode ? "dark" : "")}>
      {/* --- Global Header --- */}
      <header className="sticky top-0 w-full h-16 bg-bg-card/80 backdrop-blur-md border-b border-border-main px-8 flex items-center justify-between shrink-0 relative z-50">
        <div className="flex items-center gap-4">
          <div className="p-2 bg-primary/10 rounded-xl border border-primary/20">
            <GraduationCap className="w-6 h-6 text-primary" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-text-main text-xl font-black tracking-tight leading-none">
              Learnexts
            </h1>
            <p className="text-text-muted text-[9px] font-bold tracking-[0.2em] uppercase mt-1">Adaptive Learning Hub</p>
          </div>
        </div>
        
        <div className="hidden md:flex items-center gap-8">
          {(['home', 'library', 'insights'] as View[]).map(v => (
            <button 
              key={v} 
              onClick={() => setActiveView(v)}
              className={cn(
                "text-sm font-bold capitalize transition-all",
                activeView === v ? "text-primary px-4 py-1.5 bg-primary/10 rounded-xl" : "text-text-muted hover:text-text-main"
              )}
            >
              {v === 'home' ? 'Overview' : v}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2.5 hover:bg-bg-app rounded-xl transition-all duration-300 text-text-muted hover:text-text-main border border-transparent hover:border-border-main"
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          
          <div className="h-8 w-px bg-border-main mx-2" />
          
          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end hidden sm:flex">
                <p className="text-xs font-black leading-none">{user.displayName || 'Learner'}</p>
                <button onClick={logout} className="text-[9px] font-bold text-text-muted hover:text-danger transition-colors mt-1 flex items-center gap-1 uppercase tracking-widest">
                  Sign Out <LogOut className="w-2 h-2" />
                </button>
              </div>
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 overflow-hidden flex items-center justify-center font-bold text-primary shadow-sm hover:scale-105 transition-transform cursor-pointer">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <UserIcon className="w-5 h-5" />
                )}
              </div>
            </div>
          ) : (
            <button 
              onClick={signInWithGoogle}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-black shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row p-6 gap-6 overflow-hidden max-w-[1440px] mx-auto w-full">
        {activeView === 'home' ? (
          <>
            {/* --- Left Column: Interaction (3/5) --- */}
        <div className="lg:w-3/5 flex flex-col gap-6 overflow-hidden">
          
          <AnimatePresence mode="wait">
            {/* PHASE: INPUT */}
            {phase === 'input' && (
              <motion.section 
                key="input"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-bg-card p-6 rounded-2xl shadow-sleek border border-border-main shrink-0 space-y-4"
              >
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                    <input 
                      type="text" 
                      value={currentConcept}
                      onChange={(e) => setCurrentConcept(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && startLearning()}
                      placeholder="What do you want to learn? e.g., 'Machine Learning'"
                      className="w-full bg-bg-app border border-border-main rounded-xl px-12 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <button 
                    onClick={() => startLearning()}
                    disabled={!currentConcept || loading}
                    className="bg-[#667eea] text-white px-8 py-3 rounded-xl font-bold text-sm shadow-lg shadow-blue-500/20 hover:bg-[#5a6fd6] disabled:opacity-50 transition-all flex items-center gap-2"
                  >
                    {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "📚 Start"}
                  </button>
                </div>
                
                <div className="flex gap-2 flex-wrap items-center">
                  <span className="text-[10px] uppercase font-bold text-slate-400 py-1">Quick Suggestions:</span>
                  {SUGGESTIONS.slice(0, 4).map((s, i) => (
                    <button 
                      key={s} 
                      onClick={() => startLearning(s)}
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-semibold transition-all",
                        i === 0 ? "bg-purple-50 text-purple-600 hover:bg-purple-100" :
                        i === 1 ? "bg-blue-50 text-blue-600 hover:bg-blue-100" :
                        i === 2 ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" :
                        "bg-red-50 text-red-600 hover:bg-red-100"
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-50 dark:border-slate-800">
                  <DifficultySlider />
                </div>
              </motion.section>
            )}

            {/* PHASE: LEARNING */}
            {phase === 'learning' && (
              <motion.section 
                key="learning"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex-1 flex flex-col gap-6 overflow-hidden"
              >
                <div className="bg-bg-card rounded-2xl shadow-sleek border border-border-main flex flex-col overflow-hidden">
                  <div className="p-4 border-b border-border-main flex items-center justify-between bg-bg-app/50 font-bold">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg border border-primary/10">
                        <GraduationCap className="w-5 h-5 text-primary" />
                      </div>
                      <h2 className="font-bold">{currentConcept}</h2>
                    </div>
                    <div className="flex p-1 bg-bg-app rounded-lg gap-1 border border-border-main">
                      {(['simple', 'analogy', 'technical', 'visual'] as ExplanationStyle[]).map(style => (
                        <button
                          key={style}
                          onClick={() => setSelectedStyle(style)}
                          className={cn(
                            "px-3 py-1.5 text-xs font-bold rounded-md transition-all",
                            selectedStyle === style 
                              ? "bg-bg-card text-primary shadow-sm" 
                              : "text-text-muted hover:text-text-main"
                          )}
                        >
                          {style.charAt(0).toUpperCase() + style.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="p-8 flex-1 overflow-y-auto custom-scrollbar">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={selectedStyle}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                      >
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-8 text-base font-medium italic border-l-4 border-purple-200 dark:border-purple-900 pl-6 py-2">
                          "{MOCK_CONCEPT.explanations[selectedStyle]}"
                        </p>
                        
                        <h3 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4">Key Takeaways</h3>
                        <ul className="space-y-4 mb-8">
                          {MOCK_CONCEPT.keyPoints.map((point, i) => (
                            <li key={i} className="flex items-start gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 transition-all hover:border-purple-100 dark:hover:border-purple-900">
                              <span className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 text-xs shadow-sm">✓</span>
                              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 leading-tight">{point}</span>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sleek space-y-6 shrink-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <DifficultySlider />
                    <UnderstandingMeter />
                  </div>
                  <div className="flex gap-4 pt-4 border-t border-slate-50 dark:border-slate-800">
                    <button 
                      onClick={reset}
                      className="px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
                    >
                      Reset
                    </button>
                    <button 
                      onClick={() => setPhase('quiz')}
                      className="flex-1 gradient-bg text-white py-3 rounded-xl font-bold text-sm shadow-lg shadow-indigo-500/20 hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
                    >
                      🎯 Quick Assessment <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.section>
            )}

            {/* PHASE: QUIZ */}
            {phase === 'quiz' && (
              <motion.section 
                key="quiz"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white dark:bg-slate-900 rounded-2xl shadow-sleek border border-slate-100 dark:border-slate-800 p-8 space-y-8 h-full flex flex-col"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xl border border-indigo-100 dark:border-indigo-800">?</div>
                  <div>
                    <h2 className="font-black text-slate-700 dark:text-slate-200">Concept Check</h2>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Verify your understanding</p>
                  </div>
                </div>
                
                <div className="p-8 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <p className="text-lg font-bold text-slate-700 dark:text-slate-200 leading-relaxed italic">
                    "{MOCK_CONCEPT.quizQuestion}"
                  </p>
                </div>

                <div className="flex-1 flex flex-col gap-4">
                  <h4 className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Your Response</h4>
                  <textarea 
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    placeholder="Briefly explain your answer..."
                    className="w-full flex-1 bg-bg-app border border-border-main p-6 rounded-2xl outline-none focus:ring-2 focus:ring-primary/10 text-text-main font-medium leading-relaxed resize-none transition-all"
                  />
                </div>

                <div className="flex gap-4">
                   <button onClick={() => setPhase('learning')} className="px-8 py-3 rounded-xl border border-border-main font-bold text-text-muted hover:text-text-main transition-colors">Back</button>
                   <button 
                    onClick={handleSubmitAnswer}
                    disabled={!userAnswer}
                    className="flex-1 gradient-bg text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-primary/20 disabled:opacity-50 hover:scale-[1.01] transition-all"
                   >
                     Submit & Review
                   </button>
                </div>
              </motion.section>
            )}

            {/* PHASE: FEEDBACK */}
            {phase === 'feedback' && submittedScore && (
              <motion.section 
                key="feedback"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-bg-card rounded-3xl p-10 shadow-sleek-lg border border-border-main space-y-10 text-center"
              >
                <div className="space-y-4">
                  <div className="relative inline-block">
                    <svg className="w-32 h-32 transform -rotate-90">
                      <circle cx="64" cy="64" r="60" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-border-main" />
                      <motion.circle 
                        cx="64" cy="64" r="60" stroke="currentColor" strokeWidth="8" fill="transparent" 
                        strokeDasharray={377} 
                        initial={{ strokeDashoffset: 377 }}
                        animate={{ strokeDashoffset: 377 - (377 * submittedScore / 100) }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className={cn(
                          submittedScore >= 80 ? "text-emerald-500" : submittedScore >= 60 ? "text-warning" : "text-danger"
                        )}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-3xl font-black text-text-main">{submittedScore}%</span>
                    </div>
                  </div>
                  <h2 className="text-3xl font-black text-text-main">
                    {submittedScore >= 80 ? "🎓 Mastery Confirmed!" : "💡 Knowledge Gained!"}
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                  <div className="p-5 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
                    <h4 className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                       <CheckCircle2 className="w-3 h-3" /> Core Competencies
                    </h4>
                    <p className="text-sm font-bold text-text-main">Statistical validation & pattern recognition</p>
                  </div>
                  <div className="p-5 bg-primary/10 rounded-2xl border border-primary/20">
                    <h4 className="text-[10px] font-black text-primary uppercase tracking-widest mb-3 flex items-center gap-2">
                       <TrendingUp className="w-3 h-3" /> Recommended Focus
                    </h4>
                    <p className="text-sm font-bold text-text-main">Neural Network Layer Optimization</p>
                  </div>
                </div>

                <div className="flex justify-center items-center gap-12 py-6 border-y border-border-main">
                  <div>
                    <p className="text-4xl font-black text-text-main">{difficulty}</p>
                    <p className="text-[8px] font-bold text-text-muted uppercase tracking-widest">Ending Level</p>
                  </div>
                  <div className="w-px h-10 bg-border-main" />
                  <div>
                    <p className="text-4xl font-black text-primary">+{250}</p>
                    <p className="text-[8px] font-bold text-text-muted uppercase tracking-widest">Knowledge Points</p>
                  </div>
                </div>

                <button 
                  onClick={reset}
                  className="w-full gradient-bg text-white py-4 rounded-xl font-bold text-lg shadow-xl shadow-primary/30 hover:scale-[1.01] transition-all"
                >
                  🚀 Learn Next Topic
                </button>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        {/* --- Right Column: Dashboard (2/5) --- */}
        <aside className="lg:w-2/5 flex flex-col gap-6 overflow-hidden">
          
          {/* Stat Grid */}
          <div className="grid grid-cols-2 gap-4 shrink-0">
            <motion.div whileHover={{ y: -2 }} className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-sleek">
              <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-2">CONCEPTS</p>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-text-main">{history.length}</span>
                <span className="text-purple-500 font-bold">🟣</span>
              </div>
            </motion.div>
            <motion.div whileHover={{ y: -2 }} className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-sleek">
              <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-2">AVG SCORE</p>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-text-main">
                  {history.length > 0 ? Math.round(history.reduce((a,b) => a + b.score, 0) / history.length) : 0}%
                </span>
                <span className="text-yellow-500 font-bold">↗</span>
              </div>
            </motion.div>
            <motion.div whileHover={{ y: -2 }} className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-sleek">
              <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-2">RANK</p>
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-text-main">Scholar</span>
                <span className="text-xs text-blue-500">⭐</span>
              </div>
            </motion.div>
            <motion.div whileHover={{ y: -2 }} className="bg-bg-card p-4 rounded-2xl border border-border-main shadow-sleek">
              <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-2">LEARN TIME</p>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-text-main">24m</span>
                <Clock className="w-4 h-4 text-text-muted" />
              </div>
            </motion.div>
          </div>

          {/* Upcoming Milestones */}
          <section className="bg-bg-card p-6 rounded-2xl border border-border-main shadow-sleek">
            <h4 className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-4">Milestone Progress</h4>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black">75%</div>
              <div>
                <p className="text-xs font-black">Data Science Master</p>
                <p className="text-[9px] text-text-muted font-bold tracking-widest uppercase">3 modules to go</p>
              </div>
            </div>
          </section>

          {/* Learning History */}
          <section className="bg-bg-card rounded-2xl border border-border-main shadow-sleek overflow-hidden h-64 flex flex-col">
            <div className="p-4 bg-bg-app/50 border-b border-border-main">
              <h4 className="text-[10px] font-black text-text-muted uppercase tracking-widest italic">Learning History</h4>
            </div>
            <div className="overflow-y-auto flex-1 custom-scrollbar">
              {history.map((h, i) => (
                <div key={i} className="p-4 border-b border-border-main flex items-center justify-between hover:bg-bg-app/50 transition-all cursor-default">
                  <div>
                    <p className="text-xs font-black text-text-main">{h.name}</p>
                    <p className="text-[9px] text-text-muted font-bold uppercase tracking-tighter">{h.time} mins ago</p>
                  </div>
                  <span className={cn(
                    "text-[10px] px-2 py-0.5 rounded-full font-black shadow-sm",
                    h.status === 'mastered' ? "bg-success/10 text-emerald-500 border border-success/20" :
                    h.status === 'learning' ? "bg-warning/10 text-warning border border-warning/20" :
                    "bg-danger/10 text-danger border border-danger/20"
                  )}>
                    {h.score}%
                  </span>
                </div>
              ))}
            </div>
          </section>

        </aside>
          </>
        ) : activeView === 'library' ? (
          <LibraryView />
        ) : (
          <InsightsView />
        )}
      </main>

      {/* Footer Assessment */}
      <footer className="h-28 bg-bg-card flex items-center px-10 gap-8 shrink-0 relative z-50 border-t border-border-main">
        <div className="flex items-center gap-4 w-1/3">
          <div className="w-12 h-12 rounded-xl bg-primary/20 text-primary flex items-center justify-center text-xl font-black border border-primary/20 shadow-lg shrink-0">?</div>
          <div className="min-w-0">
            <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest mb-1">AIEngine Quick Check</p>
            <p className="text-text-main text-sm font-bold tracking-tight truncate">
              {footerFeedback || "Does the AI focus on patterns or rules?"}
            </p>
          </div>
        </div>
        <div className="flex-1 flex gap-3">
          {["Explicit programming", "Statistical patterns", "Hard-coded if-then"].map(opt => (
            <button 
              key={opt} 
              onClick={() => {
                setFooterQuizSelected(opt);
                setFooterFeedback(null);
              }}
              className={cn(
                "flex-1 border rounded-xl py-3 text-xs font-bold transition-all transform active:scale-95",
                footerQuizSelected === opt 
                  ? "bg-primary border-primary text-white shadow-[0_0_20px_rgba(102,126,234,0.4)]" 
                  : "bg-bg-app border-border-main text-text-muted hover:text-text-main hover:border-primary/50"
              )}
            >
              {opt}
            </button>
          ))}
        </div>
        <button 
          onClick={() => {
            if (!footerQuizSelected) return;
            if (footerQuizSelected === "Statistical patterns") {
              setFooterFeedback("✅ Correct! ML focuses on patterns.");
              confetti({ particleCount: 60, spread: 60, origin: { y: 0.9 } });
            } else {
              setFooterFeedback("❌ Try again. Think about the definition.");
            }
          }}
          className="bg-primary text-white px-10 py-4 rounded-xl text-sm font-black shadow-xl shadow-primary/30 hover:bg-primary/90 transition-all active:scale-95 disabled:opacity-50 disabled:grayscale"
          disabled={!footerQuizSelected}
        >
          Submit Answer
        </button>
      </footer>
    </div>
  );

}
