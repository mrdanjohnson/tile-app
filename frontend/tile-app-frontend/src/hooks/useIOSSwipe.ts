import { useSwipeable, SwipeableHandlers } from 'react-swipeable';
import { useRef, useCallback, useState } from 'react';

interface SwipeConfig {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onDragUpdate?: (deltaX: number, deltaY: number, isDragging: boolean) => void;
  elasticityThreshold?: number;
  momentumDecay?: number;
  snapThreshold?: number;
}

interface UseIOSSwipeReturn {
  handlers: SwipeableHandlers;
  isAtBoundary: (direction: 'left' | 'right' | 'up' | 'down') => boolean;
  dragState: {
    isDragging: boolean;
    deltaX: number;
    deltaY: number;
  };
}

export const useIOSSwipe = (config: SwipeConfig): UseIOSSwipeReturn => {
  const {
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
    onDragUpdate,
    elasticityThreshold = 100,
    momentumDecay = 0.95,
    snapThreshold = 80,
  } = config;

  const swipeState = useRef({
    isSwipeInProgress: false,
    swipeStartTime: 0,
    lastPosition: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    boundaries: {
      left: false,
      right: false,
      up: false,
      down: false,
    },
  });

  const [dragState, setDragState] = useState({
    isDragging: false,
    deltaX: 0,
    deltaY: 0,
  });

  const calculateElasticity = useCallback((distance: number, threshold: number): number => {
    if (Math.abs(distance) <= threshold) {
      return distance;
    }
    
    const excess = Math.abs(distance) - threshold;
    const elasticDistance = threshold + excess * 0.4; // 40% elasticity
    return distance < 0 ? -elasticDistance : elasticDistance;
  }, []);

  const handleSwipeStart = useCallback((event: any) => {
    swipeState.current.isSwipeInProgress = true;
    swipeState.current.swipeStartTime = Date.now();
    swipeState.current.lastPosition = {
      x: event.initial[0],
      y: event.initial[1],
    };
    swipeState.current.velocity = { x: 0, y: 0 };
    
    setDragState({
      isDragging: true,
      deltaX: 0,
      deltaY: 0,
    });
  }, []);

  const handleSwiping = useCallback((event: any) => {
    if (!swipeState.current.isSwipeInProgress) return;

    const currentTime = Date.now();
    const timeDelta = currentTime - swipeState.current.swipeStartTime;
    
    if (timeDelta > 0) {
      const currentPosition = {
        x: event.initial[0] + event.deltaX,
        y: event.initial[1] + event.deltaY,
      };

      // Calculate velocity for momentum
      swipeState.current.velocity = {
        x: (currentPosition.x - swipeState.current.lastPosition.x) / timeDelta * 1000,
        y: (currentPosition.y - swipeState.current.lastPosition.y) / timeDelta * 1000,
      };

      swipeState.current.lastPosition = currentPosition;
    }

    // Apply elastic resistance at boundaries
    const elasticDeltaX = calculateElasticity(event.deltaX, elasticityThreshold);
    const elasticDeltaY = calculateElasticity(event.deltaY, elasticityThreshold);

    // Update drag state for real-time feedback
    setDragState({
      isDragging: true,
      deltaX: elasticDeltaX,
      deltaY: elasticDeltaY,
    });

    // Call the onDragUpdate callback if provided
    onDragUpdate?.(elasticDeltaX, elasticDeltaY, true);
  }, [calculateElasticity, elasticityThreshold, onDragUpdate]);

  const handleSwipeEnd = useCallback((event: any) => {
    swipeState.current.isSwipeInProgress = false;
    
    const { velocity } = swipeState.current;
    const { deltaX, deltaY } = event;
    
    // Reset drag state
    setDragState({
      isDragging: false,
      deltaX: 0,
      deltaY: 0,
    });

    // Notify drag end
    onDragUpdate?.(0, 0, false);
    
    // Enhanced momentum-based detection
    const velocityThreshold = 300; // pixels per second
    const distanceThreshold = snapThreshold;
    
    // Determine if this is a valid swipe based on distance + velocity
    const isValidHorizontalSwipe = 
      Math.abs(deltaX) > distanceThreshold || Math.abs(velocity.x) > velocityThreshold;
    const isValidVerticalSwipe = 
      Math.abs(deltaY) > distanceThreshold || Math.abs(velocity.y) > velocityThreshold;

    // Prioritize direction with higher momentum
    const horizontalMomentum = Math.abs(deltaX) + Math.abs(velocity.x) / 10;
    const verticalMomentum = Math.abs(deltaY) + Math.abs(velocity.y) / 10;

    if (isValidHorizontalSwipe && horizontalMomentum > verticalMomentum) {
      if (deltaX > 0) {
        onSwipeRight?.();
      } else {
        onSwipeLeft?.();
      }
    } else if (isValidVerticalSwipe && verticalMomentum > horizontalMomentum) {
      if (deltaY > 0) {
        onSwipeDown?.();
      } else {
        onSwipeUp?.();
      }
    }
  }, [snapThreshold, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, onDragUpdate]);

  const handlers = useSwipeable({
    onSwipeStart: handleSwipeStart,
    onSwiping: handleSwiping,
    onSwiped: handleSwipeEnd,
    onSwipedLeft: () => {}, // Handled in onSwiped for better momentum
    onSwipedRight: () => {},
    onSwipedUp: () => {},
    onSwipedDown: () => {},
    trackMouse: true,
    delta: 10, // Lower delta for more responsive tracking
    preventScrollOnSwipe: true,
    rotationAngle: 0,
  });

  const isAtBoundary = useCallback((direction: 'left' | 'right' | 'up' | 'down'): boolean => {
    return swipeState.current.boundaries[direction];
  }, []);

  return {
    handlers,
    isAtBoundary,
    dragState,
  };
};