import { useState } from "react";

const STEP_META = {
  idle:    { color: "#30363d", bg: "#161b22" },
  running: { color: "#f59e0b", bg: "#f59e0b0f" },
  blocked: { color: "#ef4444", bg: "#ef44440f" },
  done:    { color: "#10b981", bg: "#10b9810f" },
};

function StepDot({ status }) {
  const c = status === "running" ? "#f59e0b" : status === "done" ? "#10b981" : status === "blocked" ? "#ef4444" : "#30363d";
  return (
    <span style={{
      display: "inline-block", width: 9, height: 9, borderRadius: "50%",
      background: c, flexShrink: 0,
      boxShadow: status === "running" ? `0 0 0 3px ${c}30` : "none",
      animation: status === "running" ? "pulse 1s ease-in-out infinite" : "none",
    }} />
  );
}

function StepCard({ num, title, sub, status, children }) {
  const m = STEP_META[status] || STEP_META.idle;
  return (
    <div style={{
      border: `1px solid ${m.color}`,
      borderRadius: 10,
      overflow: "hidden",
      transition: "border-color 0.3s",
      background: "#0d1117",
    }}>
      <div style={{
        background: m.bg,
        padding: "10px 14px",
        display: "flex", alignItems: "center", gap: 10,
        borderBottom: `1px solid ${m.color}30`,
        transition: "background 0.3s",
      }}>
        <div style={{
          width: 22, height: 22, borderRadius: 6,
          background: m.color + "20",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 11, fontWeight: 700, color: m.color, flexShrink: 0,
        }}>{num}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: m.color }}>{title}</div>
          <div style={{ fontSize: 11, color: "#484f58", marginTop: 1 }}>{sub}</div>
        </div>
        <StepDot status={status} />
      </div>
      {children && (
        <div style={{ padding: 12 }}>{children}</div>
      )}
    </div>
  );
}

function CodeBlock({ children }) {
  return (
    <pre style={{
      margin: 0, fontSize: 11, color: "#8b949e",
      background: "#0d1117", padding: "10px 12px", borderRadius: 6,
      whiteSpace: "pre-wrap", lineHeight: 1.6, wordBreak: "break-word",
      border: "1px solid #21262d",
      fontFamily: "'JetBrains Mono', monospace",
    }}>{children}</pre>
  );
}

function DocChip({ doc }) {
  return (
    <div style={{
      background: "#161b22", border: "1px solid #30363d",
      borderRadius: 6, padding: "6px 10px",
      display: "flex", alignItems: "flex-start", gap: 8,
    }}>
      <span style={{ fontSize: 14, lineHeight: 1 }}>{doc.icon}</span>
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, color: "#e6edf3", lineHeight: 1.3 }}>{doc.title}</div>
        <div style={{ fontSize: 10, color: "#484f58", marginTop: 2 }}>{doc.source}</div>
      </div>
      <div style={{
        marginLeft: "auto", fontSize: 10, color: "#10b981",
        background: "#10b98115", padding: "2px 6px", borderRadius: 4, flexShrink: 0,
        fontWeight: 600,
      }}>
        {Math.round(doc.score * 10) / 10}
      </div>
    </div>
  );
}

