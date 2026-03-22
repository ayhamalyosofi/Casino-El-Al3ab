import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Users, 
  Play, 
  RotateCcw, 
  Plus, 
  Minus, 
  AlertCircle, 
  ChevronRight, 
  ChevronLeft,
  Settings,
  X,
  Clock,
  Scroll,
  Volume2,
  VolumeX,
  History,
  CheckCircle2,
  Camera,
  Code,
  Eye,
  Search,
  History as HistoryIcon
} from 'lucide-react';
import { Player, RoundCategory, GameState, Question, GameLog } from './types';
import { QUESTIONS, CATEGORIES, SOUNDS } from './constants';
import LOCAL_QUESTIONS from './questions.json';
import { generateQuestions } from './services/geminiService';
import confetti from 'canvas-confetti';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('landing');
  const [players, setPlayers] = useState<Player[]>([]);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [allQuestions, setAllQuestions] = useState<Question[]>(LOCAL_QUESTIONS as Question[]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [currentCategoryIndex, setCurrentCategoryIndex] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(true);
  const [selectedLetter, setSelectedLetter] = useState('');
  const INITIAL_TIMER = 5;
  const [timer, setTimer] = useState(INITIAL_TIMER);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [gameLogs, setGameLogs] = useState<GameLog[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [showScoringPopup, setShowScoringPopup] = useState(false);
  const [showPlayersModal, setShowPlayersModal] = useState(false);
  const [showRulesDisplay, setShowRulesDisplay] = useState(false);
  const [showRulesEditor, setShowRulesEditor] = useState(false);
  const longPressInterval = useRef<NodeJS.Timeout | null>(null);
  const longPressTimeout = useRef<NodeJS.Timeout | null>(null);

  const startLongPress = (direction: 'up' | 'down') => {
    setTargetScore(prev => direction === 'up' ? prev + 1 : Math.max(1, prev - 1));
    playSound(SOUNDS.tick);
    
    longPressTimeout.current = setTimeout(() => {
      let startTime = Date.now();
      longPressInterval.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const increment = elapsed > 2000 ? 5 : 1;
        setTargetScore(prev => direction === 'up' ? prev + increment : Math.max(1, prev - increment));
        playSound(SOUNDS.tick);
      }, 100);
    }, 500);
  };

  const stopLongPress = () => {
    if (longPressTimeout.current) clearTimeout(longPressTimeout.current);
    if (longPressInterval.current) clearInterval(longPressInterval.current);
  };
  const [gameRules, setGameRules] = useState<string[]>([
    'نظام النقاط: إجابة صحيحة = +1 نقطة | إجابة مميزة = +2 نقطة',
    'نظام الخصم: كارت أصفر = -1 نقطة | كارت أحمر = -3 نقاط',
    'لديك 5 ثوانٍ فقط للإجابة على كل سؤال (السرعة هي مفتاح الفوز).',
    'الحكم هو المسؤول الوحيد عن إضافة النقاط أو خصمها، وقراره نهائي.',
    'أول إجابة ينطق بها اللاعب هي المعتمدة؛ التردد قد يكلفك خسارة النقطة.',
    'يُمنع تدخل الجمهور أو اللاعبين الآخرين أثناء دور المنافس (الهدوء التام).',
    'السب والشتم يجازى بكارت أحمر فوراً وبدون نقاش!'
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayerHistory, setSelectedPlayerHistory] = useState<Player | null>(null);
  const [showDetailedHistory, setShowDetailedHistory] = useState<string | null>(null);
  const [hasSeenRulesReminder, setHasSeenRulesReminder] = useState(false);
  const [showRulesReminder, setShowRulesReminder] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState<'session' | 'total' | null>(null);
  const [targetScore, setTargetScore] = useState(10);
  const [winner, setWinner] = useState<Player | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // LocalStorage Sync
  useEffect(() => {
    const savedPlayers = localStorage.getItem('casino_players');
    const savedLogs = localStorage.getItem('casino_logs');
    const savedState = localStorage.getItem('casino_game_state');
    const savedCat = localStorage.getItem('casino_cat_index');
    const savedQue = localStorage.getItem('casino_que_index');
    const savedQuestions = localStorage.getItem('casino_all_questions');
    const savedRules = localStorage.getItem('casino_game_rules');
    const savedRulesReminder = localStorage.getItem('casino_rules_reminder_seen');
    const savedTargetScore = localStorage.getItem('casino_target_score');

    if (savedPlayers) setPlayers(JSON.parse(savedPlayers));
    if (savedLogs) setGameLogs(JSON.parse(savedLogs));
    if (savedState) setGameState(savedState as GameState);
    if (savedCat) setCurrentCategoryIndex(parseInt(savedCat));
    if (savedQue) setCurrentQuestionIndex(parseInt(savedQue));
    if (savedQuestions) setAllQuestions(JSON.parse(savedQuestions));
    if (savedRules) setGameRules(JSON.parse(savedRules));
    if (savedRulesReminder) setHasSeenRulesReminder(JSON.parse(savedRulesReminder));
    if (savedTargetScore) setTargetScore(parseInt(savedTargetScore));
  }, []);

  useEffect(() => {
    localStorage.setItem('casino_players', JSON.stringify(players));
    localStorage.setItem('casino_logs', JSON.stringify(gameLogs));
    localStorage.setItem('casino_game_state', gameState);
    localStorage.setItem('casino_cat_index', currentCategoryIndex.toString());
    localStorage.setItem('casino_que_index', currentQuestionIndex.toString());
    localStorage.setItem('casino_all_questions', JSON.stringify(allQuestions));
    localStorage.setItem('casino_game_rules', JSON.stringify(gameRules));
    localStorage.setItem('casino_rules_reminder_seen', JSON.stringify(hasSeenRulesReminder));
    localStorage.setItem('casino_target_score', targetScore.toString());
  }, [players, gameLogs, gameState, currentCategoryIndex, currentQuestionIndex, allQuestions, gameRules, hasSeenRulesReminder, targetScore]);

  useEffect(() => {
    if (gameState === 'playing' && !hasSeenRulesReminder) {
      setShowRulesReminder(true);
      setHasSeenRulesReminder(true);
      playSound(SOUNDS.slide);
    }
  }, [gameState, hasSeenRulesReminder]);

  // Reset modal state when closed to ensure next time it starts at the players list
  useEffect(() => {
    if (!showPlayersModal) {
      setShowRulesEditor(false);
      setShowDetailedHistory(null);
    }
  }, [showPlayersModal]);

  // Reset scoring popup state when closed
  useEffect(() => {
    if (!showScoringPopup) {
      setSelectedPlayerHistory(null);
      setSearchQuery('');
    }
  }, [showScoringPopup]);

  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);

  const currentCategory = CATEGORIES[currentCategoryIndex];

  // Shuffle questions when category changes
  useEffect(() => {
    const filtered = allQuestions.filter(q => q.category === currentCategory.id);
    const shuffled = [...filtered].sort(() => Math.random() - 0.5);
    setShuffledQuestions(shuffled);
    setCurrentQuestionIndex(0);
    setShowAnswer(false);
  }, [currentCategoryIndex, allQuestions]);

  const currentQuestion = shuffledQuestions[currentQuestionIndex];

  // Sound Player
  const playSound = (soundUrl: string) => {
    if (isMuted) return;
    const audio = new Audio(soundUrl);
    audio.volume = 0.5; // Set volume to 50% to avoid being too loud
    audio.play().catch(() => {});
  };

  // Timer Logic
  useEffect(() => {
    if (isTimerActive && timer > 0) {
      timerRef.current = setInterval(() => {
        setTimer((prev) => {
          if (prev > 1) playSound(SOUNDS.ticking);
          return prev - 1;
        });
      }, 1600); // Humanized timing: 5 counts * 1.6s = 8s
    } else if (timer === 0) {
      setIsTimerActive(false);
      playSound(SOUNDS.buzzerEnd);
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerActive, timer]);

  // Manual timer start (removed auto-start)
  useEffect(() => {
    if (gameState === 'playing') {
      setTimer(INITIAL_TIMER);
      setIsTimerActive(false); // Changed to false for manual start
      if (currentCategory.id === 'bus_complete') {
        generateLetter();
      }
    }
  }, [currentQuestionIndex, currentCategoryIndex, gameState]);

  const startTimer = (seconds: number = INITIAL_TIMER) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimer(seconds);
    setIsTimerActive(true);
    playSound(SOUNDS.ticking);
  };

  // Winner Check
  useEffect(() => {
    if (gameState === 'playing' || gameState === 'bus_scoring') {
      const potentialWinner = players.find(p => p.score >= targetScore);
      if (potentialWinner) {
        setWinner(potentialWinner);
        setGameState('finished');
        playSound(SOUNDS.jackpot);
        
        // Trigger Confetti
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#FFD700', '#ffffff', '#22c55e', '#ef4444']
        });
      }
    }
  }, [players, targetScore, gameState]);

  const addPlayer = () => {
    if (newPlayerName.trim()) {
      setPlayers([...players, { 
        id: Date.now().toString(), 
        name: newPlayerName.trim(), 
        score: 0, 
        correctAnswers: [],
        history: []
      }]);
      setNewPlayerName('');
      playSound(SOUNDS.pop);
    }
  };

  const removePlayer = (id: string) => {
    setPlayers(players.filter(p => p.id !== id));
    playSound(SOUNDS.whoosh);
  };

  const updateScore = (playerId: string, amount: number, reason: string) => {
    const player = players.find(p => p.id === playerId);
    if (!player) return;

    setPlayers(players.map(p => {
      if (p.id === playerId) {
        const newCorrectAnswers = amount > 0 && currentQuestion 
          ? [...p.correctAnswers, currentQuestion.content] 
          : p.correctAnswers;
        
        const historyItem = {
          content: reason.includes('كارت') ? reason : (currentQuestion?.content || reason),
          isCorrect: amount > 0,
          timestamp: Date.now(),
          points: amount
        };

        return { 
          ...p, 
          score: p.score + amount, 
          lastChange: amount,
          correctAnswers: newCorrectAnswers,
          history: [...(p.history || []), historyItem]
        };
      }
      return p;
    }));

    // Enhanced log message with question context
    const questionContext = currentQuestion ? ` في سؤال: "${currentQuestion.content.slice(0, 30)}..."` : '';
    const logMessage = `${player.name}: ${amount > 0 ? 'فوز' : 'خسارة'} ${Math.abs(amount)} نقطة (${reason})${questionContext}`;
    
    setGameLogs(prev => [{ id: Date.now().toString(), message: logMessage, timestamp: Date.now() }, ...prev].slice(0, 50));

    // Play sound based on amount and reason
    if (amount > 0) {
      playSound(SOUNDS.chime);
    } else if (amount < 0) {
      if (reason.includes('كارت أصفر')) {
        playSound(SOUNDS.alert);
      } else if (reason.includes('كارت أحمر')) {
        playSound(SOUNDS.buzzerLow);
      } else {
        playSound(SOUNDS.buzzerLow);
      }
    }

    // Clear visual feedback after 1.5s
    setTimeout(() => {
      setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, lastChange: undefined } : p));
    }, 1500);
  };

  const startGame = () => {
    if (players.length > 0) {
      setGameState('playing');
      playSound(SOUNDS.chips);
      // Timer will start via useEffect
    }
  };

  const resetGame = () => {
    setGameState('setup');
    setPlayers(players.map(p => ({ ...p, score: 0, lastChange: undefined, correctAnswers: [], history: [] })));
    setCurrentCategoryIndex(0);
    setCurrentQuestionIndex(0);
    setShowAnswer(true);
    setGameLogs([]);
    setHasSeenRulesReminder(false);
    playSound(SOUNDS.shuffle);
    setShowResetConfirm(null);
  };

  const clearAllData = () => {
    localStorage.clear();
    window.location.reload();
  };

  const nextQuestion = () => {
    setShowAnswer(false);
    setIsTimerActive(false);
    setTimer(INITIAL_TIMER);
    playSound(SOUNDS.cardFlip);

    if (currentQuestionIndex < shuffledQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      setCurrentQuestionIndex(0);
    }
  };

  const prevQuestion = () => {
    setShowAnswer(false);
    setIsTimerActive(false);
    setTimer(INITIAL_TIMER);
    playSound(SOUNDS.cardFlip);

    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    } else {
      setCurrentQuestionIndex(shuffledQuestions.length - 1);
    }
  };

  const generateLetter = () => {
    const letters = 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي';
    const randomLetter = letters[Math.floor(Math.random() * letters.length)];
    setSelectedLetter(randomLetter);
  };

  const syncQuestions = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    playSound(SOUNDS.shuffle);
    
    try {
      const newQuestions: Question[] = [];
      // Fetch for each category
      for (const cat of CATEGORIES) {
        if (cat.id === 'bus_complete') continue;
        const fetched = await generateQuestions(cat.id, 20);
        newQuestions.push(...fetched);
      }
      
      if (newQuestions.length > 0) {
        setAllQuestions(prev => [...prev, ...newQuestions]);
        const logMessage = `تم جلب ${newQuestions.length} سؤال جديد من الذكاء الاصطناعي بنجاح (20 لكل فئة)`;
        setGameLogs(prev => [{ id: Date.now().toString(), message: logMessage, timestamp: Date.now() }, ...prev]);
        playSound(SOUNDS.chime);
      }
    } catch (error) {
      console.error("Sync error:", error);
      playSound(SOUNDS.alert);
    } finally {
      setIsSyncing(false);
    }
  };

  const goBack = () => {
    playSound(SOUNDS.shuffle);
    if (gameState === 'playing') setGameState('setup');
    else if (gameState === 'setup') setGameState('landing');
    else if (gameState === 'finished') setGameState('setup');
  };

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const alphabeticalPlayers = [...players].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const playersByAnswers = [...players].sort((a, b) => b.correctAnswers.length - a.correctAnswers.length);
  const [showScoreboardMobile, setShowScoreboardMobile] = useState(false);

  return (
    <div dir="rtl" className="min-h-screen bg-casino-dark text-white py-6 px-4 md:py-16 md:px-8 flex flex-col items-center overflow-x-hidden relative">
      {/* Immersive Background Effect */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-casino-gold/5 blur-[150px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-casino-green/5 blur-[180px] rounded-full animate-pulse delay-1000" />
        <div className="absolute top-[30%] right-[15%] w-[40%] h-[40%] bg-blue-600/5 blur-[120px] rounded-full animate-pulse delay-500" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03]" />
        
        {/* Floating Cards/Icons for Setup Screen */}
        {gameState === 'setup' && (
          <div className="absolute inset-0 opacity-10">
            <motion.div 
              animate={{ y: [0, 20, 0], rotate: [0, -5, 0] }}
              transition={{ duration: 6, repeat: Infinity, delay: 1 }}
              className="absolute bottom-1/4 right-1/4"
            >
              <Users size={120} className="text-casino-gold" />
            </motion.div>
          </div>
        )}
      </div>

      {/* Header */}
      <header className="w-full max-w-5xl flex justify-between items-center mb-10 md:mb-16">
        <div className="flex items-center gap-3">
          {gameState !== 'landing' && (
            <button 
              onClick={goBack}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all flex items-center gap-2 text-sm font-bold"
            >
              <ChevronRight size={20} />
              رجوع
            </button>
          )}
          {gameState === 'setup' && (
            <button 
              onClick={() => {
                setShowRulesDisplay(true);
                playSound(SOUNDS.slide);
              }}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl shadow-lg hover:scale-105 transition-transform text-sm"
            >
              قواعد اللعبة
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              setIsMuted(!isMuted);
              if (isMuted) playSound(SOUNDS.pop);
            }}
            className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center transition-all"
            title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
          >
            {isMuted ? <VolumeX size={20} className="text-red-500" /> : <Volume2 size={20} className="text-casino-gold" />}
          </button>
          {gameState === 'playing' && (
            <button 
              onClick={() => {
                setShowPlayersModal(true);
                setShowRulesEditor(false);
                playSound(SOUNDS.slide);
              }}
              className="w-10 h-10 bg-casino-gold text-casino-dark rounded-xl flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all border-2 border-white/20"
              title="اللاعبين"
            >
              <Users size={20} />
            </button>
          )}
        </div>
      </header>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {showResetConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResetConfirm(null)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[120]"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-sm bg-casino-dark border border-white/10 z-[130] shadow-2xl rounded-[2.5rem] p-8 text-center"
            >
              <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500">
                <RotateCcw size={40} />
              </div>
              
              <h3 className="text-2xl font-black text-white mb-2">
                {showResetConfirm === 'session' ? 'بدء جولة جديدة؟' : 'مسح كافة البيانات؟'}
              </h3>
              <p className="text-white/60 text-sm mb-8 leading-relaxed">
                {showResetConfirm === 'session' 
                  ? 'سيتم تصفير النقاط وسجل الإجابات لجميع اللاعبين الحاليين والبدء من جديد.' 
                  : 'سيتم حذف كافة اللاعبين والأسئلة المخزنة والإعدادات بشكل نهائي.'}
              </p>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={showResetConfirm === 'session' ? resetGame : clearAllData}
                  className="w-full bg-red-600 text-white font-black py-4 rounded-2xl shadow-lg shadow-red-600/20 hover:scale-105 active:scale-95 transition-all"
                >
                  تأكيد المسح
                </button>
                <button 
                  onClick={() => setShowResetConfirm(null)}
                  className="w-full bg-white/5 text-white/60 font-bold py-4 rounded-2xl hover:bg-white/10 transition-all"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <main className="w-full max-w-5xl flex-1 flex flex-col gap-3 md:gap-8 relative z-10">
        <AnimatePresence mode="wait">
          {gameState === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="flex flex-col items-center justify-center min-h-[45vh] text-center space-y-5 md:space-y-10"
            >
              <motion.div
                animate={{ rotateY: [0, 360] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                className="w-24 h-24 md:w-32 md:h-32 bg-casino-gold rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(255,215,0,0.4)]"
              >
                <Trophy size={48} className="text-casino-dark md:w-16 md:h-16" />
              </motion.div>
              
              <div className="space-y-4">
                <h2 className="text-5xl md:text-8xl font-black italic text-casino-gold tracking-tighter uppercase">
                  Casino <br className="md:hidden" /> El Al3ab
                </h2>
                <p className="text-xl md:text-2xl text-white/60 font-medium italic">
                  أهلاً بك في أقوى تحدي للمعلومات والسرعة
                </p>
              </div>

              <button
                onClick={() => setGameState('setup')}
                className="group relative px-12 py-5 bg-casino-gold text-casino-dark font-black text-2xl rounded-2xl overflow-hidden hover:scale-105 transition-transform active:scale-95 shadow-[0_0_30px_rgba(255,215,0,0.3)]"
              >
                <span className="relative z-10 flex items-center gap-3">
                  ابدأ اللعب الآن
                  <Play fill="currentColor" size={24} />
                </span>
                <motion.div
                  className="absolute inset-0 bg-white/20"
                  initial={{ x: '-100%' }}
                  whileHover={{ x: '100%' }}
                  transition={{ duration: 0.5 }}
                />
              </button>
            </motion.div>
          )}

          {gameState === 'setup' && (
            <motion.div 
              key="setup"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white/5 border border-white/10 rounded-3xl p-4 md:p-8 backdrop-blur-xl relative z-10 shadow-[0_0_80px_rgba(0,0,0,0.6)] w-full max-w-2xl mx-auto"
            >
              <div className="flex flex-col gap-3">
                <div className="text-center space-y-0.5">
                  <h2 className="text-lg md:text-2xl font-black text-casino-gold italic uppercase">تجهيز اللاعبين</h2>
                  <p className="text-white/30 text-[10px]">أضف أسماء المتنافسين لبدء التحدي</p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex flex-col gap-1.5">
                    <input 
                      type="text" 
                      value={newPlayerName}
                      onChange={(e) => setNewPlayerName(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && addPlayer()}
                      placeholder="اكتب اسم اللاعب هنا..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 focus:outline-none focus:border-casino-gold/30 transition-all text-sm text-center"
                    />
                    <button 
                      onClick={addPlayer}
                      className="w-fit mx-auto bg-casino-gold/10 border border-casino-gold/10 text-casino-gold/40 font-medium px-4 py-0.5 rounded-full hover:bg-casino-gold/20 hover:text-casino-gold/60 transition-all active:scale-[0.95] text-[10px]"
                    >
                      إضافة لاعب
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
                    {alphabeticalPlayers.map((player) => (
                      <motion.div 
                        layout
                        key={player.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white/5 border border-white/5 p-4 rounded-2xl flex justify-between items-center group"
                      >
                        <span className="font-bold text-lg truncate max-w-[80%]">{player.name}</span>
                        <button 
                          onClick={() => removePlayer(player.id)}
                          className="text-white/20 hover:text-red-500 transition-colors p-1"
                        >
                          <X size={20} />
                        </button>
                      </motion.div>
                    ))}
                    {players.length === 0 && (
                      <div className="col-span-full py-10 text-center opacity-20 italic">لم يتم إضافة لاعبين بعد</div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-xl px-4 py-2">
                  <span className="text-white/60 text-xs font-bold whitespace-nowrap">نقاط الفوز:</span>
                  <div className="flex items-center gap-3 flex-1">
                    <button 
                      onMouseDown={() => startLongPress('down')}
                      onMouseUp={stopLongPress}
                      onMouseLeave={stopLongPress}
                      onTouchStart={() => startLongPress('down')}
                      onTouchEnd={stopLongPress}
                      className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center hover:bg-white/20 transition-colors active:scale-90"
                    >
                      <Minus size={18} />
                    </button>
                    <input 
                      type="number"
                      inputMode="numeric"
                      value={targetScore}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (!isNaN(val)) setTargetScore(val);
                        else setTargetScore(0);
                      }}
                      onBlur={() => {
                        if (targetScore < 1) setTargetScore(10);
                      }}
                      className="text-2xl font-black text-casino-gold bg-transparent border-none outline-none w-full text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button 
                      onMouseDown={() => startLongPress('up')}
                      onMouseUp={stopLongPress}
                      onMouseLeave={stopLongPress}
                      onTouchStart={() => startLongPress('up')}
                      onTouchEnd={stopLongPress}
                      className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center hover:bg-white/20 transition-colors active:scale-90"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  {/* Rules Reminder */}
                  <button 
                    onClick={() => {
                      setShowPlayersModal(true);
                      setShowRulesEditor(true);
                      playSound(SOUNDS.slide);
                    }}
                    className="flex items-center justify-center gap-2 text-[10px] text-casino-gold/60 hover:text-casino-gold transition-colors mb-1"
                  >
                    <AlertCircle size={12} />
                    تذكر مراجعة قوانين اللعبة قبل البدء
                  </button>

                  <button 
                    onClick={startGame}
                    disabled={players.length === 0}
                    className="w-full bg-casino-green text-white font-black text-base py-3 rounded-xl shadow-[0_10px_30px_rgba(34,197,94,0.15)] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                  >
                    <Play fill="currentColor" size={16} />
                    ابدأ اللعبة الآن
                  </button>
                  
                  <button 
                    onClick={syncQuestions}
                    disabled={isSyncing}
                    className="w-full bg-white/5 border border-white/10 text-white/40 font-bold py-2.5 rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-[11px]"
                  >
                    <RotateCcw className={isSyncing ? 'animate-spin' : ''} size={16} />
                    {isSyncing ? 'جاري التحديث...' : `تحديث الأسئلة (AI) - متوفر ${allQuestions.length} سؤال`}
                  </button>

                  <button 
                    onClick={() => setShowResetConfirm('total')}
                    className="w-full mt-2 text-white/10 hover:text-red-500/40 transition-colors text-[9px] font-medium flex items-center justify-center gap-2"
                  >
                    <RotateCcw size={10} />
                    مسح كافة البيانات المخزنة
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {gameState === 'finished' && winner && (
            <motion.div
              key="finished"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-8"
            >
              <motion.div
                animate={{ 
                  scale: [1, 1.2, 1],
                  rotate: [0, 10, -10, 0]
                }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-32 h-32 md:w-48 md:h-48 bg-casino-gold rounded-full flex items-center justify-center shadow-[0_0_80px_rgba(255,215,0,0.6)]"
              >
                <Trophy size={64} className="text-casino-dark md:w-24 md:h-24" />
              </motion.div>
              
              <div className="space-y-4">
                <h2 className="text-4xl md:text-7xl font-black text-white italic uppercase tracking-tighter">
                  مبروك للفائز!
                </h2>
                <div className="text-5xl md:text-8xl font-black text-casino-gold drop-shadow-[0_0_30px_rgba(255,215,0,0.4)]">
                  {winner.name}
                </div>
                <p className="text-xl md:text-3xl text-white/60 font-medium italic">
                  لقد حقق {winner.score} نقطة وتصدر الكازينو
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
                <button
                  onClick={() => setShowResetConfirm('session')}
                  className="flex-1 px-8 py-4 bg-casino-gold text-casino-dark font-black text-xl rounded-2xl hover:scale-105 transition-transform active:scale-95 shadow-lg"
                >
                  جولة جديدة
                </button>
                <button
                  onClick={() => setGameState('landing')}
                  className="flex-1 px-8 py-4 bg-white/10 text-white font-bold text-xl rounded-2xl hover:bg-white/20 transition-all active:scale-95"
                >
                  الرئيسية
                </button>
              </div>
            </motion.div>
          )}

          {gameState === 'playing' && (
            <motion.div 
              key="playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col gap-6 relative"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Game Area */}
                <div className="lg:col-span-2 flex flex-col gap-4 md:gap-6">
                  {/* Round Info & Timer */}
                  <div className={`p-4 md:p-6 rounded-3xl ${currentCategory.color} shadow-xl relative overflow-hidden flex justify-between items-center`}>
                    <div className="relative z-10">
                      <span className="text-[8px] md:text-xs uppercase font-bold tracking-widest opacity-80">الجولة الحالية</span>
                      <h2 className="text-xl md:text-3xl font-black mb-0.5 md:mb-2">{currentCategory.name}</h2>
                      <p className="text-xs md:text-lg opacity-90">{currentCategory.description}</p>
                    </div>
                    
                    <div className="absolute top-0 right-0 p-4 md:p-8 opacity-10 transform translate-x-4 -translate-y-4">
                      <Settings size={60} className="md:w-[80px] md:h-[80px]" />
                    </div>
                  </div>

                {/* Question Area */}
                <div className="bg-white/5 border border-white/10 rounded-3xl p-4 md:p-8 flex-1 flex flex-col items-center justify-center text-center min-h-[200px] md:min-h-[400px] relative overflow-hidden">
                  {/* Progress Bar */}
                  <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
                    <motion.div 
                      initial={{ width: '100%' }}
                      animate={{ width: `${(timer / INITIAL_TIMER) * 100}%` }}
                      transition={{ duration: 1, ease: "linear" }}
                      className={`h-full ${timer <= 2 ? 'bg-red-500' : 'bg-casino-gold'}`}
                    />
                  </div>

                  {currentCategory.id === 'bus_complete' ? (
                    <div className="space-y-4 md:space-y-8 w-full">
                      <div className="space-y-1">
                        <span className="bg-white/10 px-2 py-0.5 rounded-full text-[8px] md:text-sm font-bold uppercase tracking-wider">تحدي الـ 5 كلمات</span>
                        <h3 className="text-lg md:text-2xl font-bold">اذكر 5 كلمات تبدأ بحرف:</h3>
                      </div>
                      
                      <div className="relative w-full flex justify-center items-center py-4 md:py-8">
                        <div className="text-5xl md:text-7xl font-black text-casino-gold drop-shadow-[0_0_30px_rgba(255,215,0,0.6)] animate-pulse">
                          ( حرف {selectedLetter || '?'} )
                        </div>
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1 z-20">
                          <div 
                            onClick={() => startTimer()}
                            className={`flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-black/60 border cursor-pointer hover:bg-black/60 transition-colors ${timer <= 2 ? 'border-red-500 text-red-500 animate-pulse' : 'border-white/20 text-casino-gold'}`}
                            title="إعادة تشغيل المؤقت"
                          >
                            <Clock size={18} />
                            <span className="text-lg md:text-2xl font-black">{timer}</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 md:pt-8 flex flex-col items-center gap-3">
                        <div className="flex justify-center gap-4 w-full">
                          <button 
                            onClick={prevQuestion}
                            className="bg-white/10 hover:bg-white/20 px-6 py-3 rounded-xl font-bold transition-colors flex items-center gap-2"
                          >
                            <ChevronRight size={18} />
                            السابق
                          </button>
                          
                          {timer === 0 || isTimerActive ? (
                            <div className="flex gap-4 flex-1">
                              <button 
                                onClick={() => {
                                  setShowScoringPopup(true);
                                  playSound(SOUNDS.slide);
                                }}
                                className="bg-casino-gold text-casino-dark px-6 py-3 rounded-xl font-bold hover:scale-105 transition-transform flex items-center gap-2 flex-1 justify-center"
                              >
                                <Plus size={18} />
                                احتساب النقاط
                              </button>
                              <button 
                                onClick={nextQuestion}
                                className="bg-white/10 hover:bg-white/20 px-6 py-3 rounded-xl font-bold transition-colors flex-1"
                              >
                                تجاوز السؤال
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => startTimer()}
                              className="bg-casino-gold text-casino-dark px-10 py-3 rounded-xl font-bold hover:scale-105 transition-transform flex items-center justify-center gap-2 flex-1"
                            >
                              ابدأ التحدي
                              <Play fill="currentColor" size={18} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : currentQuestion ? (
                    <div className="space-y-4 md:space-y-8 w-full">
                      <div className="space-y-2 md:space-y-4 relative">
                        {currentCategory.id === 'visuals' ? (
                          <div className="flex flex-col items-center gap-4 w-full">
                            <span className="bg-white/10 px-2 py-0.5 rounded-full text-[8px] md:text-sm font-bold uppercase tracking-wider">سؤال {currentQuestionIndex + 1}</span>
                            <h3 className="text-lg md:text-2xl font-bold">ماذا يمثل هذا الشعار / العلم؟</h3>
                            <div className="w-full max-w-[400px] h-[150px] md:h-[250px] bg-white/5 rounded-2xl overflow-hidden border border-white/10 flex items-center justify-center relative">
                              <img 
                                src={currentQuestion.content} 
                                alt="Visual Question" 
                                className="max-w-full max-h-full object-contain p-2"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2 md:space-y-4">
                            <span className="bg-white/10 px-2 py-0.5 rounded-full text-[8px] md:text-sm font-bold uppercase tracking-wider">سؤال {currentQuestionIndex + 1}</span>
                            <h3 className="text-xl md:text-4xl font-bold leading-tight px-2">
                              {currentQuestion.content}
                            </h3>
                          </div>
                        )}
                        <button 
                          onClick={() => setShowAnswer(!showAnswer)}
                          className="absolute -top-2 -left-2 p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors"
                          title={showAnswer ? 'إخفاء الإجابة' : 'إظهار الإجابة'}
                        >
                          <Eye size={16} className={showAnswer ? 'text-casino-gold' : 'text-white/40'} />
                        </button>
                      </div>

                      <div className="w-full relative flex justify-center items-center min-h-[80px] mb-4">
                        <AnimatePresence>
                          {showAnswer && (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="bg-casino-green/20 border border-casino-green/50 text-casino-green px-4 md:px-6 py-2 md:py-4 rounded-xl text-base md:text-2xl font-bold"
                            >
                              الإجابة: {currentQuestion.answer}
                            </motion.div>
                          )}
                        </AnimatePresence>
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1 z-20">
                          <div 
                            onClick={() => startTimer()}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 border cursor-pointer hover:bg-black/60 transition-colors ${timer <= 2 ? 'border-red-500 text-red-500 animate-pulse' : 'border-white/20 text-casino-gold'}`}
                            title="إعادة تشغيل المؤقت"
                          >
                            <Clock size={16} />
                            <span className="text-lg md:text-2xl font-black">{timer}</span>
                          </div>
                        </div>
                      </div>

                        <div className="flex flex-wrap justify-center gap-2 w-full">
                          <button 
                            onClick={prevQuestion}
                            className="bg-white/5 hover:bg-white/10 text-white/40 px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2 order-3 sm:order-1 text-xs md:text-base"
                          >
                            <ChevronRight size={16} />
                            السابق
                          </button>
                          
                          {timer === 0 || isTimerActive ? (
                            <div className="flex flex-wrap justify-center gap-3 w-full flex-1">
                              <button 
                                onClick={() => {
                                  setShowScoringPopup(true);
                                  playSound(SOUNDS.slide);
                                }}
                                className="bg-casino-gold text-casino-dark px-8 py-3 rounded-xl font-bold hover:scale-105 transition-transform flex items-center gap-2 flex-1 justify-center"
                              >
                                <Plus size={18} />
                                احتساب النقاط
                              </button>
                              <button 
                                onClick={nextQuestion}
                                className="bg-white/10 hover:bg-white/20 px-8 py-3 rounded-xl font-bold transition-colors flex-1"
                              >
                                تجاوز السؤال
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => startTimer()}
                              className="bg-casino-gold text-casino-dark px-8 py-3 rounded-xl font-bold hover:scale-105 transition-transform flex items-center justify-center gap-2 text-sm md:text-base order-1 sm:order-3 flex-1"
                            >
                              ابدأ الوقت
                              <Clock size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                    <div className="text-xl md:text-2xl font-bold opacity-50 italic">انتهت أسئلة هذه الفئة</div>
                  )}
                </div>
              </div>

              {/* Mini Scoreboard (Top 3) */}
              <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 z-40 flex items-center gap-4 lg:hidden">
                {sortedPlayers.slice(0, 3).map((player, i) => (
                  <div key={player.id} className="flex items-center gap-2">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold ${i === 0 ? 'bg-casino-gold text-casino-dark' : 'bg-white/10'}`}>
                      {i + 1}
                    </span>
                    <span className="text-xs font-bold truncate max-w-[60px]">{player.name}</span>
                    <span className="text-xs font-black text-casino-gold">{player.score}</span>
                  </div>
                ))}
              </div>

              {/* Scoring Popup Trigger Button */}
              <button
                onClick={() => {
                  setShowScoringPopup(true);
                  playSound(SOUNDS.slide);
                }}
                className="fixed left-0 top-[80%] -translate-y-1/2 bg-casino-gold text-casino-dark p-3 rounded-r-2xl shadow-[5px_0_20px_rgba(255,215,0,0.3)] hover:pr-6 transition-all z-40 flex flex-col items-center gap-2"
              >
                <Plus size={24} />
                <span className="writing-vertical font-bold text-xs uppercase tracking-widest">احتساب النقاط</span>
              </button>

              {/* Right Column: Scoreboard */}
              <div className={`
                ${showScoreboardMobile ? 'fixed inset-0 z-50 bg-casino-dark p-4 flex' : 'hidden'} 
                lg:relative lg:flex lg:inset-auto lg:z-auto lg:p-0 lg:bg-transparent
                flex-col gap-6
              `}>
                <div className="bg-white/5 border border-white/10 rounded-3xl p-5 md:p-6 flex flex-col h-full w-full">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg md:text-xl font-bold flex items-center gap-2">
                      <Users className="text-casino-gold" size={20} />
                      لوحة النقاط
                    </h3>
                    <button 
                      onClick={() => {
                        setShowScoreboardMobile(false);
                        playSound(SOUNDS.slide);
                      }}
                      className="lg:hidden p-2 hover:bg-white/10 rounded-full"
                    >
                      <X size={24} />
                    </button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                    {sortedPlayers.map((player, index) => (
                      <div 
                        key={player.id}
                        className="bg-white/5 border border-white/5 p-3 md:p-4 rounded-2xl flex flex-col gap-2 md:gap-3 relative overflow-hidden"
                      >
                        {/* Visual Feedback Flash */}
                        <AnimatePresence>
                          {player.lastChange !== undefined && (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.5 }}
                              animate={{ opacity: 1, scale: 1.2 }}
                              exit={{ opacity: 0, y: -20 }}
                              className={`absolute inset-0 flex items-center justify-center font-black text-4xl pointer-events-none z-20 ${player.lastChange > 0 ? 'text-green-500' : 'text-red-500'}`}
                            >
                              {player.lastChange > 0 ? `+${player.lastChange}` : player.lastChange}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${index === 0 ? 'bg-casino-gold text-casino-dark' : 'bg-white/10'}`}>
                              {index + 1}
                            </span>
                            <div className="flex flex-col">
                              <span className="font-bold truncate text-sm md:text-base">{player.name}</span>
                              <button 
                                onClick={() => {
                                  setSelectedPlayerHistory(player);
                                  playSound(SOUNDS.slide);
                                }}
                                className="text-[8px] md:text-[10px] text-white/30 hover:text-casino-gold transition-colors flex items-center gap-1"
                              >
                                <HistoryIcon size={10} />
                                السجل ({player.history?.length || 0})
                              </button>
                            </div>
                          </div>
                          <span className="text-xl md:text-2xl font-black text-casino-gold tabular-nums">{player.score}</span>
                        </div>

                        {/* Judge Controls */}
                        <div className="grid grid-cols-4 gap-1 md:gap-2">
                          <button 
                            onClick={() => updateScore(player.id, 1, 'إجابة صحيحة')}
                            className="bg-green-600/20 text-green-500 p-1.5 md:p-2 rounded-lg hover:bg-green-600/40 transition-colors flex flex-col items-center gap-0.5"
                          >
                            <Plus size={14} />
                            <span className="text-[8px] md:text-[10px] font-bold">+1</span>
                          </button>
                          <button 
                            onClick={() => updateScore(player.id, 2, 'إجابة مميزة')}
                            className="bg-green-600/20 text-green-500 p-1.5 md:p-2 rounded-lg hover:bg-green-600/40 transition-colors flex flex-col items-center gap-0.5"
                          >
                            <Plus size={14} />
                            <span className="text-[8px] md:text-[10px] font-bold">+2</span>
                          </button>
                          <button 
                            onClick={() => updateScore(player.id, -1, 'إجابة خاطئة')}
                            className="bg-red-600/20 text-red-500 p-1.5 md:p-2 rounded-lg hover:bg-red-600/40 transition-colors flex flex-col items-center gap-0.5"
                          >
                            <Minus size={14} />
                            <span className="text-[8px] md:text-[10px] font-bold">-1</span>
                          </button>
                          
                          <div className="col-span-1 flex flex-col gap-1">
                            <button 
                              onClick={() => updateScore(player.id, -1, 'كارت أصفر')}
                              className="bg-yellow-400 h-1/2 rounded-md hover:brightness-110 transition-all"
                            />
                            <button 
                              onClick={() => updateScore(player.id, -3, 'كارت أحمر')}
                              className="bg-red-600 h-1/2 rounded-md hover:brightness-110 transition-all"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
          )}

          {gameState === 'finished' && (
            <motion.div 
              key="finished"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white/5 border border-white/10 rounded-3xl p-4 md:p-10 text-center space-y-4 md:space-y-8"
            >
              <div className="flex justify-center">
                <div className="relative">
                  <Trophy size={60} className="text-casino-gold animate-bounce md:w-[120px] md:h-[120px]" />
                  <div className="absolute inset-0 blur-3xl bg-casino-gold/20 -z-10"></div>
                </div>
              </div>
              
              <div className="space-y-1">
                <h2 className="text-2xl md:text-5xl font-black italic uppercase text-casino-gold">انتهت اللعبة!</h2>
                <p className="text-sm md:text-xl opacity-60">الفائز هو:</p>
                <div className="text-3xl md:text-6xl font-black text-white">
                  {sortedPlayers[0]?.name}
                </div>
                <div className="text-lg md:text-2xl font-bold opacity-80">
                  بمجموع {sortedPlayers[0]?.score} نقطة
                </div>
              </div>

              <div className="max-w-md mx-auto bg-white/5 rounded-2xl p-3 md:p-6">
                <h3 className="text-sm md:text-lg font-bold mb-2 border-b border-white/10 pb-1">الترتيب النهائي</h3>
                <div className="space-y-1 text-xs md:text-base">
                  {sortedPlayers.map((p, i) => (
                    <div key={p.id} className="flex justify-between items-center">
                      <span>{i + 1}. {p.name}</span>
                      <span className="font-bold">{p.score}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button 
                onClick={() => setShowResetConfirm('session')}
                className="w-full sm:w-auto bg-casino-gold text-casino-dark font-black px-8 py-3 rounded-xl text-base md:text-xl hover:scale-105 transition-transform"
              >
                لعبة جديدة
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Players Modal */}
      {/* Rules Reminder Modal */}
      <AnimatePresence>
        {showRulesReminder && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRulesReminder(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100]"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-sm bg-casino-dark border border-casino-gold/20 z-[110] shadow-2xl rounded-[2.5rem] p-8 text-center overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-casino-gold to-transparent opacity-50" />
              
              <div className="w-20 h-20 bg-casino-gold/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-casino-gold/20">
                <Scroll size={40} className="text-casino-gold animate-bounce" />
              </div>
              
              <h3 className="text-2xl font-black text-white mb-2 italic">تذكير بالقوانين</h3>
              <p className="text-white/60 text-sm mb-6 leading-relaxed">
                يرجى التأكد من مراجعة قوانين الجلسة قبل البدء لضمان تجربة لعب عادلة وممتعة للجميع.
              </p>
              
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-4 mb-8">
                <div className="flex items-center justify-center gap-2 text-yellow-500 mb-1">
                  <AlertCircle size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider">تنبيه هام</span>
                </div>
                <p className="text-yellow-500/80 text-[11px] leading-tight">
                  يمكنك الوصول لتعديل القوانين في أي وقت من خلال أيقونة <span className="font-bold underline">المخطوطة</span> في قائمة اللاعبين.
                </p>
              </div>
              
              <button 
                onClick={() => {
                  setShowRulesReminder(false);
                  playSound(SOUNDS.slide);
                }}
                className="w-full bg-casino-gold text-casino-dark font-black py-4 rounded-2xl shadow-lg shadow-casino-gold/20 hover:scale-105 active:scale-95 transition-all"
              >
                فهمت ذلك
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Game Rules Display Modal (Quest Cards Style) */}
      <AnimatePresence>
        {showRulesDisplay && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRulesDisplay(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100]"
            />
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              className="fixed inset-x-0 bottom-0 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 w-full max-w-lg bg-casino-dark border-t md:border border-white/10 rounded-t-[2.5rem] md:rounded-[2.5rem] z-[110] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="p-8 text-center relative">
                <button 
                  onClick={() => {
                    setShowRulesDisplay(false);
                    playSound(SOUNDS.slide);
                  }}
                  className="absolute top-6 left-6 p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
                
                <div className="w-20 h-20 bg-casino-gold/10 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-casino-gold/20">
                  <span className="text-4xl">🎰</span>
                </div>
                
                <h3 className="text-3xl font-black text-casino-gold italic uppercase tracking-tighter mb-2">
                  دليل الكازينو والقواعد
                </h3>
                <p className="text-white/40 text-sm font-medium">
                  كل ما تحتاجه لتصبح ملك الكازينو وتكتسح المنافسة!
                </p>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-5 transform translate-x-2 -translate-y-2">
                    <span className="text-6xl">📜</span>
                  </div>
                  
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-casino-gold/20 rounded-2xl flex items-center justify-center text-casino-gold shadow-lg shadow-casino-gold/10">
                      <Scroll size={24} />
                    </div>
                    <h4 className="text-2xl font-black text-casino-gold italic">قوانين الطاولة</h4>
                  </div>

                  <div className="space-y-4">
                    {gameRules.map((rule, i) => (
                      <motion.div 
                        key={i}
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.1 + i * 0.05 }}
                        className="flex gap-4 items-start bg-black/40 p-5 rounded-2xl border border-white/5 hover:border-casino-gold/30 transition-colors group/rule"
                      >
                        <span className="w-8 h-8 rounded-full bg-casino-gold/10 text-casino-gold flex items-center justify-center font-black shrink-0 text-sm border border-casino-gold/20 group-hover/rule:bg-casino-gold group-hover/rule:text-casino-dark transition-all">
                          {i + 1}
                        </span>
                        <p className="text-white/90 leading-relaxed text-right flex-1 font-bold text-sm md:text-base">
                          {rule}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-6 bg-white/5 border-t border-white/5">
                <button 
                  onClick={() => {
                    setShowRulesDisplay(false);
                    playSound(SOUNDS.slide);
                  }}
                  className="w-full bg-casino-gold text-casino-dark font-black py-5 rounded-2xl text-xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_30px_rgba(255,215,0,0.3)]"
                >
                  فهمت.. افتحوا الطاولة! 🚀
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPlayersModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPlayersModal(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70]"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95%] max-w-2xl bg-casino-dark border border-white/10 z-[80] shadow-2xl rounded-3xl flex flex-col overflow-hidden"
            >
              <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      setShowPlayersModal(false);
                      setShowLogs(true);
                      playSound(SOUNDS.slide);
                    }}
                    className="p-2 hover:bg-white/10 rounded-xl transition-colors text-casino-gold"
                    title="سجل اللعبة"
                  >
                    <History size={20} />
                  </button>
                  <button 
                    onClick={() => {
                      setShowRulesEditor(!showRulesEditor);
                      playSound(SOUNDS.slide);
                    }}
                    className={`p-2 rounded-xl transition-all ${showRulesEditor ? 'bg-casino-gold text-casino-dark' : 'hover:bg-white/10 text-casino-gold'}`}
                    title="قوانين اللعبة"
                  >
                    <Scroll size={20} />
                  </button>
                </div>
                <h3 className="text-lg font-black text-casino-gold italic flex items-center gap-2">
                  <Users size={20} />
                  اللاعبين
                </h3>
                <button 
                  onClick={() => {
                    setShowPlayersModal(false);
                    playSound(SOUNDS.slide);
                  }}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                {showRulesEditor ? (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center justify-between mb-4 bg-white/5 p-3 rounded-2xl border border-white/5">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-casino-gold/20 flex items-center justify-center text-casino-gold">
                          <Scroll size={18} />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white">قوانين اللعبة</h4>
                          <p className="text-[10px] text-white/40">تعديل القواعد المنظمة للجلسة</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setGameRules([...gameRules, ''])}
                        className="bg-casino-gold text-casino-dark p-1.5 rounded-lg hover:scale-110 transition-transform"
                        title="إضافة قانون"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    
                    <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                      {gameRules.map((rule, i) => (
                        <div key={i} className="group relative">
                          <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-1 h-8 bg-casino-gold/30 rounded-full group-focus-within:bg-casino-gold transition-colors" />
                          <div className="flex gap-2 items-center bg-white/5 border border-white/10 rounded-xl p-1 focus-within:border-casino-gold/30 transition-all">
                            <span className="w-6 text-center text-[10px] font-bold text-casino-gold opacity-50">{i + 1}</span>
                            <textarea 
                              value={rule}
                              rows={2}
                              onChange={(e) => {
                                const newRules = [...gameRules];
                                newRules[i] = e.target.value;
                                setGameRules(newRules);
                              }}
                              className="flex-1 bg-transparent px-3 py-3 text-sm focus:outline-none resize-none custom-scrollbar leading-relaxed min-h-[80px]"
                              placeholder="اكتب القانون هنا..."
                            />
                            <button 
                              onClick={() => setGameRules(gameRules.filter((_, idx) => idx !== i))}
                              className="p-2 text-white/10 hover:text-red-500 transition-colors"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button 
                      onClick={() => setShowRulesEditor(false)}
                      className="w-full bg-casino-gold text-casino-dark font-bold py-2 rounded-xl mt-4"
                    >
                      حفظ القوانين
                    </button>
                  </div>
                ) : showDetailedHistory ? (
                  <div className="space-y-4 animate-in fade-in slide-in-from-right-2 duration-300">
                    <div className="flex items-center justify-between mb-2">
                      <button 
                        onClick={() => setShowDetailedHistory(null)}
                        className="text-xs text-white/40 hover:text-white flex items-center gap-1 transition-colors"
                      >
                        <ChevronRight size={14} />
                        رجوع للقائمة
                      </button>
                      <h4 className="text-sm font-bold text-casino-gold">سجل {players.find(p => p.id === showDetailedHistory)?.name}</h4>
                    </div>
                    <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
                      {players.find(p => p.id === showDetailedHistory)?.history?.length ? (
                        players.find(p => p.id === showDetailedHistory)?.history.map((item, i) => (
                          <div 
                            key={i}
                            className={`p-3 rounded-xl border ${item.isCorrect ? 'bg-casino-green/10 border-casino-green/20' : 'bg-red-500/10 border-red-500/20'}`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <p className={`text-sm font-medium ${item.isCorrect ? 'text-casino-green' : 'text-red-400'}`}>
                                {item.content}
                              </p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-10 text-center opacity-20 italic text-sm">لا يوجد سجل لهذا اللاعب بعد</div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {alphabeticalPlayers.map((player, index) => (
                      <div 
                        key={player.id}
                        className="bg-white/5 border border-white/5 p-3 rounded-2xl flex flex-col gap-1"
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-3">
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold ${index === 0 ? 'bg-casino-gold text-casino-dark' : 'bg-white/10'}`}>
                              {index + 1}
                            </span>
                            <span className="font-bold text-sm">{player.name}</span>
                          </div>
                          <span className="text-lg font-black text-casino-gold">{player.score}</span>
                        </div>
                        
                        <button 
                          onClick={() => {
                            setShowDetailedHistory(player.id);
                            playSound(SOUNDS.slide);
                          }}
                          className="text-[10px] text-white/20 hover:text-white/40 transition-colors text-right w-full"
                        >
                          عرض السجل
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Scoring Popup Sidebar */}
      <AnimatePresence>
        {showScoringPopup && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowScoringPopup(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70]"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95%] max-w-2xl max-h-[90vh] bg-casino-dark border border-white/10 z-[80] shadow-2xl rounded-3xl flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-4 md:p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                <h3 className="text-xl font-black text-casino-gold italic flex items-center gap-2">
                  <Trophy size={20} />
                  احتساب النقاط
                </h3>
                <button 
                  onClick={() => {
                    setShowScoringPopup(false);
                    playSound(SOUNDS.slide);
                  }}
                  className="p-1.5 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Content (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
                {/* Search Bar */}
                <div className="relative mb-6">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-white/20" size={18} />
                  <input 
                    type="text"
                    placeholder="ابحث عن لاعب..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pr-10 pl-4 text-sm focus:outline-none focus:border-casino-gold/50 transition-colors"
                  />
                </div>

                <div className={`grid gap-3 ${players.length > 6 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                  {playersByAnswers
                    .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((player, index) => (
                    <div 
                      key={player.id}
                      className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-4 relative overflow-hidden group"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-casino-gold text-casino-dark flex items-center justify-center font-black text-sm shadow-[0_0_10px_rgba(255,215,0,0.3)]">
                            {index + 1}
                          </span>
                          <div>
                            <p className="font-bold text-lg leading-none mb-1">{player.name}</p>
                            <button 
                              onClick={() => {
                                setSelectedPlayerHistory(player);
                                playSound(SOUNDS.slide);
                              }}
                              className="flex items-center gap-1 text-[10px] text-white/30 hover:text-casino-gold transition-colors"
                            >
                              <HistoryIcon size={12} />
                              عرض السجل ({player.history?.length || 0})
                            </button>
                          </div>
                        </div>
                        <div className="text-3xl font-black text-casino-gold tabular-nums">
                          {player.score}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <button 
                          onClick={() => updateScore(player.id, 1, 'إجابة صحيحة')}
                          className="bg-green-600/20 text-green-500 p-3 rounded-xl hover:bg-green-600/40 transition-all flex flex-col items-center justify-center gap-1 active:scale-95 border border-green-600/20"
                        >
                          <Plus size={24} />
                          <span className="text-xs font-black">+1</span>
                        </button>
                        
                        <button 
                          onClick={() => updateScore(player.id, -1, 'إجابة خاطئة')}
                          className="bg-red-600/20 text-red-500 p-3 rounded-xl hover:bg-red-600/40 transition-all flex flex-col items-center justify-center gap-1 active:scale-95 border border-red-600/20"
                        >
                          <Minus size={24} />
                          <span className="text-xs font-black">-1</span>
                        </button>

                        <div className="flex flex-col gap-2">
                          <button 
                            onClick={() => updateScore(player.id, -1, 'كارت أصفر')}
                            className="flex-1 bg-yellow-400 rounded-lg hover:brightness-110 transition-all shadow-[0_4px_0_rgb(202,138,4)] active:translate-y-1 active:shadow-none flex items-center justify-center"
                            title="كارت أصفر (-1)"
                          >
                            <div className="w-4 h-6 bg-yellow-500/20 rounded-sm border border-black/10"></div>
                          </button>
                          <button 
                            onClick={() => updateScore(player.id, -3, 'كارت أحمر')}
                            className="flex-1 bg-red-600 rounded-lg hover:brightness-110 transition-all shadow-[0_4px_0_rgb(153,27,27)] active:translate-y-1 active:shadow-none flex items-center justify-center"
                            title="كارت أحمر (-3)"
                          >
                            <div className="w-4 h-6 bg-red-900/20 rounded-sm border border-white/10"></div>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {players.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                  <div className="text-center py-20 opacity-20 italic">لا يوجد لاعبين بهذا الاسم</div>
                )}
              </div>

              {/* Modal Footer (Sticky) */}
              <div className="p-4 md:p-6 border-t border-white/5 bg-white/5 flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={() => {
                    nextQuestion();
                    setShowScoringPopup(false);
                  }}
                  className="flex-1 bg-casino-gold text-casino-dark font-black py-4 rounded-2xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,215,0,0.2)]"
                >
                  السؤال التالي
                  <ChevronLeft size={20} />
                </button>
                <button 
                  onClick={() => {
                    setShowScoringPopup(false);
                    playSound(SOUNDS.slide);
                  }}
                  className="flex-1 bg-white/10 hover:bg-white/20 font-bold py-4 rounded-2xl transition-all"
                >
                  إغلاق
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Player History Sub-Modal */}
      <AnimatePresence>
        {selectedPlayerHistory && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setSelectedPlayerHistory(null);
                playSound(SOUNDS.slide);
              }}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[90]"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-casino-dark border border-white/10 rounded-3xl p-6 z-[100] shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h4 className="text-lg font-bold flex items-center gap-2">
                  <HistoryIcon className="text-casino-gold" size={20} />
                  سجل إجابات {selectedPlayerHistory.name}
                </h4>
                <button 
                  onClick={() => {
                    setSelectedPlayerHistory(null);
                    playSound(SOUNDS.slide);
                  }}
                  className="p-1 hover:bg-white/10 rounded-full"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {selectedPlayerHistory.history && selectedPlayerHistory.history.length > 0 ? (
                  [...selectedPlayerHistory.history].reverse().map((item, i) => (
                    <div key={i} className={`bg-white/5 p-3 rounded-xl border border-white/5 text-sm flex items-start justify-between gap-3 ${item.points && item.points > 0 ? 'border-green-500/30' : item.points && item.points < 0 ? 'border-red-500/30' : ''}`}>
                      <div className="flex gap-3">
                        <span className="text-white/20 font-bold mt-0.5">{selectedPlayerHistory.history.length - i}.</span>
                        <div>
                          <p className="opacity-90 font-medium">{item.content}</p>
                          <span className="text-[10px] opacity-40">{new Date(item.timestamp).toLocaleTimeString('ar-EG')}</span>
                        </div>
                      </div>
                      <div className={`font-black text-base tabular-nums ${item.points && item.points > 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {item.points && item.points > 0 ? `+${item.points}` : item.points}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 opacity-30 italic">لا يوجد سجل مسجل بعد</div>
                )}
              </div>

              <button 
                onClick={() => {
                  setSelectedPlayerHistory(null);
                  playSound(SOUNDS.slide);
                }}
                className="w-full mt-6 bg-white/5 hover:bg-white/10 py-3 rounded-xl font-bold transition-colors"
              >
                إغلاق
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Logs Sidebar */}
      <AnimatePresence>
        {showLogs && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed inset-y-0 right-0 w-full max-w-xs bg-casino-dark border-l border-white/10 z-[60] p-6 shadow-2xl"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <History size={20} />
                سجل اللعبة
              </h3>
              <button 
                onClick={() => {
                  setShowLogs(false);
                  playSound(SOUNDS.slide);
                }}
              >
                <X />
              </button>
            </div>
            <div className="space-y-3 overflow-y-auto h-[calc(100vh-120px)] pr-2 custom-scrollbar">
              {gameLogs.map(log => (
                <div key={log.id} className={`text-sm bg-white/5 p-3 rounded-xl border border-white/5 ${log.message.includes('فوز') ? 'border-green-500/20' : log.message.includes('خسارة') ? 'border-red-500/20' : ''}`}>
                  <div className="opacity-40 text-[10px] mb-1">
                    {new Date(log.timestamp).toLocaleTimeString('ar-EG')}
                  </div>
                  <span className={log.message.includes('فوز') ? 'text-green-400' : log.message.includes('خسارة') ? 'text-red-400' : ''}>
                    {log.message}
                  </span>
                </div>
              ))}
              {gameLogs.length === 0 && <div className="text-center opacity-30 mt-10 italic">لا يوجد سجل حالياً</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer / Designed By Pill */}
      {gameState === 'landing' && (
        <footer className="mt-auto py-6 flex justify-center w-full px-4">
          <motion.a 
            href="https://www.instagram.com/ayham.alyosofi/" 
            target="_blank" 
            rel="noopener noreferrer"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 md:px-6 md:py-2.5 rounded-full flex items-center gap-3 md:gap-5 hover:bg-white/20 transition-all group shadow-2xl hover:scale-105 active:scale-95"
          >
            <div className="relative flex items-center">
              <Camera size={14} className="text-white/50" />
              <div className="absolute -top-0.5 -right-0.5 w-1 h-1 bg-casino-gold rounded-full blur-[0.5px]" />
            </div>
            <span className="text-[9px] md:text-[11px] tracking-wider text-white/70 uppercase">
              DESIGNED BY <span className="font-black text-white">AYHAM ALYOSOFI</span>
            </span>
            <div className="w-6 h-6 md:w-7 md:h-7 bg-white/10 rounded-full flex items-center justify-center">
              <Code size={12} className="text-white" />
            </div>
          </motion.a>
        </footer>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 215, 0, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 215, 0, 0.5);
        }
        .writing-vertical {
          writing-mode: vertical-rl;
          text-orientation: mixed;
        }
      `}</style>
    </div>
  );
}
