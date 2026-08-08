import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  Bot,
  Calendar,
  Clock3,
  Mic,
  MicOff,
  Send,
  Settings2,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import "./styles.css";

const initialMessages = [
  {
    role: "assistant",
    content:
      "Good day. I am JARVIS. Click the microphone and speak naturally. How may I assist you?",
  },
];

function App() {
  const [messages, setMessages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("jarvis_messages")) || initialMessages;
    } catch {
      return initialMessages;
    }
  });

  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [status, setStatus] = useState("SYSTEM ONLINE");
  const recognitionRef = useRef(null);
  const endRef = useRef(null);

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  useEffect(() => {
    localStorage.setItem("jarvis_messages", JSON.stringify(messages));
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setListening(true);
      setStatus("LISTENING...");
    };

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(transcript);
    };

    recognition.onerror = (event) => {
      console.error(event.error);
      setListening(false);
      setStatus(
        event.error === "not-allowed"
          ? "MICROPHONE PERMISSION DENIED"
          : "VOICE INPUT ERROR"
      );
    };

    recognition.onend = () => {
      setListening(false);
      setStatus("SYSTEM ONLINE");
    };

    recognitionRef.current = recognition;

    return () => recognition.stop();
  }, [SpeechRecognition]);

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    setStatus("SYSTEM ONLINE");
  };

  const speak = (text) => {
    if (!voiceEnabled || !("speechSynthesis" in window)) return;

    stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 0.9;
    utterance.volume = 1;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /en-IN/i.test(v.lang)) ||
      voices.find((v) => /en-US/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang));

    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => {
      setSpeaking(true);
      setStatus("JARVIS SPEAKING...");
    };
    utterance.onend = () => {
      setSpeaking(false);
      setStatus("SYSTEM ONLINE");
    };
    utterance.onerror = () => {
      setSpeaking(false);
      setStatus("SYSTEM ONLINE");
    };

    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    if (!SpeechRecognition) {
      setStatus("USE CHROME OR EDGE FOR VOICE INPUT");
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    stopSpeaking();
    setInput("");
    recognitionRef.current?.start();
  };

  const quickCommand = (text) => {
    setInput(text);
  };

  const sendMessage = async (messageOverride = null) => {
    const message = (messageOverride ?? input).trim();
    if (!message || thinking) return;

    stopSpeaking();
    setInput("");
    setStatus("PROCESSING...");

    const userMessage = { role: "user", content: message };
    const historyForApi = messages;

    setMessages((prev) => [...prev, userMessage]);
    setThinking(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          history: historyForApi,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to contact JARVIS.");
      }

      const assistantMessage = {
        role: "assistant",
        content: data.reply,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      speak(data.reply);
      setStatus("SYSTEM ONLINE");
    } catch (error) {
      const errorMessage = {
        role: "assistant",
        content: `I encountered an error: ${error.message}`,
      };
      setMessages((prev) => [...prev, errorMessage]);
      speak(errorMessage.content);
      setStatus("CONNECTION ERROR");
    } finally {
      setThinking(false);
    }
  };

  const clearChat = () => {
    stopSpeaking();
    setMessages(initialMessages);
    localStorage.removeItem("jarvis_messages");
    setStatus("MEMORY CLEARED");
    setTimeout(() => setStatus("SYSTEM ONLINE"), 1000);
  };

  const getTime = () => {
    const now = new Date();
    return `The current time is ${now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}.`;
  };

  const getDate = () => {
    const now = new Date();
    return `Today is ${now.toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    })}.`;
  };

  const handleQuickAction = (action) => {
    if (action === "time") {
      const answer = getTime();
      setMessages((prev) => [
        ...prev,
        { role: "user", content: "What time is it?" },
        { role: "assistant", content: answer },
      ]);
      speak(answer);
    } else if (action === "date") {
      const answer = getDate();
      setMessages((prev) => [
        ...prev,
        { role: "user", content: "What is today's date?" },
        { role: "assistant", content: answer },
      ]);
      speak(answer);
    } else if (action === "clear") {
      clearChat();
    }
  };

  return (
    <div className="app-shell">
      <div className="grid-overlay" />

      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Bot size={24} /></div>
          <div>
            <div className="brand-name">JARVIS</div>
            <div className="brand-sub">PERSONAL AI SYSTEM</div>
          </div>
        </div>

        <div className="system-status">
          <span className="status-dot" />
          {status}
        </div>

        <div className="top-actions">
          <button
            className="icon-button"
            title={voiceEnabled ? "Mute voice" : "Enable voice"}
            onClick={() => {
              if (voiceEnabled) stopSpeaking();
              setVoiceEnabled((v) => !v);
            }}
          >
            {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button className="icon-button" title="Clear conversation" onClick={clearChat}>
            <Trash2 size={18} />
          </button>
        </div>
      </header>

      <main className="main-layout">
        <aside className="side-panel">
          <div className="panel-card">
            <div className="panel-title">
              <Activity size={16} /> SYSTEM
            </div>
            <div className="metric">
              <span>Core</span><strong>ONLINE</strong>
            </div>
            <div className="metric">
              <span>Voice</span><strong>{SpeechRecognition ? "READY" : "LIMITED"}</strong>
            </div>
            <div className="metric">
              <span>AI</span><strong>CONNECTED</strong>
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-title">
              <Sparkles size={16} /> QUICK ACTIONS
            </div>
            <button className="quick-button" onClick={() => handleQuickAction("time")}>
              <Clock3 size={16} /> Current time
            </button>
            <button className="quick-button" onClick={() => handleQuickAction("date")}>
              <Calendar size={16} /> Today's date
            </button>
            <button
              className="quick-button"
              onClick={() => quickCommand("Give me a short productivity tip.")}
            >
              <Sparkles size={16} /> Productivity tip
            </button>
          </div>

          <div className="panel-card mini-help">
            <div className="panel-title"><Settings2 size={16} /> COMMANDS</div>
            <p>“Explain Java in simple words.”</p>
            <p>“Help me prepare for an interview.”</p>
            <p>“Give me a 30-day coding plan.”</p>
          </div>
        </aside>

        <section className="assistant-area">
          <div className={`orb-container ${listening ? "listening" : ""} ${thinking ? "thinking" : ""} ${speaking ? "speaking" : ""}`}>
            <div className="orbit orbit-a" />
            <div className="orbit orbit-b" />
            <div className="orbit orbit-c" />
            <div className="core-glow" />
            <button className="jarvis-orb" onClick={toggleListening} aria-label="Voice input">
              {listening ? <MicOff size={42} /> : <Mic size={42} />}
            </button>
          </div>

          <div className="voice-caption">
            {listening
              ? "Listening — speak now"
              : thinking
              ? "Thinking..."
              : speaking
              ? "Speaking — click stop to interrupt"
              : "Click the orb and talk to JARVIS"}
          </div>

          <div className="chat-window">
            {messages.map((msg, index) => (
              <div key={index} className={`message-row ${msg.role}`}>
                <div className="message-avatar">
                  {msg.role === "assistant" ? <Bot size={15} /> : "YOU"}
                </div>
                <div className="message-bubble">{msg.content}</div>
              </div>
            ))}
            {thinking && (
              <div className="message-row assistant">
                <div className="message-avatar"><Bot size={15} /></div>
                <div className="message-bubble typing">
                  <span /> <span /> <span />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="composer">
            <button
              className={`mic-small ${listening ? "active" : ""}`}
              onClick={toggleListening}
              title="Speak"
            >
              {listening ? <MicOff size={19} /> : <Mic size={19} />}
            </button>

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
              placeholder="Speak or type a command..."
            />

            {speaking ? (
              <button className="send-button stop" onClick={stopSpeaking} title="Stop speaking">
                <Square size={18} />
              </button>
            ) : (
              <button className="send-button" onClick={() => sendMessage()} title="Send">
                <Send size={18} />
              </button>
            )}
          </div>
        </section>
      </main>

      <footer>
        <span>JARVIS v1.0</span>
        <span>VOICE-FIRST AI ASSISTANT</span>
        <span>LOCAL UI • SECURE API KEY</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
