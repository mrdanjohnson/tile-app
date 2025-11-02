import { useRef, useCallback, useState } from 'react';

interface SwipeHandlers {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onDragUpdate?: (deltaX: number, deltaY: number, direction: string | null, isDragging: boolean) => void;
}

interface SwipeState {
  isDragging: boolean;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  direction: 'left' | 'right' | 'up' | 'down' | null;
}

interface UseCardSwipeReturn {
  swipeHandlers: {
    onMouseDown: (e: React.MouseEvent) => void;
    onTouchStart: (e: React.TouchEvent) => void;
  };
  swipeState: SwipeState;
  dragOffset: { x: number; y: number };
}

// iPhone haptic feedback simulation
const triggerHapticFeedback = (type: 'light' | 'medium' | 'heavy' = 'light') => {
  // Check if device supports haptic feedback
  if ('vibrate' in navigator) {
    switch (type) {
      case 'light':
        navigator.vibrate(10);
        break;
      case 'medium':
        navigator.vibrate(20);
        break;
      case 'heavy':
        navigator.vibrate([10, 10, 30]);
        break;
    }
  }
};

export const useCardSwipe = (
  handlers: SwipeHandlers,
  swipeThreshold: number = 80
): UseCardSwipeReturn => {
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const swipeState = useRef<SwipeState>({
    isDragging: false,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
    direction: null,
  });

  const getCurrentDirection = useCallback((deltaX: number, deltaY: number): 'left' | 'right' | 'up' | 'down' | null => {
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    if (absX > absY && absX > 10) {
      return deltaX > 0 ? 'right' : 'left';
    } else if (absY > absX && absY > 10) {
      return deltaY > 0 ? 'down' : 'up';
    }
    return null;
  }, []);

  const handleStart = useCallback((clientX: number, clientY: number) => {
    if (swipeState.current.isDragging) return;

    // Light haptic feedback on touch start
    triggerHapticFeedback('light');

    swipeState.current = {
      isDragging: true,
      startX: clientX,
      startY: clientY,
      currentX: 0,
      currentY: 0,
      direction: null,
    };

    // Add global event listeners
    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!swipeState.current.isDragging) return;

      // Prevent iOS Safari from interfering
      e.preventDefault();

      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

      swipeState.current.currentX = clientX - swipeState.current.startX;
      swipeState.current.currentY = clientY - swipeState.current.startY;

      const direction = getCurrentDirection(swipeState.current.currentX, swipeState.current.currentY);
      
      // Trigger haptic feedback when direction changes
      if (direction !== swipeState.current.direction && direction !== null) {
        triggerHapticFeedback('light');
      }
      
      swipeState.current.direction = direction;

      // Update drag offset for real-time feedback
      setDragOffset({
        x: swipeState.current.currentX,
        y: swipeState.current.currentY,
      });

      // Call the drag update handler if provided
      handlers.onDragUpdate?.(
        swipeState.current.currentX,
        swipeState.current.currentY,
        direction,
        true
      );
    };

    const handleEnd = () => {
      if (!swipeState.current.isDragging) return;

      const absX = Math.abs(swipeState.current.currentX);
      const absY = Math.abs(swipeState.current.currentY);

      let swipeDirection: 'left' | 'right' | 'up' | 'down' | null = null;
      
      if (absX > swipeThreshold && absX > absY) {
        swipeDirection = swipeState.current.currentX > 0 ? 'right' : 'left';
      } else if (absY > swipeThreshold && absY > absX) {
        swipeDirection = swipeState.current.currentY > 0 ? 'down' : 'up';
      }

      // Execute the appropriate handler
      if (swipeDirection) {
        // Medium haptic feedback on successful swipe
        triggerHapticFeedback('medium');
        
        switch (swipeDirection) {
          case 'left':
            handlers.onSwipeLeft?.();
            break;
          case 'right':
            handlers.onSwipeRight?.();
            break;
          case 'up':
            handlers.onSwipeUp?.();
            break;
          case 'down':
            handlers.onSwipeDown?.();
            break;
        }
      }

      // Reset drag offset
      setDragOffset({ x: 0, y: 0 });

      // Call drag update to signal end of dragging
      handlers.onDragUpdate?.(0, 0, null, false);

      // Reset state
      swipeState.current = {
        isDragging: false,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0,
        direction: null,
      };

      // Remove global event listeners
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleEnd);
      document.removeEventListener('touchmove', handleMove);
      document.removeEventListener('touchend', handleEnd);
    };

    // Add global event listeners with passive: false for iOS
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleEnd);
    document.addEventListener('touchmove', handleMove, { passive: false });
    document.addEventListener('touchend', handleEnd);
  }, [handlers, swipeThreshold, getCurrentDirection]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    handleStart(e.clientX, e.clientY);
  }, [handleStart]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 1) {
      handleStart(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, [handleStart]);

  return {
    swipeHandlers: {
      onMouseDown: handleMouseDown,
      onTouchStart: handleTouchStart,
    },
    swipeState: swipeState.current,
    dragOffset,
  };
};