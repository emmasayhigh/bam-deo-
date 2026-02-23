import React, { useState } from 'react';
import Game from './Game';
import { Difficulty } from './types';
import { Skull, Shield, Zap, Flame, RotateCcw } from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<'lobby' | 'playing' | 'gameover'>('lobby');
  const [difficulty, setDifficulty] = useState<Difficulty>('Bình thường');
  const [survivedTime, setSurvivedTime] = useState(0);

  const difficulties: { id: Difficulty; icon: React.ReactNode; desc: string }[] = [
    { id: 'Dễ', icon: <Shield className="text-green-500" />, desc: 'Zombie yếu, không lây nhiễm.' },
    { id: 'Bình thường', icon: <Zap className="text-yellow-500" />, desc: 'Zombie cắn (hit 3) lây nhiễm 100%.' },
    { id: 'Khó', icon: <Flame className="text-orange-500" />, desc: 'Hit 1-2 có tỉ lệ lây nhiễm. Bệnh lây nhanh.' },
    { id: 'Ác mộng', icon: <Skull className="text-red-500" />, desc: 'Tỉ lệ lây nhiễm cao. Bệnh lây cực nhanh.' },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-red-500/30">
      {gameState === 'lobby' && (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-zinc-900 to-black">
          <div className="max-w-2xl w-full space-y-8">
            <div className="text-center space-y-4">
              <h1 className="text-6xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-red-500 to-orange-600">
                ISOLATION
              </h1>
              <p className="text-xl text-zinc-400 tracking-widest uppercase">The Viral Tide</p>
            </div>

            <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl backdrop-blur-sm">
              <h2 className="text-2xl font-bold mb-6 text-center">Chọn độ khó</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {difficulties.map(d => (
                  <button
                    key={d.id}
                    onClick={() => setDifficulty(d.id)}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      difficulty === d.id 
                        ? 'bg-zinc-800 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]' 
                        : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      {d.icon}
                      <span className="font-bold text-lg">{d.id}</span>
                    </div>
                    <p className="text-sm text-zinc-400">{d.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setGameState('playing')}
              className="w-full py-4 bg-red-600 hover:bg-red-700 text-white font-bold text-xl rounded-xl transition-all active:scale-95 shadow-[0_0_20px_rgba(220,38,38,0.4)]"
            >
              BẮT ĐẦU SINH TỒN
            </button>
          </div>
        </div>
      )}

      {gameState === 'playing' && (
        <Game 
          difficulty={difficulty} 
          onGameOver={(time) => {
            setSurvivedTime(time);
            setGameState('gameover');
          }} 
        />
      )}

      {gameState === 'gameover' && (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-950 to-black">
          <div className="text-center space-y-8">
            <Skull className="w-32 h-32 text-red-500 mx-auto animate-pulse" />
            <div>
              <h1 className="text-6xl font-black text-red-500 mb-4">BẠN ĐÃ CHẾT</h1>
              <p className="text-2xl text-zinc-300">
                Thời gian sinh tồn: <span className="font-bold text-white">{Math.floor(survivedTime / 60)} phút {survivedTime % 60} giây</span>
              </p>
              <p className="text-zinc-500 mt-2">Độ khó: {difficulty}</p>
            </div>
            <button
              onClick={() => setGameState('lobby')}
              className="flex items-center gap-2 mx-auto py-4 px-8 bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xl rounded-xl transition-all active:scale-95"
            >
              <RotateCcw /> CHƠI LẠI
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