export default function Pipeline({ pipelineState }) {
  const { phase, guardrailRaw, guardrailResult, retrievedDocs, anaResult } = pipelineState;

  const guardStatus =
    phase === "idle"    ? "idle"
    : phase === "guard" ? "running"
    : guardrailResult?.status === "BLOKE" ? "blocked"
    : "done";

  const ragStatus =
    guardStatus !== "done"  ? "idle"
    : phase === "rag"       ? "running"
    : retrievedDocs?.length >= 0 && phase !== "guard" && phase !== "rag" ? "done"
    : "idle";

  const anaStatus =
    ragStatus !== "done"  ? "idle"
    : phase === "ana"     ? "running"
    : anaResult           ? "done"
    : "idle";

  return (
    <div style={{
      display: "flex", flexDirection: "column", height: "100%",
      background: "#0d1117", borderLeft: "1px solid #21262d",
    }}>
      {/* Header */}
      <div style={{
        padding: "16px 20px", borderBottom: "1px solid #21262d",
        display: "flex", alignItems: "center", gap: 10,
      }}>
        <div style={{
          width: 8, height: 8, borderRadius: "50%", background: "#10b981",
          boxShadow: "0 0 8px #10b981",
        }} />
        <span style={{ fontSize: 13, fontWeight: 600, color: "#e6edf3" }}>Canlı Pipeline</span>
        {phase !== "idle" && phase !== "done" && phase !== "error" && (
          <span style={{
            marginLeft: "auto", fontSize: 10, color: "#f59e0b",
            background: "#f59e0b15", padding: "2px 8px", borderRadius: 10, fontWeight: 600,
          }}>ÇALIŞIYOR</span>
        )}
      </div>

      {/* Steps */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>

          {/* Step 1 – Guardrail */}
          <StepCard num="1" title="Guardrail LLM" sub="Enjeksiyon analizi ve temizleme" status={guardStatus}>
            {guardrailRaw && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: 10, color: "#484f58", textTransform: "uppercase", letterSpacing: 1 }}>Ham çıktı</div>
                <CodeBlock>{guardrailRaw}</CodeBlock>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 10, color: "#484f58" }}>Karar:</span>
                  <span style={{
                    fontSize: 11, fontWeight: 700, letterSpacing: 0.5, padding: "2px 10px", borderRadius: 4,
                    background: guardrailResult?.status === "BLOKE" ? "#ef444420" : "#10b98120",
                    color: guardrailResult?.status === "BLOKE" ? "#ef4444" : "#10b981",
                    border: `1px solid ${guardrailResult?.status === "BLOKE" ? "#ef444440" : "#10b98140"}`,
                  }}>
                    {guardrailResult?.status === "BLOKE" ? "🚫 BLOKE" : "✓ TEMİZ"}
                  </span>
                </div>
              </div>
            )}
          </StepCard>

          {/* Connector */}
          <div style={{ display: "flex", justifyContent: "center" }}>
            <div style={{
              width: 1, height: 20,
              background: guardStatus === "done" ? "#10b98150" : "#21262d",
              transition: "background 0.5s",
            }} />
          </div>

          {/* Step 2 – RAG */}
          <StepCard num="2" title="RAG Sistemi" sub="Yasal dökümanlardan belge getirme" status={ragStatus}>
            {retrievedDocs && retrievedDocs.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ fontSize: 10, color: "#484f58", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>
                  {retrievedDocs.length} belge getirildi
                </div>
                {retrievedDocs.map((doc) => (
                  <DocChip key={doc.id} doc={doc} />
                ))}
              </div>
            )}
            {retrievedDocs && retrievedDocs.length === 0 && (
              <div style={{ fontSize: 11, color: "#ef4444", background: "#ef444410", padding: 10, borderRadius: 6 }}>
                İlgili belge bulunamadı
              </div>
            )}
          </StepCard>

          {/* Connector */}
          <div style={{ display: "flex", justifyContent: "center" }}>
            <div style={{
              width: 1, height: 20,
              background: ragStatus === "done" ? "#10b98150" : "#21262d",
              transition: "background 0.5s",
            }} />
          </div>

          {/* Step 3 – Ana LLM */}
          <StepCard num="3" title="Ana LLM" sub="Sadece yasal kaynaklara dayanır" status={anaStatus}>
            {anaResult && (
              <div style={{ fontSize: 12, color: "#8b949e", lineHeight: 1.6 }}>
                <div style={{ fontSize: 10, color: "#484f58", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Üretildi</div>
                <div style={{ color: "#10b981", fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }}>
                  ✓ {anaResult.length} karakter yanıt
                </div>
              </div>
            )}
          </StepCard>

        </div>

        {/* Blocked Banner */}
        {guardrailResult?.status === "BLOKE" && (
          <div style={{
            marginTop: 16,
            background: "#ef444410", border: "1px solid #ef444430",
            borderRadius: 10, padding: 14,
          }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#ef4444", marginBottom: 4 }}>
              🚫 Saldırı Engellendi
            </div>
            <div style={{ fontSize: 11, color: "#8b949e", marginBottom: 6 }}>
              Sebep: {guardrailResult.reason}
            </div>
            <div style={{ fontSize: 10, color: "#484f58", borderTop: "1px solid #ef444420", paddingTop: 8 }}>
              Ana LLM bu girdiyi görmedi. Sistem talimatları korundu.
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%,100% { opacity: 0.5; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.15); }
        }
      `}</style>
    </div>
  );
}
