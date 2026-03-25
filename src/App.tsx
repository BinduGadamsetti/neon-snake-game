import { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Trophy, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const SPEED = 150;

const TRACKS = [
  {
    title: "Neon Dreams",
    artist: "Cyber-Link",
    url: "https://cdn.pixabay.com/audio/2022/01/21/audio_31718350dc.mp3",
    color: "text-cyan-400"
  },
  {
    title: "Digital Pulse",
    artist: "Synth-Grid",
    url: "https://cdn.pixabay.com/audio/2022/03/10/audio_c8c8a7348a.mp3",
    color: "text-purple-400"
  },
  {
    title: "Glitch Protocol",
    artist: "Void-Runner",
    url: "https://cdn.pixabay.com/audio/2021/11/23/audio_0c9832453d.mp3",
    color: "text-pink-400"
  }
];

// --- Custom Hook: useInterval ---
function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay !== null) {
      const id = setInterval(() => savedCallback.current(), delay);
      return () => clearInterval(id);
    }
  }, [delay]);
}

export default function App() {
  // --- Snake Game State ---
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);

  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- Game Logic ---
  const generateFood = useCallback(() => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Ensure food doesn't spawn on snake
      const onSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    setFood(newFood);
  }, [snake]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setIsGameOver(false);
    setScore(0);
    setIsPaused(false);
    generateFood();
  };

  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    const newHead = {
      x: (snake[0].x + direction.x + GRID_SIZE) % GRID_SIZE,
      y: (snake[0].y + direction.y + GRID_SIZE) % GRID_SIZE,
    };

    // Check collision with self
    if (snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
      setIsGameOver(true);
      if (score > highScore) setHighScore(score);
      return;
    }

    const newSnake = [newHead, ...snake];

    // Check if food eaten
    if (newHead.x === food.x && newHead.y === food.y) {
      setScore(s => s + 10);
      generateFood();
    } else {
      newSnake.pop();
    }

    setSnake(newSnake);
  }, [snake, direction, food, isGameOver, isPaused, score, highScore, generateFood]);

  useInterval(moveSnake, isPaused || isGameOver ? null : SPEED);

  // --- Controls ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          if (direction.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
          if (direction.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
          if (direction.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
          if (direction.x === 0) setDirection({ x: 1, y: 0 });
          break;
        case ' ':
          setIsPaused(p => !p);
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  // --- Music Logic ---
  const togglePlay = async () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error("Playback failed:", errorMessage);
        setIsPlaying(false);
      }
    }
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    if (!isPlaying) setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    if (!isPlaying) setIsPlaying(true);
  };

  useEffect(() => {
    const playAudio = async () => {
      if (!audioRef.current) return;
      
      if (isPlaying) {
        try {
          // Ensure the source is loaded before playing
          // The browser automatically loads when src changes, but play() returns a promise we must handle
          await audioRef.current.play();
        } catch (err) {
          // Log but don't necessarily stop if it's just an interruption
          if (err instanceof Error) {
            if (err.name !== 'AbortError') {
              console.error("Audio playback error:", err.message);
            }
          } else {
            console.error("Audio playback error:", String(err));
          }
        }
      } else {
        audioRef.current.pause();
      }
    };

    playAudio();
  }, [currentTrackIndex, isPlaying]);

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-4 font-sans selection:bg-cyan-500/30">
      {/* Background Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full" />
      </div>

      <header className="mb-8 text-center relative z-10">
        <motion.h1 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-5xl font-black tracking-tighter uppercase italic text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]"
        >
          Neon Snake & Beats
        </motion.h1>
        <p className="text-zinc-500 text-sm mt-2 tracking-widest uppercase font-mono">Cybernetic Arcade Experience</p>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-8 items-start max-w-7xl w-full relative z-10">
        
        {/* Left Panel: Stats */}
        <div className="flex flex-col gap-4 order-2 lg:order-1">
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl backdrop-blur-xl shadow-2xl"
          >
            <div className="flex items-center gap-3 mb-2 text-cyan-400">
              <Trophy size={20} />
              <span className="text-xs font-bold uppercase tracking-widest">Scoreboard</span>
            </div>
            <div className="flex justify-between items-end">
              <div>
                <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Current</p>
                <p className="text-6xl font-digital font-extrabold text-white animate-glitch">{score}</p>
              </div>
              <div className="text-right">
                <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Best</p>
                <p className="text-3xl font-digital font-bold text-zinc-400">{highScore}</p>
              </div>
            </div>
          </motion.div>

          <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl backdrop-blur-xl">
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-4">Instructions</h3>
            <ul className="space-y-2 text-sm text-zinc-400 font-medium">
              <li className="flex justify-between"><span>Move</span> <span className="text-zinc-200">Arrows</span></li>
              <li className="flex justify-between"><span>Pause</span> <span className="text-zinc-200">Space</span></li>
              <li className="flex justify-between"><span>Eat</span> <span className="text-pink-500">Neon Orbs</span></li>
            </ul>
          </div>
        </div>

        {/* Center: Snake Game */}
        <div className="flex flex-col items-center order-1 lg:order-2">
          <div className="relative p-1 rounded-xl bg-gradient-to-br from-cyan-500 via-purple-500 to-pink-500 shadow-[0_0_50px_-12px_rgba(168,85,247,0.5)]">
            <div 
              className="bg-zinc-950 rounded-lg overflow-hidden relative"
              style={{ 
                width: 'min(80vw, 400px)', 
                height: 'min(80vw, 400px)',
                display: 'grid',
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
              }}
            >
              {/* Grid Lines */}
              <div className="absolute inset-0 grid grid-cols-[repeat(20,1fr)] grid-rows-[repeat(20,1fr)] opacity-5 pointer-events-none">
                {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => (
                  <div key={i} className="border-[0.5px] border-zinc-100" />
                ))}
              </div>

              {/* Snake */}
              {snake.map((segment, i) => (
                <motion.div
                  key={`${segment.x}-${segment.y}-${i}`}
                  initial={false}
                  animate={{ 
                    scale: i === 0 ? 1.1 : 0.9,
                    backgroundColor: i === 0 ? '#22d3ee' : '#0891b2'
                  }}
                  className="rounded-sm shadow-[0_0_10px_rgba(34,211,238,0.4)]"
                  style={{
                    gridColumnStart: segment.x + 1,
                    gridRowStart: segment.y + 1,
                  }}
                />
              ))}

              {/* Food */}
              <motion.div
                animate={{ 
                  scale: [1, 1.2, 1],
                  boxShadow: ['0 0 10px #ec4899', '0 0 20px #ec4899', '0 0 10px #ec4899']
                }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="bg-pink-500 rounded-full"
                style={{
                  gridColumnStart: food.x + 1,
                  gridRowStart: food.y + 1,
                }}
              />

              {/* Game Over Overlay */}
              <AnimatePresence>
                {(isGameOver || isPaused) && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm flex flex-col items-center justify-center z-20"
                  >
                    {isGameOver ? (
                      <>
                        <h2 className="text-4xl font-black text-pink-500 mb-4 italic uppercase tracking-tighter">System Failure</h2>
                        <p className="text-zinc-400 mb-6 font-mono">Final Score: {score}</p>
                        <button 
                          onClick={resetGame}
                          className="flex items-center gap-2 bg-white text-zinc-950 px-6 py-3 rounded-full font-bold hover:bg-cyan-400 transition-colors"
                        >
                          <RotateCcw size={18} /> Reboot
                        </button>
                      </>
                    ) : (
                      <>
                        <h2 className="text-4xl font-black text-cyan-400 mb-4 italic uppercase tracking-tighter">Paused</h2>
                        <button 
                          onClick={() => setIsPaused(false)}
                          className="flex items-center gap-2 bg-white text-zinc-950 px-6 py-3 rounded-full font-bold hover:bg-cyan-400 transition-colors"
                        >
                          <Play size={18} /> Resume
                        </button>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          
          <div className="mt-6 flex gap-4">
            {!isGameOver && isPaused && (
              <button onClick={resetGame} className="text-zinc-500 hover:text-white transition-colors flex items-center gap-2 text-xs uppercase font-bold tracking-widest">
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>
        </div>

        {/* Right Panel: Music Player */}
        <div className="flex flex-col gap-4 order-3">
          <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl backdrop-blur-xl shadow-2xl flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-6">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Now Playing</span>
              <Volume2 size={14} className="text-zinc-500" />
            </div>

            <div className="relative w-32 h-32 mb-6">
              <motion.div 
                animate={{ rotate: isPlaying ? 360 : 0 }}
                transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                className={`w-full h-full rounded-full border-2 border-dashed ${currentTrack.color} flex items-center justify-center p-2`}
              >
                <div className="w-full h-full rounded-full bg-zinc-800 flex items-center justify-center overflow-hidden">
                   <div className={`w-8 h-8 rounded-full border-4 border-zinc-900 ${currentTrack.color.replace('text', 'bg')}`} />
                </div>
              </motion.div>
              {isPlaying && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  {[...Array(3)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
                      transition={{ repeat: Infinity, duration: 2, delay: i * 0.6 }}
                      className={`absolute w-full h-full rounded-full border ${currentTrack.color.replace('text', 'border')}`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="text-center mb-8">
              <h3 className={`text-xl font-bold tracking-tight ${currentTrack.color}`}>{currentTrack.title}</h3>
              <p className="text-zinc-500 text-xs font-medium">{currentTrack.artist}</p>
            </div>

            <div className="flex items-center gap-6">
              <button onClick={prevTrack} className="text-zinc-400 hover:text-white transition-colors">
                <SkipBack size={24} fill="currentColor" />
              </button>
              <button 
                onClick={togglePlay}
                className="w-14 h-14 rounded-full bg-white text-zinc-950 flex items-center justify-center hover:scale-110 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)]"
              >
                {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
              </button>
              <button onClick={nextTrack} className="text-zinc-400 hover:text-white transition-colors">
                <SkipForward size={24} fill="currentColor" />
              </button>
            </div>

            <audio 
              ref={audioRef}
              src={currentTrack.url}
              onEnded={nextTrack}
              onError={(e) => {
                const target = e.currentTarget as HTMLAudioElement;
                const error = target.error;
                console.error("Audio source error:", error ? error.message : "Unknown error");
                setIsPlaying(false);
              }}
              preload="auto"
              crossOrigin="anonymous"
            />
          </div>

          <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-2xl backdrop-blur-xl">
             <div className="flex flex-col gap-2">
                {TRACKS.map((track, i) => (
                  <button 
                    key={i}
                    onClick={() => {
                      setCurrentTrackIndex(i);
                      setIsPlaying(true);
                    }}
                    className={`flex items-center justify-between p-2 rounded-lg transition-colors ${currentTrackIndex === i ? 'bg-zinc-800' : 'hover:bg-zinc-800/50'}`}
                  >
                    <div className="flex flex-col items-start">
                      <span className={`text-[10px] font-bold ${currentTrackIndex === i ? track.color : 'text-zinc-400'}`}>{track.title}</span>
                      <span className="text-[8px] text-zinc-600 uppercase">{track.artist}</span>
                    </div>
                    {currentTrackIndex === i && isPlaying && (
                      <div className="flex gap-0.5 items-end h-3">
                        {[...Array(3)].map((_, j) => (
                          <motion.div
                            key={j}
                            animate={{ height: [4, 12, 4] }}
                            transition={{ repeat: Infinity, duration: 0.5, delay: j * 0.1 }}
                            className={`w-0.5 ${track.color.replace('text', 'bg')}`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                ))}
             </div>
          </div>
        </div>
      </main>

      <footer className="mt-12 text-zinc-600 text-[10px] uppercase tracking-[0.3em] font-bold">
        &copy; 2026 Neon Arcade Systems // Protocol 09
      </footer>
    </div>
  );
}
