"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Cookies from 'js-cookie';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  image?: string;
  timestamp: string;
  ui_action?: {
    type: 'NAVIGATE' | 'OPEN_MODAL' | 'DRAFT_CARD' | 'PRODUCT_CARDS' | 'PRODUCT_CARD' | 'EXPENSE_DRAFT_CARD' | 'ANALYSIS_CHART' | 'RECEIPT_CARD' | 'FINANCIAL_REPORT_CARD' | 'TASK_CARD' | 'DISCOUNT_CARD' | 'SUPPLIER_CARD';
    payload: any;
  };
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessageItem[];
  createdAt: number;
  updatedAt: number;
}

interface AICopilotContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggleOpen: () => void;
  messages: ChatMessageItem[];
  isLoading: boolean;
  activeStatus: string | null;
  sessions: ChatSession[];
  currentSessionId: string;
  isHistoryOpen: boolean;
  setIsHistoryOpen: (open: boolean) => void;
  toggleHistory: () => void;
  createNewSession: () => void;
  switchSession: (sessionId: string) => void;
  deleteSession: (sessionId: string) => void;
  clearAllSessions: () => void;
  stopGeneration: () => void;
  sendMessage: (text: string, image?: string) => Promise<void>;
  clearChat: () => void;
}

const STORAGE_KEY = 'torongo_agent_sessions_v3';

