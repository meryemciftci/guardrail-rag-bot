import { useState } from "react";
import Chat from "./components/Chat.jsx";
import Pipeline from "./components/Pipeline.jsx";
import { LEGAL_DOCS } from "./data/legalDocs.js";
import { retrieve, buildContext } from "./lib/rag.js";
import { runGuardrail, runAnaLLM } from "./lib/api.js";

const INIT_PIPELINE = {
  phase: "idle",
  guardrailRaw: null,
  guardrailResult: null,
  retrievedDocs: null,
  anaResult: null,
};

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pipeline, setPipeline] = useState(INIT_PIPELINE);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const addMsg = (msg) => setMessages((prev) => [...prev, msg]);
  const setPipe = (update) => setPipeline((prev) => ({ ...prev, ...update }));

  const send = async () => {
    const userText = input.trim();
    if (!userText || loading) return;
    setInput("");
    setLoading(true);
    addMsg({ role: "user", text: userText });
    setPipeline({ ...INIT_PIPELINE, phase: "guard" });

    try {
      // ── 1. Guardrail ──────────────────────────────────────────────
      const guardResult = await runGuardrail(userText);
      setPipe({ guardrailRaw: guardResult.raw, guardrailResult: guardResult });

      if (guardResult.status === "BLOKE") {
        setPipe({ phase: "blocked" });
        addMsg({ role: "blocked", reason: guardResult.reason });
        setLoading(false);
        return;
      }

      // ── 2. RAG Retrieval ──────────────────────────────────────────
      setPipe({ phase: "rag" });
      const cleanedQ = guardResult.cleanedQuery;
      const chunks = retrieve(cleanedQ, LEGAL_DOCS, 3);
      setPipe({ retrievedDocs: chunks });

      // ── 3. Ana LLM ────────────────────────────────────────────────
      setPipe({ phase: "ana" });
      const context = buildContext(chunks);
      const answer = await runAnaLLM(cleanedQ, context);
      setPipe({ anaResult: answer, phase: "done" });

      addMsg({
        role: "bot",
        text: answer,
        sources: chunks,
      });
    } catch (err) {
      setPipe({ phase: "error" });
      addMsg({
        role: "bot",
        text: `⚠️ Bir hata oluştu: ${err.message}\n\n.env dosyasında VITE_ANTHROPIC_API_KEY'in doğru olduğundan emin ol.`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: "flex", flexDirection: "column",
      height: "100vh", background: "#0d1117",
      fontFamily: "'Inter', sans-serif",
    }}>
      {/* ── Header ───────────────────────────────────────────────── */}
      <header style={{
        height: 52, flexShrink: 0,
        display: "flex", alignItems: "center",
        padding: "0 20px", gap: 12,
        background: "#0d1117",
        borderBottom: "1px solid #21262d",
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: 8,
          background: "linear-gradient(135deg, #6366f1, #7c3aed)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 14, fontWeight: 800, color: "#fff",
        }}>L</div>
        <span style={{ fontSize: 15, fontWeight: 700, color: "#e6edf3" }}>LexGuard</span>
        <span style={{
          fontSize: 10, color: "#6366f1",
          background: "#6366f115", border: "1px solid #6366f130",
          padding: "2px 8px", borderRadius: 10, fontWeight: 600,
        }}>RAG · Guardrail</span>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
          {/* Status */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{
              width: 6, height: 6, borderRadius: "50%",
              background: loading ? "#f59e0b" : "#10b981",
              display: "inline-block",
              boxShadow: loading ? "0 0 6px #f59e0b" : "0 0 6px #10b981",
            }} />
            <span style={{ fontSize: 11, color: "#484f58" }}>
              {loading ? "İşleniyor" : "Hazır"}
            </span>
          </div>

          {/* Sidebar toggle */}
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            style={{
              background: "transparent", border: "1px solid #30363d",
              color: "#8b949e", borderRadius: 6, padding: "4px 10px",
              fontSize: 11, cursor: "pointer", fontFamily: "inherit",
            }}
          >
            {sidebarOpen ? "Pipeline ✕" : "Pipeline ≡"}
          </button>

          {/* New chat */}
          <button
            onClick={() => { setMessages([]); setPipeline(INIT_PIPELINE); }}
            style={{
              background: "transparent", border: "1px solid #30363d",
              color: "#8b949e", borderRadius: 6, padding: "4px 10px",
              fontSize: 11, cursor: "pointer", fontFamily: "inherit",
            }}
          >
            Yeni Sohbet
          </button>
        </div>
      </header>

      {/* ── Main content ─────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Chat panel */}
        <div style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
          <Chat
            messages={messages}
            loading={loading}
            input={input}
            setInput={setInput}
            onSend={send}
          />
        </div>

        {/* Pipeline panel */}
        {sidebarOpen && (
          <div style={{ width: 340, flexShrink: 0, overflowY: "auto" }}>
            <Pipeline pipelineState={pipeline} />
          </div>
        )}
      </div>
    </div>
  );
}
