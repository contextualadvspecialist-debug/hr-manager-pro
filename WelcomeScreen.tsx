
import React, { useState, useCallback } from 'react';
import { SyncIcon, CpuIcon } from './components/icons';

interface WelcomeScreenProps {
  onSync: () => Promise<void>;
  onError: (message: string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onSync, onError }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleSyncClick = useCallback(async () => {
    setIsLoading(true);
    try {
      await onSync();
    } catch (error) {
        console.error('Initial sync error:', error);
        onError(error instanceof Error ? error.message : 'Не удалось выполнить синхронизацию.');
        setIsLoading(false); 
    }
  }, [onSync, onError]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-base p-4 relative overflow-hidden">
      {/* Custom Animations & Styles */}
      <style>{`
        @keyframes float {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-10px); }
        }
        .animate-float {
            animation: float 6s ease-in-out infinite;
        }
        @keyframes orbit {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .animate-orbit {
            animation: orbit 20s linear infinite;
        }
        .animate-orbit-fast {
            animation: orbit 10s linear infinite;
        }
        @keyframes orbit-reverse {
            from { transform: rotate(360deg); }
            to { transform: rotate(0deg); }
        }
        .animate-orbit-reverse {
            animation: orbit-reverse 15s linear infinite;
        }
      `}</style>

      {/* Ambient Background Decorations */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-accent/5 rounded-full blur-[120px] pointer-events-none animate-blob"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent/5 rounded-full blur-[120px] pointer-events-none animate-blob animation-delay-2000"></div>

      <div className="w-full max-w-3xl text-center relative z-10">
        <div className="bg-base p-8 md:p-12 rounded-3xl shadow-neumorphic transition-all duration-500 ease-in-out min-h-[500px] flex flex-col justify-center items-center border border-white/5">
          
          {isLoading ? (
            <div className="flex flex-col items-center justify-center w-full animate-fade-in-up">
                <div className="relative w-48 h-48 flex items-center justify-center mb-10">
                    {/* Pulse Ripples */}
                    <div className="absolute inset-0 border-2 border-accent/20 rounded-full animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
                    <div className="absolute inset-0 border-2 border-accent/10 rounded-full animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite_1s]"></div>
                    
                    {/* Slow Rotating Dashed Ring */}
                    <div className="absolute inset-4 border-2 border-dashed border-text-secondary/30 rounded-full animate-[spin_12s_linear_infinite]"></div>
                    
                    {/* Fast Rotating Active Arc */}
                    <div className="absolute inset-6 border-t-4 border-accent border-r-transparent border-b-transparent border-l-transparent rounded-full animate-[spin_1.5s_linear_infinite]"></div>
                    
                    {/* Center Core */}
                    <div className="relative z-10 bg-base w-24 h-24 rounded-full shadow-neumorphic-inset flex items-center justify-center">
                         <SyncIcon size={40} className="text-accent animate-[spin_3s_linear_infinite_reverse]" /> 
                    </div>
                </div>
                
                <h2 className="text-2xl font-bold text-text-primary mb-3 animate-pulse">Синхронизация</h2>
                <div className="space-y-1">
                    <p className="text-sm text-text-secondary">Устанавливаем соединение с базой...</p>
                    <p className="text-xs text-text-secondary opacity-70">Это может занять несколько секунд</p>
                </div>
            </div>
          ) : (
            <div className="w-full animate-fade-in-up flex flex-col items-center">
                
                {/* Idle Animation Composition */}
                <div className="relative w-32 h-32 mb-12 flex items-center justify-center">
                     {/* Glow */}
                     <div className="absolute inset-0 bg-accent/20 rounded-full blur-2xl animate-pulse"></div>

                     {/* Outer Orbit Ring with Planet */}
                     <div className="absolute inset-0 border border-text-secondary/10 rounded-full animate-orbit">
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-accent rounded-full shadow-[0_0_8px_var(--color-accent)]"></div>
                     </div>

                     {/* Middle Orbit Ring (Reverse) with Planet */}
                     <div className="absolute inset-4 border border-text-secondary/10 rounded-full animate-orbit-reverse">
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-1.5 h-1.5 bg-text-primary rounded-full opacity-50"></div>
                     </div>
                     
                     {/* Inner Dashed Ring */}
                     <div className="absolute inset-8 border border-dashed border-accent/30 rounded-full animate-orbit-fast"></div>

                     {/* Central Floating Icon */}
                     <div className="relative z-10 bg-base p-4 rounded-2xl shadow-neumorphic animate-float">
                        <CpuIcon size={32} className="text-accent drop-shadow-[0_0_5px_rgba(var(--color-accent),0.5)]" />
                     </div>
                </div>

                {/* STYLED TITLE */}
                <div className="mb-6 flex flex-row items-baseline justify-center gap-4 flex-wrap">
                    <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tighter text-neumorphic-lg select-none leading-none whitespace-nowrap">
                        HR Manager
                    </h1>
                    <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tighter text-neumorphic-accent-lg select-none leading-none">
                        PRO
                    </h1>
                </div>

                <p className="text-text-secondary mb-8 leading-relaxed text-lg max-w-lg">
                    <span className="whitespace-nowrap">Профессиональная система управления наймом.</span>
                </p>
                
                <div className="flex justify-center">
                    <button
                        onClick={handleSyncClick}
                        className="group relative inline-flex items-center justify-center gap-3 px-12 py-5 text-lg font-bold text-text-primary bg-base rounded-2xl shadow-neumorphic active:shadow-neumorphic-inset transition-all duration-300 hover:text-accent hover:scale-[1.02] overflow-hidden"
                    >
                        <SyncIcon className="transition-transform duration-700 group-hover:rotate-180" />
                        <span className="relative z-10">Начать работу</span>
                        
                        {/* Button Glow Effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-accent/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out"></div>
                    </button>
                </div>
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
};
