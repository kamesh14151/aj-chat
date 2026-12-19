"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceType = "Ara" | "Rex" | "Sal" | "Eve" | "Leo";
export type AgentState = null | "thinking" | "listening" | "talking";

interface VoiceClientOptions {
  voice?: VoiceType;
  instructions?: string;
  initialMuted?: boolean;
}

interface ConversationTurn {
  role: "user" | "assistant" | "tool";
  text: string;
  name?: string;
  args?: string;
  callId?: string;
  kind?: "call" | "output";
}

interface VoiceStats {
  lastLatencyMs: number | null;
  lastAssistantWpm: number | null;
  lastUserWpm: number | null;
  lastToolLatencyMs: number | null;
}

interface UseVoiceClientReturn {
  agentState: AgentState;
  isConnected: boolean;
  error: string | null;
  transcript: string;
  conversation: ConversationTurn[];
  stats: VoiceStats;
  connect: () => Promise<void>;
  disconnect: () => void;
  setVoice: (voice: VoiceType) => void;
  isMuted: boolean;
  setMuted: (muted: boolean) => void;
  inputVolumeRef: React.RefObject<number>;
  outputVolumeRef: React.RefObject<number>;
  sendText: (text: string) => void;
}

// Free voice: browser Web Speech API (recognition + synthesis) with the
// Melllo chat model behind /api/voice-chat. No xAI/Grok credits needed.
const VOICE_PROFILES: Record<VoiceType, { pitch: number; rate: number; female: boolean }> = {
  Ara: { pitch: 1.1, rate: 1.0, female: true },
  Rex: { pitch: 0.8, rate: 1.0, female: false },
  Sal: { pitch: 1.0, rate: 0.95, female: false },
  Eve: { pitch: 1.25, rate: 1.05, female: true },
  Leo: { pitch: 0.7, rate: 0.95, female: false },
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function useVoiceClient(options: VoiceClientOptions = {}): UseVoiceClientReturn {
  const { voice = "Ara", initialMuted = false } = options;
  const [agentState, setAgentState] = useState<AgentState>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [stats] = useState<VoiceStats>({
    lastLatencyMs: null,
    lastAssistantWpm: null,
    lastUserWpm: null,
    lastToolLatencyMs: null,
  });

  const voiceRef = useRef<VoiceType>(voice);
  const mutedRef = useRef(initialMuted);
  const connectedRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const conversationRef = useRef<ConversationTurn[]>([]);
  const busyRef = useRef(false);
  const inputVolumeRef = useRef(0);
  const outputVolumeRef = useRef(0);

  const speak = useCallback((text: string) => {
    return new Promise<void>((resolve) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return resolve();
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const profile = VOICE_PROFILES[voiceRef.current];
      utterance.pitch = profile.pitch;
      utterance.rate = profile.rate;
      const voices = window.speechSynthesis.getVoices();
      const match = voices.find((v) =>
        profile.female
          ? /female|zira|samantha|google uk english female/i.test(v.name)
          : /male|david|daniel|google uk english male/i.test(v.name),
      );
      if (match) utterance.voice = match;
      setAgentState("talking");
      outputVolumeRef.current = 0.6;
      utterance.onend = () => {
        outputVolumeRef.current = 0;
        resolve();
      };
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    });
  }, []);

  const startListening = useCallback(() => {
    if (!connectedRef.current || mutedRef.current || busyRef.current) return;
    const Recognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      setError("Voice input is not supported in this browser. Try Chrome, or type your message.");
      return;
    }
    const recognition: SpeechRecognitionLike = new Recognition();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event: any) => {
      let interim = "";
      let final = "";
      for (const result of event.results) {
        if (result.isFinal) final += result[0].transcript;
        else interim += result[0].transcript;
      }
      setTranscript(final || interim);
      inputVolumeRef.current = 0.5;
      if (final.trim()) {
        recognition.stop();
        void handleUserText(final.trim());
      }
    };
    recognition.onerror = (event: any) => {
      if (event.error === "not-allowed") {
        setError("Microphone access was blocked. Please allow mic permission for this site and try again.");
      }
    };
    recognition.onend = () => {
      inputVolumeRef.current = 0;
      if (connectedRef.current && !busyRef.current && !mutedRef.current) {
        setAgentState("listening");
        setTimeout(() => startListening(), 300);
      }
    };
    recognitionRef.current = recognition;
    setAgentState("listening");
    try {
      recognition.start();
    } catch {
      // already started
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUserText = useCallback(
    async (text: string) => {
      if (busyRef.current) return;
      busyRef.current = true;
      recognitionRef.current?.stop();
      const next: ConversationTurn[] = [...conversationRef.current, { role: "user", text }];
      conversationRef.current = next;
      setConversation(next);
      setTranscript("");
      setAgentState("thinking");
      try {
        const response = await fetch("/api/voice-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: next }),
        });
        const data = await response.json();
        const reply = data.text || "Sorry, I could not answer that.";
        const withReply: ConversationTurn[] = [...next, { role: "assistant", text: reply }];
        conversationRef.current = withReply;
        setConversation(withReply);
        await speak(reply);
      } catch {
        setError("Voice chat failed. Please try again.");
      } finally {
        busyRef.current = false;
        if (connectedRef.current) {
          setAgentState("listening");
          startListening();
        } else {
          setAgentState(null);
        }
      }
    },
    [speak, startListening],
  );

  const connect = useCallback(async () => {
    setError(null);
    connectedRef.current = true;
    setIsConnected(true);
    startListening();
  }, [startListening]);

  const disconnect = useCallback(() => {
    connectedRef.current = false;
    setIsConnected(false);
    setAgentState(null);
    recognitionRef.current?.stop();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const setVoice = useCallback((nextVoice: VoiceType) => {
    voiceRef.current = nextVoice;
  }, []);

  const setMuted = useCallback(
    (muted: boolean) => {
      mutedRef.current = muted;
      setIsMuted(muted);
      if (muted) recognitionRef.current?.stop();
      else if (connectedRef.current) startListening();
    },
    [startListening],
  );

  const sendText = useCallback(
    (text: string) => {
      if (text.trim()) void handleUserText(text.trim());
    },
    [handleUserText],
  );

  useEffect(() => disconnect, [disconnect]);

  return {
    agentState,
    isConnected,
    error,
    transcript,
    conversation,
    stats,
    connect,
    disconnect,
    setVoice,
    isMuted,
    setMuted,
    inputVolumeRef,
    outputVolumeRef,
    sendText,
  };
}
