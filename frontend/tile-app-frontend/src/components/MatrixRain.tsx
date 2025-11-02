import React, { useEffect, useRef, useState } from 'react';

interface MatrixRainProps {
  isActive: boolean;
  intensity?: 'low' | 'medium' | 'high';
  color?: string;
}

interface MatrixChar {
  x: number;
  y: number;
  char: string;
  opacity: number;
  speed: number;
  trail: Array<{ y: number; opacity: number; char: string }>;
}

const MatrixRain: React.FC<MatrixRainProps> = ({ 
  isActive, 
  intensity = 'medium',
  color = '#00ff41' 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const charactersRef = useRef<MatrixChar[]>([]);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Matrix characters - mix of code symbols and Japanese katakana
  const matrixChars = [
    // Code symbols
    '0', '1', '{', '}', '[', ']', '(', ')', '<', '>', '/', '\\',
    '|', '-', '_', '=', '+', '*', '&', '%', '$', '#', '@', '!',
    '?', '.', ',', ';', ':', '"', "'", '`', '~', '^',
    // Some katakana for authentic matrix feel
    'ア', 'イ', 'ウ', 'エ', 'オ', 'カ', 'キ', 'ク', 'ケ', 'コ',
    'サ', 'シ', 'ス', 'セ', 'ソ', 'タ', 'チ', 'ツ', 'テ', 'ト',
    'ナ', 'ニ', 'ヌ', 'ネ', 'ノ', 'ハ', 'ヒ', 'フ', 'ヘ', 'ホ',
    'マ', 'ミ', 'ム', 'メ', 'モ', 'ヤ', 'ユ', 'ヨ', 'ラ', 'リ',
    'ル', 'レ', 'ロ', 'ワ', 'ヲ', 'ン'
  ];

  const getIntensitySettings = () => {
    switch (intensity) {
      case 'low':
        return { columns: 15, speed: 0.5, trailLength: 8 };
      case 'medium':
        return { columns: 25, speed: 1, trailLength: 12 };
      case 'high':
        return { columns: 40, speed: 1.5, trailLength: 16 };
      default:
        return { columns: 25, speed: 1, trailLength: 12 };
    }
  };

  const getRandomChar = () => {
    return matrixChars[Math.floor(Math.random() * matrixChars.length)];
  };

  const initializeCharacters = (width: number, height: number) => {
    const settings = getIntensitySettings();
    const fontSize = 14;
    const columnWidth = fontSize * 0.8;
    const actualColumns = Math.floor(width / columnWidth);
    
    charactersRef.current = [];

    for (let i = 0; i < Math.min(actualColumns, settings.columns); i++) {
      charactersRef.current.push({
        x: i * columnWidth,
        y: Math.random() * height,
        char: getRandomChar(),
        opacity: Math.random(),
        speed: (Math.random() * 2 + 1) * settings.speed,
        trail: []
      });
    }
  };

  const updateCharacters = (width: number, height: number) => {
    const settings = getIntensitySettings();
    
    charactersRef.current.forEach(char => {
      // Move character down
      char.y += char.speed;
      
      // Add to trail
      char.trail.unshift({
        y: char.y,
        opacity: char.opacity,
        char: char.char
      });
      
      // Limit trail length
      if (char.trail.length > settings.trailLength) {
        char.trail.pop();
      }
      
      // Update trail opacity
      char.trail.forEach((trailChar, index) => {
        trailChar.opacity = char.opacity * (1 - index / settings.trailLength);
      });
      
      // Reset when off screen
      if (char.y > height + 50) {
        char.y = -50;
        char.x = Math.random() * width;
        char.opacity = Math.random();
        char.speed = (Math.random() * 2 + 1) * settings.speed;
        char.trail = [];
      }
      
      // Occasionally change character
      if (Math.random() < 0.02) {
        char.char = getRandomChar();
      }
      
      // Occasionally change opacity
      if (Math.random() < 0.05) {
        char.opacity = Math.random();
      }
    });
  };

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Clear canvas with slight fade effect
    ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.fillRect(0, 0, width, height);
    
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    
    charactersRef.current.forEach(char => {
      // Draw trail
      char.trail.forEach(trailChar => {
        ctx.fillStyle = `${color}${Math.floor(trailChar.opacity * 255).toString(16).padStart(2, '0')}`;
        ctx.fillText(trailChar.char, char.x, trailChar.y);
      });
      
      // Draw main character (brighter)
      ctx.fillStyle = `${color}${Math.floor((char.opacity * 0.8 + 0.2) * 255).toString(16).padStart(2, '0')}`;
      ctx.fillText(char.char, char.x, char.y);
    });
  };

  const animate = () => {
    const canvas = canvasRef.current;
    if (!canvas || !isActive) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const { width, height } = canvas;
    
    updateCharacters(width, height);
    draw(ctx, width, height);
    
    animationRef.current = requestAnimationFrame(animate);
  };

  const updateDimensions = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    // Set canvas size
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    // Scale context for high DPI displays
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
    }
    
    // Set CSS size
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    
    setDimensions({ width: rect.width, height: rect.height });
  };

  useEffect(() => {
    updateDimensions();
    
    const handleResize = () => {
      updateDimensions();
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (dimensions.width > 0 && dimensions.height > 0) {
      initializeCharacters(dimensions.width, dimensions.height);
    }
  }, [dimensions, intensity]);

  useEffect(() => {
    if (isActive && dimensions.width > 0 && dimensions.height > 0) {
      // Clear canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = 'rgba(0, 0, 0, 1)';
          ctx.fillRect(0, 0, dimensions.width, dimensions.height);
        }
      }
      
      animate();
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    }
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive, dimensions]);

  if (!isActive) {
    return null;
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-10">
      <canvas
        ref={canvasRef}
        className="w-full h-full opacity-30"
        style={{
          background: 'transparent',
          mixBlendMode: 'screen'
        }}
      />
      
      {/* Sync indicator overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="bg-black/80 backdrop-blur-sm rounded-lg px-6 py-4 border border-green-500/30">
          <div className="flex items-center space-x-3 text-green-400">
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-green-400 border-t-transparent"></div>
            <span className="font-mono text-sm tracking-wider">SYNCHRONIZING...</span>
          </div>
          
          <div className="mt-2 text-xs text-green-300/70 font-mono text-center">
            Updating data matrix
          </div>
        </div>
      </div>
    </div>
  );
};

export default MatrixRain;