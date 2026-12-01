import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

import { useSubscriber } from "./SubscriberContext";

const InstructionContext = createContext(null);

const POLL_INTERVAL_MS = parseInt(
  process.env.NEXT_PUBLIC_INSTRUCTION_POLL_MS || "1000"
);

export function InstructionProvider({ children }) {
  const [instructions, setInstructions] = useState({});
  const [loading, setLoading]           = useState({});
  const [errors, setErrors]             = useState({});

  const { apiKey } = useSubscriber();

  // Keep apiKey in a ref so fetchInstruction always reads the latest value
  // without needing to be recreated every time apiKey changes
  const apiKeyRef = useRef(apiKey);
  useEffect(() => { apiKeyRef.current = apiKey; }, [apiKey]);

  const slugToUrl      = useRef(new Map());
  const visibleCounts  = useRef(new Map());
  const [activeSlugs, setActiveSlugs] = useState(new Set());

  // ---------------------------------------------------------------------------
  // Register / unregister
  // ---------------------------------------------------------------------------

  const registerVisible = useCallback((slug, signalUrl) => {
    if (!slug || !signalUrl) return;
    slugToUrl.current.set(slug, signalUrl);
    const current = visibleCounts.current.get(slug) ?? 0;
    visibleCounts.current.set(slug, current + 1);
    setActiveSlugs(prev => {
      if (prev.has(slug)) return prev;
      const next = new Set(prev);
      next.add(slug);
      return next;
    });
  }, []);

  const unregisterVisible = useCallback((slug) => {
    if (!slug) return;
    const current = visibleCounts.current.get(slug) ?? 0;
    visibleCounts.current.set(slug, Math.max(0, current - 1));
  }, []);

  // ---------------------------------------------------------------------------
  // Fetch — stable, reads apiKey from ref
  // ---------------------------------------------------------------------------

  const fetchInstruction = useCallback(async (slug) => {
    const url = slugToUrl.current.get(slug);
    if (!url) return;

    const count = visibleCounts.current.get(slug) ?? 0;
    if (count <= 0) return;

    try {
      const headers = {};
      if (apiKeyRef.current) headers['x-api-key'] = apiKeyRef.current;

      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error(`${res.status}`);
      const json = await res.json();

      // json shape: { instruction: { instructionAt, intervalEnd, instruction: {...}, book: {...} } }
      const data = json?.instruction ?? json;

      setInstructions(prev => ({ ...prev, [slug]: data }));
      setErrors(prev => ({ ...prev, [slug]: null }));
    } catch (err) {
      console.error(`[InstructionContext] ${slug}:`, err.message);
      setErrors(prev => ({ ...prev, [slug]: err.message }));
    } finally {
      setLoading(prev => ({ ...prev, [slug]: false }));
    }
  }, []); // stable — reads apiKey via ref, no deps needed

  // ---------------------------------------------------------------------------
  // Initial fetch when a new slug becomes active
  // ---------------------------------------------------------------------------

  useEffect(() => {
    for (const slug of activeSlugs) {
      const count = visibleCounts.current.get(slug) ?? 0;
      if (count > 0) {
        setLoading(prev => ({ ...prev, [slug]: true }));
        fetchInstruction(slug);
      }
    }
  }, [activeSlugs]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------------------
  // Poll loop — stable interval, not reset by data changes
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (activeSlugs.size === 0) return;

    const id = setInterval(() => {
      for (const slug of activeSlugs) {
        const count = visibleCounts.current.get(slug) ?? 0;
        if (count > 0) fetchInstruction(slug);
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(id);
  }, [activeSlugs, fetchInstruction]);

  // ---------------------------------------------------------------------------
  // Context value
  // ---------------------------------------------------------------------------

  return (
    <InstructionContext.Provider value={{
      registerVisible,
      unregisterVisible,
      instructions,
      loading,
      errors,
    }}>
      {children}
    </InstructionContext.Provider>
  );
}

export function useInstructionContext() {
  const ctx = useContext(InstructionContext);
  if (!ctx) throw new Error("useInstructionContext must be used within InstructionProvider");
  return ctx;
}

/**
 * useInstruction(slug, signalUrl, isVisible)
 * Registers/unregisters visibility. Returns latest instruction data for slug.
 */
export function useInstruction(slug, signalUrl, isVisible = true) {
  const { registerVisible, unregisterVisible, instructions, loading, errors } =
    useInstructionContext();

  useEffect(() => {
    if (!slug || !signalUrl) return;
    if (isVisible) {
      registerVisible(slug, signalUrl);
    } else {
      unregisterVisible(slug);
    }
    return () => unregisterVisible(slug);
  }, [slug, signalUrl, isVisible, registerVisible, unregisterVisible]);

  return {
    instruction: instructions[slug] ?? null,
    loading:     loading[slug]      ?? false,
    error:       errors[slug]       ?? null,
  };
}