const DEFAULT_WELCOME_MESSAGE: ChatMessageItem = {
  id: 'welcome',
  role: 'assistant',
  content: `Hello! I am **Torongo Agent**, your autonomous retail intelligence assistant.\n\nI can analyze your live store sales, track inventory health & dead stock, record operating expenses, create products, and assist with counter POS & preorders.\n\nWhat would you like to inspect today?`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const AICopilotContext = createContext<AICopilotContextType | undefined>(undefined);

export function AICopilotProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  
  // Direct reactive active messages - 100% reliable, zero stale closure
  const [messages, setMessages] = useState<ChatMessageItem[]>([DEFAULT_WELCOME_MESSAGE]);
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => `session-${Date.now()}`);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [activeStatus, setActiveStatus] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  // Load saved sessions from localStorage on client mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: ChatSession[] = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          // Restore the most recent conversation if available
          const latest = parsed[0];
          if (latest && latest.messages && latest.messages.length > 0) {
            setCurrentSessionId(latest.id);
            setMessages(latest.messages);
          }
        }
      }
    } catch (e) {
      console.warn('Failed to parse saved chat sessions from localStorage:', e);
    }
  }, []);

  // Sync active messages into sessions array & localStorage whenever messages update
  useEffect(() => {
    // Only persist if conversation has actual user messages
    if (messages.length <= 1) return;

    const firstUserMsg = messages.find((m) => m.role === 'user');
    const title = firstUserMsg
      ? firstUserMsg.content.trim().slice(0, 36) + (firstUserMsg.content.length > 36 ? '...' : '')
      : 'Retail Discussion';

    setSessions((prev) => {
      const existsIndex = prev.findIndex((s) => s.id === currentSessionId);
      let updated: ChatSession[];

      if (existsIndex >= 0) {
        updated = prev.map((s, idx) =>
          idx === existsIndex
            ? {
                ...s,
                title: s.title === 'New Conversation' || !s.title ? title : s.title,
                messages,
                updatedAt: Date.now(),
              }
            : s
        );
      } else {
        const newSession: ChatSession = {
          id: currentSessionId,
          title,
          messages,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        updated = [newSession, ...prev];
      }

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn('Error saving sessions to localStorage:', e);
      }
      return updated;
    });
  }, [messages, currentSessionId]);

  const toggleOpen = useCallback(() => setIsOpen((prev) => !prev), []);
  const toggleHistory = useCallback(() => setIsHistoryOpen((prev) => !prev), []);

  // Global Keyboard Shortcut: Ctrl + J or Cmd + J
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Start a fresh, clean conversation session
  const createNewSession = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setActiveStatus(null);

    const newId = `session-${Date.now()}`;
    setCurrentSessionId(newId);
    setMessages([DEFAULT_WELCOME_MESSAGE]);
    setIsHistoryOpen(false);
  }, []);

  // Switch to an existing past conversation
  const switchSession = useCallback(
    (sessionId: string) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setIsLoading(false);
      setActiveStatus(null);

      const target = sessions.find((s) => s.id === sessionId);
      if (target) {
        setCurrentSessionId(target.id);
        setMessages(target.messages && target.messages.length > 0 ? target.messages : [DEFAULT_WELCOME_MESSAGE]);
      }
      setIsHistoryOpen(false);
    },
    [sessions]
  );

  // Delete a specific conversation session
  const deleteSession = useCallback(
    (sessionId: string) => {
      setSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== sessionId);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
        } catch (e) {}
        return filtered;
      });

      // If active conversation was deleted, reset to a fresh chat
      if (sessionId === currentSessionId) {
        const newId = `session-${Date.now()}`;
        setCurrentSessionId(newId);
        setMessages([DEFAULT_WELCOME_MESSAGE]);
      }
    },
    [currentSessionId]
  );

  // Clear all past chat history
  const clearAllSessions = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setActiveStatus(null);

    setSessions([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}

    const newId = `session-${Date.now()}`;
    setCurrentSessionId(newId);
    setMessages([DEFAULT_WELCOME_MESSAGE]);
    setIsHistoryOpen(false);
  }, []);

  // Clear current active chat messages
  const clearChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setActiveStatus(null);
    setMessages([DEFAULT_WELCOME_MESSAGE]);
  }, []);

  // Stop / Pause generation immediately
  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setActiveStatus(null);

    setMessages((prev) => {
      const copy = [...prev];
      const lastIdx = copy.length - 1;
      if (lastIdx >= 0 && copy[lastIdx].role === 'assistant') {
        const currentContent = copy[lastIdx].content || '';
        copy[lastIdx] = {
          ...copy[lastIdx],
          content: currentContent
            ? `${currentContent}\n\n*(Generation stopped by user)*`
            : '*(Generation stopped by user)*',
        };
      }
      return copy;
    });
  }, []);

  // Send a user message and stream the assistant response
  const sendMessage = useCallback(
    async (text: string, image?: string) => {
      if (!text.trim() && !image) return;

      // Abort any existing stream
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const userMsgId = `user-${Date.now()}`;
      const userMsg: ChatMessageItem = {
        id: userMsgId,
        role: 'user',
        content: text,
        image,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const assistantMsgId = `assistant-${Date.now()}`;
      const assistantPlaceholder: ChatMessageItem = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      // Add user message & empty assistant placeholder immediately
      setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
      setIsLoading(true);
      setActiveStatus('Thinking...');

      try {
        const historyForApi = messages.slice(-6).map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const token = Cookies.get('token');
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            message: text,
            image,
            activeRoute: pathname,
            history: historyForApi,
          }),
        });

        if (!res.ok) {
          throw new Error(`HTTP Error ${res.status}`);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error('No readable stream available');

        const decoder = new TextDecoder();
        let buffer = '';
        let fullAssistantText = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';

          for (const block of lines) {
            const line = block.trim();
            if (!line) continue;

            const eventMatch = line.match(/^event:\s*(.*)$/m);
            const dataMatch = line.match(/^data:\s*(.*)$/m);

            const eventType = eventMatch ? eventMatch[1].trim() : 'message';
            const dataStr = dataMatch ? dataMatch[1].trim() : '{}';

            try {
              const data = JSON.parse(dataStr);

              if (eventType === 'status') {
                if (data.status === 'executing_tool') {
                  setActiveStatus(`Querying Live Database: ${data.tool.replace(/_/g, ' ')}...`);
                } else if (data.status === 'synthesizing') {
                  setActiveStatus('Synthesizing executive response...');
                }
              } else if (eventType === 'token') {
                fullAssistantText += data.text || '';
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: fullAssistantText } : m
                  )
                );
              } else if (eventType === 'ui_action') {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId ? { ...m, ui_action: data } : m
                  )
                );

                if (data.type === 'NAVIGATE' && data.payload?.path) {
                  router.push(data.payload.path);
                }
              } else if (eventType === 'error') {
                const errMsg = data.message || 'An error occurred while processing your request.';
                fullAssistantText = `⚠️ **Notice:** ${errMsg}`;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: fullAssistantText } : m
                  )
                );
              }
            } catch (err) {
              // Ignore partial chunk parse error
            }
          }
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          console.log('[AICopilot] Generation was stopped by user.');
          return;
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: `⚠️ **Error:** ${err.message || 'Unable to connect to Torongo Agent.'}` }
              : m
          )
        );
      } finally {
        setIsLoading(false);
        setActiveStatus(null);
        abortControllerRef.current = null;
      }
    },
    [messages, pathname, router]
  );

  return (
    <AICopilotContext.Provider
      value={{
        isOpen,
        setIsOpen,
        toggleOpen,
        messages,
        isLoading,
        activeStatus,
        sessions,
        currentSessionId,
        isHistoryOpen,
        setIsHistoryOpen,
        toggleHistory,
        createNewSession,
        switchSession,
        deleteSession,
        clearAllSessions,
        stopGeneration,
        sendMessage,
        clearChat,
      }}
    >
      {children}
    </AICopilotContext.Provider>
  );
}

export function useAICopilot() {
  const context = useContext(AICopilotContext);
  if (!context) {
    throw new Error('useAICopilot must be used within an AICopilotProvider');
  }
  return context;
}
