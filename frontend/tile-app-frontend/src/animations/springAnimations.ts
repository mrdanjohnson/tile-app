// iOS-style spring animations and easing curves
export const iosSpring = {
  // Main iOS spring - used for most interactions
  default: {
    type: "spring" as const,
    damping: 20,
    stiffness: 300,
    mass: 0.8,
  },
  // Gentle spring for delicate animations
  gentle: {
    type: "spring" as const,
    damping: 25,
    stiffness: 200,
    mass: 1,
  },
  // Bouncy spring for buttons and interactive elements
  bouncy: {
    type: "spring" as const,
    damping: 15,
    stiffness: 400,
    mass: 0.6,
  },
  // Snappy spring for quick interactions
  snappy: {
    type: "spring" as const,
    damping: 30,
    stiffness: 500,
    mass: 0.5,
  },
  // Fast spring for card transitions
  fast: {
    type: "spring" as const,
    damping: 35,
    stiffness: 600,
    mass: 0.4,
  },
  // Elastic spring with slight overshoot
  elastic: {
    type: "spring" as const,
    damping: 12,
    stiffness: 300,
    mass: 0.7,
  }
};

// iOS-style easing curves
export const iosEasing = {
  // Standard iOS ease curve
  standard: [0.25, 0.46, 0.45, 0.94] as const,
  // Decelerated easing
  decelerate: [0.0, 0.0, 0.2, 1.0] as const,
  // Accelerate easing
  accelerate: [0.4, 0.0, 1.0, 1.0] as const,
  // Accelerate-decelerate
  accelerateDecelerate: [0.4, 0.0, 0.2, 1.0] as const,
  // Sharp curve for quick animations
  sharp: [0.4, 0.0, 0.6, 1.0] as const,
  // Emphasized curve for important transitions
  emphasized: [0.2, 0.0, 0.0, 1.0] as const,
};

// Animation variants for different components with directional support
export const cardAnimations = {
  // Default card animation
  initial: {
    scale: 0.95,
    opacity: 0,
    y: 20,
  },
  animate: {
    scale: 1,
    opacity: 1,
    y: 0,
    transition: iosSpring.default,
  },
  exit: {
    scale: 0.95,
    opacity: 0,
    y: -20,
    transition: iosSpring.gentle,
  },
  hover: {
    scale: 1.02,
    transition: iosSpring.bouncy,
  },
  tap: {
    scale: 0.98,
    transition: iosSpring.snappy,
  },
  // Directional animations for swipe gestures
  slideDown: {
    initial: { y: -100, opacity: 0, scale: 0.95 },
    animate: { 
      y: 0, 
      opacity: 1, 
      scale: 1,
      transition: iosSpring.fast 
    },
    exit: { 
      y: 100, 
      opacity: 0, 
      scale: 0.95,
      transition: iosSpring.fast 
    },
  },
  slideUp: {
    initial: { y: 100, opacity: 0, scale: 0.95 },
    animate: { 
      y: 0, 
      opacity: 1, 
      scale: 1,
      transition: iosSpring.fast 
    },
    exit: { 
      y: -100, 
      opacity: 0, 
      scale: 0.95,
      transition: iosSpring.fast 
    },
  },
};

export const buttonAnimations = {
  initial: { scale: 1 },
  hover: {
    scale: 1.05,
    transition: iosSpring.bouncy,
  },
  tap: {
    scale: 0.95,
    transition: iosSpring.snappy,
  },
};

export const slideAnimations = {
  slideInLeft: {
    initial: { x: -100, opacity: 0 },
    animate: { 
      x: 0, 
      opacity: 1,
      transition: iosSpring.default 
    },
    exit: { 
      x: -100, 
      opacity: 0,
      transition: iosSpring.gentle 
    },
  },
  slideInRight: {
    initial: { x: 100, opacity: 0 },
    animate: { 
      x: 0, 
      opacity: 1,
      transition: iosSpring.default 
    },
    exit: { 
      x: 100, 
      opacity: 0,
      transition: iosSpring.gentle 
    },
  },
  slideInUp: {
    initial: { y: 100, opacity: 0 },
    animate: { 
      y: 0, 
      opacity: 1,
      transition: iosSpring.default 
    },
    exit: { 
      y: 100, 
      opacity: 0,
      transition: iosSpring.gentle 
    },
  },
  slideInDown: {
    initial: { y: -100, opacity: 0 },
    animate: { 
      y: 0, 
      opacity: 1,
      transition: iosSpring.default 
    },
    exit: { 
      y: -100, 
      opacity: 0,
      transition: iosSpring.gentle 
    },
  },
};

// Belt-style Card Animations for drag-to-transition
export const beltAnimations = {
  // Get current card animation properties
  currentCard: (dragY: number, isDragging: boolean) => ({
    y: dragY,
    scale: isDragging ? Math.max(0.95, 1 - Math.abs(dragY) * 0.0005) : 1,
    opacity: isDragging ? Math.max(0.7, 1 - Math.abs(dragY) * 0.002) : 1,
    zIndex: 2,
  }),
  
  // Get next card animation properties (appears from top when dragging down)
  nextCard: (dragY: number, isDragging: boolean, screenHeight: number = 800) => ({
    y: isDragging && dragY > 0 ? dragY - screenHeight : -screenHeight,
    scale: isDragging && dragY > 0 ? Math.min(1, 0.9 + (dragY / screenHeight) * 0.1) : 0.9,
    opacity: isDragging && dragY > 0 ? Math.min(1, dragY / (screenHeight * 0.5)) : 0,
    zIndex: 1,
  }),
  
  // Get previous card animation properties (appears from bottom when dragging up)
  previousCard: (dragY: number, isDragging: boolean, screenHeight: number = 800) => ({
    y: isDragging && dragY < 0 ? dragY + screenHeight : screenHeight,
    scale: isDragging && dragY < 0 ? Math.min(1, 0.9 + (Math.abs(dragY) / screenHeight) * 0.1) : 0.9,
    opacity: isDragging && dragY < 0 ? Math.min(1, Math.abs(dragY) / (screenHeight * 0.5)) : 0,
    zIndex: 1,
  }),
};

export const modalAnimations = {
  backdrop: {
    initial: { opacity: 0 },
    animate: { 
      opacity: 1,
      transition: { duration: 0.2, ease: iosEasing.standard }
    },
    exit: { 
      opacity: 0,
      transition: { duration: 0.15, ease: iosEasing.standard }
    },
  },
  modal: {
    initial: { 
      scale: 0.9, 
      opacity: 0,
      y: 20,
    },
    animate: { 
      scale: 1, 
      opacity: 1,
      y: 0,
      transition: iosSpring.default,
    },
    exit: { 
      scale: 0.95, 
      opacity: 0,
      y: 10,
      transition: iosSpring.gentle,
    },
  },
};

// Stagger animations for lists
export const staggerAnimations = {
  container: {
    animate: {
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      }
    }
  },
  item: {
    initial: { opacity: 0, y: 20 },
    animate: { 
      opacity: 1, 
      y: 0,
      transition: iosSpring.gentle,
    },
  },
};

// Loading animations
export const loadingAnimations = {
  spinner: {
    animate: {
      rotate: 360,
      transition: {
        duration: 1,
        repeat: Infinity,
        ease: "linear",
      }
    }
  },
  pulse: {
    animate: {
      scale: [1, 1.1, 1],
      opacity: [0.5, 1, 0.5],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        ease: iosEasing.standard,
      }
    }
  },
  skeleton: {
    animate: {
      opacity: [0.5, 1, 0.5],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        ease: iosEasing.standard,
      }
    }
  },
};