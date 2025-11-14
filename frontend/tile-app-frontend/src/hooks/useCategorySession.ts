import { useState, useEffect, useCallback, useRef } from 'react';

export interface CategorySession {
  categoryId: string;
  unlockedAt: number;
  expiresAt: number;
}

export const useCategorySession = () => {
  const [sessions, setSessions] = useState<Map<string, CategorySession>>(new Map());
  const [currentCategory, setCurrentCategory] = useState<string | null>(null);
  const sessionsRef = useRef<Map<string, CategorySession>>(new Map());
  
  // Update ref whenever sessions change
  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);
  
  // Session timeout in milliseconds (5 minutes) - for inactivity within the same category
  const SESSION_TIMEOUT = 5 * 60 * 1000;

  // Clean up expired sessions
  const cleanExpiredSessions = useCallback(() => {
    const now = Date.now();
    setSessions(prev => {
      const newSessions = new Map(prev);
      let hasChanges = false;
      for (const [categoryId, session] of newSessions.entries()) {
        if (session.expiresAt < now) {
          newSessions.delete(categoryId);
          hasChanges = true;
        }
      }
      return hasChanges ? newSessions : prev;
    });
  }, []);
  
  const cleanExpiredSessionsRef = useRef(cleanExpiredSessions);
  cleanExpiredSessionsRef.current = cleanExpiredSessions;

  // Auto-cleanup interval
  useEffect(() => {
    const interval = setInterval(() => {
      cleanExpiredSessionsRef.current();
    }, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []); // Remove dependency to prevent recreating interval

  // Unlock a category
  const unlockCategory = useCallback((categoryId: string) => {
    const now = Date.now();
    const session: CategorySession = {
      categoryId,
      unlockedAt: now,
      expiresAt: now + SESSION_TIMEOUT,
    };
    
    setSessions(prev => new Map(prev).set(categoryId, session));
  }, [SESSION_TIMEOUT]);

  // Lock a specific category
  const lockCategory = useCallback((categoryId: string) => {
    setSessions(prev => {
      const newSessions = new Map(prev);
      newSessions.delete(categoryId);
      return newSessions;
    });
  }, []);

  // Lock all categories
  const lockAllCategories = useCallback(() => {
    setSessions(new Map());
  }, []);

  // Check if a category is unlocked
  const isCategoryUnlocked = useCallback((categoryId: string): boolean => {
    const session = sessionsRef.current.get(categoryId);
    if (!session) return false;
    
    const now = Date.now();
    if (session.expiresAt < now) {
      // Session expired, remove it
      setSessions(prev => {
        const newSessions = new Map(prev);
        newSessions.delete(categoryId);
        return newSessions;
      });
      return false;
    }
    
    return true;
  }, []);

  // Extend session when actively using a category
  const extendSession = useCallback((categoryId: string) => {
    const session = sessionsRef.current.get(categoryId);
    if (session) {
      const now = Date.now();
      const extendedSession: CategorySession = {
        ...session,
        expiresAt: now + SESSION_TIMEOUT,
      };
      setSessions(prev => new Map(prev).set(categoryId, extendedSession));
    }
  }, [SESSION_TIMEOUT]);

  // Handle category navigation
  const handleCategoryChange = useCallback((newCategoryId: string) => {
    // If we're leaving a protected category, immediately lock it
    if (currentCategory && currentCategory !== newCategoryId) {
      const currentSession = sessionsRef.current.get(currentCategory);
      if (currentSession) {
        // Immediately remove the session when leaving the category
        setSessions(prev => {
          const newSessions = new Map(prev);
          newSessions.delete(currentCategory);
          return newSessions;
        });
      }
    }
    
    setCurrentCategory(newCategoryId);
    
    // Don't automatically extend session here to avoid infinite loops
    // Session extension should be triggered by user actions, not navigation
  }, [currentCategory]);

  // Get session info for a category
  const getSessionInfo = useCallback((categoryId: string) => {
    const session = sessions.get(categoryId);
    if (!session) return null;
    
    const now = Date.now();
    const timeRemaining = Math.max(0, session.expiresAt - now);
    
    return {
      ...session,
      timeRemaining,
      isExpired: timeRemaining === 0,
    };
  }, [sessions]);

  // Get all active sessions
  const getActiveSessions = useCallback(() => {
    const now = Date.now();
    return Array.from(sessions.values())
      .filter(session => session.expiresAt > now)
      .map(session => ({
        ...session,
        timeRemaining: Math.max(0, session.expiresAt - now),
      }));
  }, [sessions]);

  return {
    unlockCategory,
    lockCategory,
    lockAllCategories,
    isCategoryUnlocked,
    extendSession,
    handleCategoryChange,
    getSessionInfo,
    getActiveSessions,
    sessions: sessions,
  };
};