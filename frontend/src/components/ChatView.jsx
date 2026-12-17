import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Anchor,
  Check,
  Compass,
  Copy,
  Download,
  Edit2,
  FileText,
  Film,
  Image as ImageIcon,
  Mic,
  Music,
  PanelRightClose,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { CompassRose, DevilFruitIllustration, HakiIllustration } from "../assets/illustrations";
import { buildApiUrl, buildAuthAssetUrl, getAuthToken, authFetch } from "../config/api";
import { POWER_ABILITIES } from "./world/PowerSelectorPanel";

const ACCEPTED_EXTENSIONS = new Set([
  ".jpg", ".jpeg", ".png", ".webp",
  ".mp4", ".webm", ".mov",
  ".mp3", ".wav", ".m4a", ".ogg",
  ".pdf", ".txt", ".docx", ".csv", ".xlsx",
]);

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExtension(filename) {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.slice(idx).toLowerCase() : "";
}

function renderInlineMarkdown(text) {
  if (!text) return null;
  const parts = [];
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  let lastIndex = 0;
  let match;
  let key = 0;
  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code key={key++} className="md-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(token);
      if (linkMatch) {
        parts.push(
          <a key={key++} href={linkMatch[2]} target="_blank" rel="noreferrer" className="md-link">
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = tokenRegex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function MarkdownCodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="md-code-block">
      <div className="md-code-head">
        <span>{lang || "code"}</span>
        <button type="button" onClick={handleCopy} className="md-copy-code-btn">
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function MarkdownContent({ content }) {
  const blocks = useMemo(() => {
    const raw = String(content || "");
    const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    const segments = [];
    let lastIndex = 0;
    let match;
    while ((match = fenceRegex.exec(raw)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ type: "text", value: raw.slice(lastIndex, match.index) });
      }
      segments.push({ type: "code", lang: match[1] || "text", value: match[2].replace(/\n$/, "") });
      lastIndex = fenceRegex.lastIndex;
    }
    if (lastIndex < raw.length) {
      segments.push({ type: "text", value: raw.slice(lastIndex) });
    }
    return segments;
  }, [content]);

  return (
    <div className="md-content">
      {blocks.map((block, bIdx) => {
        if (block.type === "code") {
          return <MarkdownCodeBlock key={bIdx} lang={block.lang} code={block.value} />;
        }
        const lines = block.value.split("\n");
        const elements = [];
        let listItems = [];
        let listType = null;

        const flushList = () => {
          if (listItems.length === 0) return;
          if (listType === "ol") {
            elements.push(
              <ol key={`ol-${bIdx}-${elements.length}`} className="md-list">
                {listItems.map((item, idx) => (
                  <li key={idx}>{renderInlineMarkdown(item)}</li>
                ))}
              </ol>
            );
          } else {
            elements.push(
              <ul key={`ul-${bIdx}-${elements.length}`} className="md-list">
                {listItems.map((item, idx) => (
                  <li key={idx}>{renderInlineMarkdown(item)}</li>
                ))}
              </ul>
            );
          }
          listItems = [];
          listType = null;
        };

        lines.forEach((line, lIdx) => {
          const trimmed = line.trim();
          const bulletMatch = /^[-*•]\s+(.+)$/.exec(trimmed);
          const orderedMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
          const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
          const quoteMatch = /^>\s*(.+)$/.exec(trimmed);

          if (bulletMatch) {
            if (listType === "ol") flushList();
            listType = "ul";
            listItems.push(bulletMatch[1]);
          } else if (orderedMatch) {
            if (listType === "ul") flushList();
            listType = "ol";
            listItems.push(orderedMatch[1]);
          } else {
            flushList();
            if (!trimmed) {
              elements.push(<div key={`sp-${bIdx}-${lIdx}`} className="md-spacer" />);
            } else if (headingMatch) {
              const level = headingMatch[1].length;
              elements.push(
                <div key={`h-${bIdx}-${lIdx}`} className={`md-heading md-h${level}`}>
                  {renderInlineMarkdown(headingMatch[2])}
                </div>
              );
            } else if (quoteMatch) {
              elements.push(
                <blockquote key={`q-${bIdx}-${lIdx}`} className="md-blockquote">
                  {renderInlineMarkdown(quoteMatch[1])}
                </blockquote>
              );
            } else {
              elements.push(
                <p key={`p-${bIdx}-${lIdx}`} className="md-paragraph">
                  {renderInlineMarkdown(line)}
                </p>
              );
            }
          }
        });
        flushList();
        return <div key={bIdx}>{elements}</div>;
      })}
    </div>
  );
}

export function RightPanel({ powers, bounty, setRightOpen, setPage }) {
  const fruit = powers.find(p => p.type === "devil_fruit" && p.equipped);
  const haki = powers.find(p => p.type === "haki" && p.equipped);

  return (
    <aside className="right-panel">
      <div className="panel-heading">
        <span>Captain&apos;s Helm</span>
        <button onClick={() => setRightOpen(false)} aria-label="Close captain's panel">
          <PanelRightClose size={16} />
        </button>
      </div>

      <div className="bounty-mini">
        <small>ACTIVE BOUNTY</small>
        <strong>฿ {Number(bounty || 0).toLocaleString()}</strong>
      </div>

      <div className="loadout-card">
        <small>DEVIL FRUIT</small>
        <div className="power-orb">
          {fruit ? <DevilFruitIllustration id={fruit.id} size={44} /> : <CompassRose size={30} />}
        </div>
        <strong>{fruit?.name || "Unawakened"}</strong>
        <p>{fruit ? `${fruit.category} · Active` : "Visit the Encyclopedia to unlock a fruit"}</p>
      </div>

      <div className="loadout-card compact">
        <small>HAKI DISCIPLINE</small>
        <div className="haki-mini-row">
          {haki ? <HakiIllustration id={haki.id} size={32} /> : <Shield size={20} />}
          <strong>{haki?.name || "No Haki equipped"}</strong>
        </div>
      </div>

      <div className="quick-actions">
        <small>SHIP&apos;S COMPASS</small>
        <button onClick={() => setPage("fruits")}>
          <Compass size={15} /> Devil Fruit Encyclopedia
        </button>
        <button onClick={() => setPage("haki")}>
          <Sparkles size={15} /> Train Haki
        </button>
        <button onClick={() => setPage("profile")}>
          <Anchor size={15} /> Wanted Poster
        </button>
      </div>
    </aside>
  );
}

const WELCOME_MESSAGE = {
  role: "assistant",
  content: "Welcome aboard the Thousand Sunny. The Log Pose is steady—what course shall we chart today?",
};

export default function ChatView({
  powers,
  setPage,
  api,
  activeConversationId,
  onConversationChange,
  embedded = false,
  onLoadingChange,
  externalAbility,
  onAbilityChange,
  notify,
}) {
  const reduced = useReducedMotion();
  const equipped = powers.filter(p => p.equipped);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState(activeConversationId || null);
  const [loading, setLoading] = useState(false);
  const [internalAbility, setInternalAbility] = useState(null);
  const ability = externalAbility !== undefined ? externalAbility : internalAbility;
  const setAbility = onAbilityChange || setInternalAbility;
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  const [copiedMsgIndex, setCopiedMsgIndex] = useState(null);
  const [editingIdx, setEditingIdx] = useState(null);
  const [editDraft, setEditDraft] = useState("");
  const [voicePrefs, setVoicePrefs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("grand-line-voice-prefs") || "{}");
      return {
        ttsEnabled: Boolean(saved.ttsEnabled),
        autoPlay: Boolean(saved.autoPlay),
        voice: saved.voice || "",
        speed: Number(saved.speed) || 1.0,
      };
    } catch {
      return { ttsEnabled: false, autoPlay: false, voice: "", speed: 1.0 };
    }
  });
  const [voices, setVoices] = useState([]);
  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [isPaused, setIsPaused] = useState(false);

  const mediaRecorderRef = useRef(null);
  const recordChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const audioPlayerRef = useRef(null);
  const fileInputRef = useRef(null);
  const endRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("grand-line-voice-prefs", JSON.stringify(voicePrefs));
  }, [voicePrefs]);

  useEffect(() => {
    api("/voice/voices")
      .then(data => setVoices(data.voices || []))
      .catch(() => {});
  }, [api]);

  const stopPlayback = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    setSpeakingIndex(null);
    setIsPaused(false);
  };

  const speakMessage = async (text, index) => {
    if (!text?.trim()) return;
    if (speakingIndex === index && audioPlayerRef.current) {
      if (isPaused) {
        audioPlayerRef.current.play();
        setIsPaused(false);
      } else {
        audioPlayerRef.current.pause();
        setIsPaused(true);
      }
      return;
    }
    stopPlayback();
    setSpeakingIndex(index);
    try {
      const res = await authFetch("/api/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          voice: voicePrefs.voice || null,
          speed: voicePrefs.speed,
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        let detail = "Speech generation failed.";
        try {
          detail = JSON.parse(errText)?.detail || detail;
        } catch {
          // keep default
        }
        throw new Error(detail);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioPlayerRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setSpeakingIndex(null);
        setIsPaused(false);
      };
      await audio.play();
    } catch (err) {
      setUploadError(err.message || "Could not play voice response.");
      setSpeakingIndex(null);
    }
  };

  const startRecording = async () => {
    setUploadError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setUploadError("Microphone recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordChunksRef.current = [];
      recorder.ondataavailable = e => {
        if (e.data.size > 0) recordChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(recordChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size === 0) {
          setUploadError("Recording was empty.");
          return;
        }
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => setRecordSeconds(s => s + 1), 1000);
    } catch (err) {
      setUploadError(err.name === "NotAllowedError" ? "Microphone permission denied." : "Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const cancelRecording = () => {
    stopRecording();
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl("");
    setRecordSeconds(0);
  };

  const transcribeRecording = async () => {
    if (!recordedBlob || transcribing) return;
    setTranscribing(true);
    setUploadError("");
    try {
      const formData = new FormData();
      formData.append("file", recordedBlob, "recording.webm");
      const res = await authFetch("/api/voice/transcribe", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const errText = await res.text();
        let detail = "Transcription failed.";
        try {
          detail = JSON.parse(errText)?.detail || detail;
        } catch {
          // keep default
        }
        throw new Error(detail);
      }
      const data = await res.json();
      if (data.text) {
        setInput(old => (old ? `${old} ${data.text}` : data.text));
        notify?.("Voice transcribed into prompt.", "success");
      }
      cancelRecording();
    } catch (err) {
      setUploadError(err.message || "Transcription failed.");
    } finally {
      setTranscribing(false);
    }
  };

  useEffect(() => {
    if (!activeConversationId) return;
    let cancelled = false;
    api(`/conversations/${activeConversationId}`)
      .then(data => {
        if (cancelled) return;
        setConversationId(data.id);
        setMessages(data.messages?.length ? data.messages : [WELCOME_MESSAGE]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeConversationId, api]);

  const fruit = equipped.find(p => p.type === "devil_fruit");
  const haki = equipped.find(p => p.type === "haki");
  const style = equipped.find(p => p.type === "other");
  const fruitId = fruit?.id || null;
  const hakiId = haki?.id || null;
  const styleId = style?.id || null;

  const abilities = useMemo(() => {
    const items = [];
    if (fruitId && POWER_ABILITIES[fruitId]) {
      POWER_ABILITIES[fruitId].forEach(ab => items.push([ab.id, ab.label]));
    }
    if (hakiId && POWER_ABILITIES[hakiId]) {
      POWER_ABILITIES[hakiId].forEach(ab => items.push([ab.id, ab.label]));
    }
    if (styleId && POWER_ABILITIES[styleId]) {
      POWER_ABILITIES[styleId].forEach(ab => items.push([ab.id, ab.label]));
    }
    return items;
  }, [fruitId, hakiId, styleId]);

  const activeAbilityLabel = useMemo(
    () => abilities.find(([id]) => id === ability)?.[1] || ability,
    [abilities, ability]
  );

  useEffect(() => {
    onLoadingChange?.(loading);
  }, [loading, onLoadingChange]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }, [messages, loading, reduced]);

  const triggerFilePicker = accept => {
    setAttachMenuOpen(false);
    setUploadError("");
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const uploadWithProgress = formData => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", buildApiUrl("/api/attachments/upload"));
      const token = getAuthToken();
      if (token) {
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      }
      xhr.upload.onprogress = event => {
        if (event.lengthComputable) {
          setUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch {
            reject(new Error("Invalid server response after upload."));
          }
        } else {
          let detail = `Upload failed (${xhr.status}).`;
          try {
            const parsed = JSON.parse(xhr.responseText);
            if (parsed?.detail) detail = parsed.detail;
          } catch {
            // keep default
          }
          reject(new Error(detail));
        }
      };
      xhr.onerror = () => reject(new Error("Network error during upload."));
      xhr.send(formData);
    });
  };

  const handleFileSelected = async event => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const unsupported = files.filter(f => !ACCEPTED_EXTENSIONS.has(getFileExtension(f.name)));
    if (unsupported.length > 0) {
      setUploadError(
        `Unsupported file format: ${unsupported.map(f => f.name).join(", ")}. Supported: images (JPG/PNG/WEBP), video (MP4/WEBM/MOV), audio (MP3/WAV/M4A/OGG), and documents (PDF/TXT/DOCX/CSV/XLSX).`
      );
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadError("");
    try {
      const formData = new FormData();
      if (conversationId) formData.append("conversation_id", String(conversationId));
      for (const file of files) {
        formData.append("files", file);
      }
      const data = await uploadWithProgress(formData);
      if (data.conversation_id && !conversationId) {
        setConversationId(data.conversation_id);
        onConversationChange?.(data.conversation_id);
      }
      setPendingAttachments(old => [...old, ...(data.attachments || [])]);
      if ((data.attachments || []).some(a => a.media_type === "video")) {
        notify?.("Video uploaded: visual frames will be analyzed (spoken audio requires Voice Recorder).", "info");
      }
    } catch (err) {
      setUploadError(err.message || "Failed to upload attachment.");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const removePendingAttachment = async attId => {
    setPendingAttachments(old => old.filter(a => a.id !== attId));
    try {
      await api(`/attachments/${attId}`, { method: "DELETE" });
    } catch {
      // ignore if already removed
    }
  };

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setLoading(false);
      notify?.("Transmission stopped.", "info");
    }
  };

  const runChatRequest = async ({
    messageText,
    attachmentsList = [],
    replaceFromMessageId = null,
    truncateIndex = null,
    retryPayload = null,
  }) => {
    if (loading || uploading) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (truncateIndex !== null) {
      setMessages(old => [
        ...old.slice(0, truncateIndex),
        { role: "user", content: messageText, attachments: attachmentsList },
      ]);
    } else {
      setMessages(old => [...old, { role: "user", content: messageText, attachments: attachmentsList }]);
    }

    setLoading(true);
    try {
      const result = await api("/chat", {
        method: "POST",
        signal: controller.signal,
        body: JSON.stringify({
          message: messageText,
          conversation_id: conversationId,
          power_ids: equipped.map(p => p.id),
          ability,
          attachment_ids: attachmentsList.map(a => a.id),
          replace_from_message_id: replaceFromMessageId,
        }),
      });
      setConversationId(result.conversation_id);
      onConversationChange?.(result.conversation_id);

      setMessages(old => {
        const next = [...old];
        for (let i = next.length - 1; i >= 0; i--) {
          if (next[i].role === "user" && !next[i].id && result.user_message_id) {
            next[i] = { ...next[i], id: result.user_message_id };
            break;
          }
        }
        next.push({
          id: result.assistant_message_id,
          role: "assistant",
          content: result.message,
        });
        return next;
      });

      if (voicePrefs.ttsEnabled && voicePrefs.autoPlay && result.message) {
        speakMessage(result.message, messages.length + 1);
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        setMessages(old => [
          ...old,
          { role: "assistant", content: "*Transmission cancelled by Captain.*", isError: false },
        ]);
      } else {
        let detail = "Den Den Mushi signal lost. Confirm the backend server and AI provider are running.";
        try {
          const parsed = JSON.parse(err.message);
          if (parsed?.detail) detail = parsed.detail;
        } catch {
          if (err?.message) detail = err.message;
        }
        setMessages(old => [
          ...old,
          {
            role: "assistant",
            content: detail,
            isError: true,
            retryData: retryPayload || { messageText, attachmentsList },
          },
        ]);
      }
    } finally {
      abortControllerRef.current = null;
      setLoading(false);
    }
  };

  const send = async () => {
    const text = input.trim();
    if ((!text && pendingAttachments.length === 0) || loading || uploading) return;
    const sentAttachments = [...pendingAttachments];
    setInput("");
    setPendingAttachments([]);
    await runChatRequest({ messageText: text, attachmentsList: sentAttachments });
  };

  const handleCopyMessage = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text || "");
      setCopiedMsgIndex(idx);
      window.setTimeout(() => setCopiedMsgIndex(curr => (curr === idx ? null : curr)), 1600);
    } catch {
      notify?.("Could not copy message to clipboard.", "error");
    }
  };

  const handleRegenerate = async assistantIndex => {
    if (loading) return;
    let userIndex = -1;
    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        userIndex = i;
        break;
      }
    }
    if (userIndex < 0) return;
    const targetUser = messages[userIndex];
    const replaceId = targetUser.id || messages[assistantIndex]?.id || null;
    await runChatRequest({
      messageText: targetUser.content,
      attachmentsList: targetUser.attachments || [],
      replaceFromMessageId: conversationId ? replaceId : null,
      truncateIndex: userIndex,
    });
  };

  const handleSaveEditAndResend = async userIndex => {
    const trimmed = editDraft.trim();
    if (!trimmed || loading) return;
    const targetUser = messages[userIndex];
    setEditingIdx(null);
    setEditDraft("");
    await runChatRequest({
      messageText: trimmed,
      attachmentsList: targetUser.attachments || [],
      replaceFromMessageId: conversationId && targetUser.id ? targetUser.id : null,
      truncateIndex: userIndex,
    });
  };

  const onKeyDown = event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

  const startNewVoyage = () => {
    setConversationId(null);
    setEditingIdx(null);
    setMessages([{ role: "assistant", content: "A fresh Log Pose route is open. Where shall we sail?" }]);
  };

  const Wrapper = embedded ? "div" : "main";

  return (
    <Wrapper className={`chat-page ${embedded ? "chat-page-embedded" : ""}`}>
      {!embedded && (
        <header className="chat-header">
          <div className="chat-header-meta">
            <div className="ship-badge">
              <CompassRose size={18} />
              <span>GRAND LINE · QUARTERDECK</span>
            </div>
            <strong>
              {fruit?.name || "Unawakened"} <span>+</span> {haki?.name || "No Haki"}
            </strong>
          </div>
          <button className="clear-chat-btn" onClick={startNewVoyage}>
            New Voyage
          </button>
        </header>
      )}

      <div className="messages">
        {messages.map((message, index) => (
          <motion.div
            key={`${message.id || "local"}-${index}`}
            className={`message ${message.role} ${message.isError ? "is-error" : ""}`}
            initial={reduced ? false : { y: 10, opacity: 0, scale: fruit?.id === "gomu" ? 0.96 : 1 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={
              fruit?.id === "gomu" && !reduced
                ? { type: "spring", stiffness: 360, damping: 20 }
                : { duration: 0.2 }
            }
          >
            {message.role === "assistant" && (
              <div className="assistant-avatar" title="Ship Navigator AI">
                <Anchor size={15} />
              </div>
            )}
            <div className="bubble">
              {editingIdx === index ? (
                <div className="msg-edit-box">
                  <textarea
                    rows={2}
                    value={editDraft}
                    onChange={e => setEditDraft(e.target.value)}
                    aria-label="Edit message"
                  />
                  <div className="msg-edit-actions">
                    <button type="button" className="primary" onClick={() => handleSaveEditAndResend(index)}>
                      Save &amp; Resend
                    </button>
                    <button type="button" className="outline" onClick={() => setEditingIdx(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                message.content && (
                  <div className="bubble-text">
                    {message.role === "assistant" ? (
                      <MarkdownContent content={message.content} />
                    ) : (
                      message.content
                    )}
                  </div>
                )
              )}

              {message.content && editingIdx !== index && (
                <div className="msg-voice-controls">
                  <button
                    type="button"
                    onClick={() => handleCopyMessage(message.content, index)}
                    title="Copy message"
                  >
                    {copiedMsgIndex === index ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedMsgIndex === index ? "Copied" : "Copy"}</span>
                  </button>

                  {message.role === "user" && !loading && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingIdx(index);
                        setEditDraft(message.content);
                      }}
                      title="Edit and resend"
                    >
                      <Edit2 size={12} />
                      <span>Edit</span>
                    </button>
                  )}

                  {message.role === "assistant" && (
                    <>
                      <button
                        type="button"
                        onClick={() => speakMessage(message.content, index)}
                        title={speakingIndex === index && !isPaused ? "Pause speech" : "Listen"}
                        aria-label="Play or pause response"
                      >
                        {speakingIndex === index && !isPaused ? <Pause size={12} /> : <Play size={12} />}
                        <span>{speakingIndex === index && !isPaused ? "Pause" : "Listen"}</span>
                      </button>
                      {speakingIndex === index && (
                        <button type="button" onClick={stopPlayback} title="Stop speech" aria-label="Stop speech">
                          <Square size={12} />
                        </button>
                      )}
                      {index > 0 && !loading && (
                        <button
                          type="button"
                          onClick={() => handleRegenerate(index)}
                          title="Regenerate response"
                        >
                          <RefreshCw size={12} />
                          <span>Regenerate</span>
                        </button>
                      )}
                      {message.isError && message.retryData && !loading && (
                        <button
                          type="button"
                          onClick={() =>
                            runChatRequest({
                              ...message.retryData,
                              truncateIndex: Math.max(0, index - 1),
                            })
                          }
                          title="Retry message"
                        >
                          <RotateCcw size={12} />
                          <span>Retry</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}

              {message.attachments?.length > 0 && (
                <div className="message-attachments">
                  {message.attachments.map(att => (
                    <div key={att.id} className={`msg-att msg-att-${att.media_type}`}>
                      {att.media_type === "image" ? (
                        <a href={buildAuthAssetUrl(att.url)} target="_blank" rel="noreferrer">
                          <img src={buildAuthAssetUrl(att.url)} alt={att.original_filename} />
                        </a>
                      ) : att.media_type === "video" ? (
                        <div>
                          <video controls preload="metadata" src={buildAuthAssetUrl(att.url)} />
                          <small className="att-scope-note">
                            Visual frames analyzed · audio speech track not transcribed from video.
                          </small>
                        </div>
                      ) : att.media_type === "audio" ? (
                        <audio controls preload="metadata" src={buildAuthAssetUrl(att.url)} />
                      ) : (
                        <a
                          className="doc-att-card"
                          href={buildAuthAssetUrl(att.url)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FileText size={16} />
                          <span>{att.original_filename}</span>
                          <small>{formatFileSize(att.file_size)}</small>
                          <Download size={14} />
                        </a>
                      )}
                      {att.media_type !== "document" && (
                        <div className="att-caption">
                          <span>{att.original_filename}</span>
                          <small>{formatFileSize(att.file_size)}</small>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        ))}
        {loading && (
          <div className="message assistant">
            <div className="assistant-avatar">
              <Anchor size={15} />
            </div>
            <div className="bubble loading-dots-row">
              <div className="loading-dots">
                <i />
                <i />
                <i />
              </div>
              <button type="button" className="stop-gen-btn" onClick={stopGeneration}>
                <Square size={11} /> Stop
              </button>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {ability && (
        <div className="active-ability">
          <span>Technique active:</span>
          <b>{activeAbilityLabel}</b>
          <button onClick={() => setAbility(null)} aria-label="Clear active technique">
            <X size={14} />
          </button>
        </div>
      )}

      {abilities.length > 0 && (
        <div className="ability-row">
          {abilities.map(([id, label]) => (
            <button key={id} className={ability === id ? "selected" : ""} onClick={() => setAbility(ability === id ? null : id)}>
              {label}
            </button>
          ))}
        </div>
      )}

      {uploadError && (
        <div className="composer-notice error">
          <span>{uploadError}</span>
          <button onClick={() => setUploadError("")} aria-label="Dismiss error">
            <X size={14} />
          </button>
        </div>
      )}

      {uploading && (
        <div className="upload-progress-bar" role="status">
          <span>Uploading via Den Den Mushi... {uploadProgress}%</span>
          <div className="upload-progress-track">
            <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }} />
          </div>
        </div>
      )}

      {recordedUrl && !recording && (
        <div className="voice-preview-bar">
          <audio controls src={recordedUrl} />
          <button type="button" className="btn-transcribe" onClick={transcribeRecording} disabled={transcribing}>
            {transcribing ? "Transcribing..." : "Transcribe to Text"}
          </button>
          <button type="button" onClick={cancelRecording} aria-label="Discard recording">
            <X size={14} />
          </button>
        </div>
      )}

      {recording && (
        <div className="voice-recording-bar">
          <span className="rec-dot" />
          <span>Listening via Den Den Mushi... {recordSeconds}s</span>
          <button type="button" onClick={stopRecording}>Stop</button>
          <button type="button" onClick={cancelRecording}>Cancel</button>
        </div>
      )}

      {voiceSettingsOpen && (
        <div className="voice-prefs-panel">
          <label>
            <input
              type="checkbox"
              checked={voicePrefs.ttsEnabled}
              onChange={e => setVoicePrefs(p => ({ ...p, ttsEnabled: e.target.checked }))}
            />
            <span>Enable spoken responses</span>
          </label>
          <label>
            <input
              type="checkbox"
              checked={voicePrefs.autoPlay}
              onChange={e => setVoicePrefs(p => ({ ...p, autoPlay: e.target.checked }))}
            />
            <span>Auto-play new responses</span>
          </label>
          <label>
            <span>Voice:</span>
            <select
              value={voicePrefs.voice}
              onChange={e => setVoicePrefs(p => ({ ...p, voice: e.target.value }))}
            >
              <option value="">Default</option>
              {voices.map(v => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Speed: {voicePrefs.speed.toFixed(1)}x</span>
            <input
              type="range"
              min="0.7"
              max="1.5"
              step="0.1"
              value={voicePrefs.speed}
              onChange={e => setVoicePrefs(p => ({ ...p, speed: Number(e.target.value) }))}
            />
          </label>
        </div>
      )}

      {pendingAttachments.length > 0 && (
        <div className="pending-attachments">
          {pendingAttachments.map(att => (
            <div key={att.id} className="pending-att-item">
              {att.media_type === "image" ? (
                <img src={buildAuthAssetUrl(att.url)} alt={att.original_filename} className="pending-thumb" />
              ) : (
                <div className="pending-icon">
                  {att.media_type === "video" ? (
                    <Film size={16} />
                  ) : att.media_type === "audio" ? (
                    <Music size={16} />
                  ) : (
                    <FileText size={16} />
                  )}
                </div>
              )}
              <div className="pending-meta">
                <span title={att.original_filename}>{att.original_filename}</span>
                <small>{att.media_type} · {formatFileSize(att.file_size)}</small>
              </div>
              <button
                className="pending-remove"
                onClick={() => removePendingAttachment(att.id)}
                aria-label={`Remove ${att.original_filename}`}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: "none" }}
        onChange={handleFileSelected}
      />

      <div className="chat-composer">
        <div className="attach-wrap">
          <button
            type="button"
            className="composer-icon-btn"
            onClick={() => setAttachMenuOpen(o => !o)}
            disabled={uploading}
            title="Attach media or document"
            aria-label="Attach file"
          >
            <Anchor size={17} />
          </button>
          {attachMenuOpen && (
            <div className="attach-menu" role="menu">
              <button type="button" onClick={() => triggerFilePicker(".jpg,.jpeg,.png,.webp")}>
                <ImageIcon size={15} /> Image (JPG/PNG/WEBP)
              </button>
              <button type="button" onClick={() => triggerFilePicker(".mp4,.webm,.mov")}>
                <Film size={15} /> Video (Frames Only)
              </button>
              <button type="button" onClick={() => triggerFilePicker(".mp3,.wav,.m4a,.ogg,.webm")}>
                <Music size={15} /> Audio File
              </button>
              <button type="button" onClick={() => triggerFilePicker(".pdf,.txt,.docx,.csv,.xlsx")}>
                <FileText size={15} /> Document (PDF/TXT/DOCX/CSV/XLSX)
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          className={`composer-icon-btn ${recording ? "recording" : ""}`}
          onClick={recording ? stopRecording : startRecording}
          title={recording ? "Stop recording" : "Record voice (Den Den Mushi)"}
          aria-label={recording ? "Stop recording" : "Start voice recording"}
        >
          <Mic size={17} />
        </button>
        <button
          type="button"
          className="composer-icon-btn"
          onClick={() => setVoiceSettingsOpen(o => !o)}
          title="Voice preferences"
          aria-label="Voice preferences"
        >
          <Volume2 size={17} />
        </button>
        <textarea
          rows={1}
          value={input}
          onChange={event => setInput(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={uploading ? `Uploading attachment (${uploadProgress}%)...` : "Transmit via Den Den Mushi..."}
        />
        {loading ? (
          <button
            type="button"
            className="send stop"
            onClick={stopGeneration}
            aria-label="Stop generation"
            title="Stop AI generation"
          >
            <Square size={15} />
          </button>
        ) : (
          <button
            className="send"
            onClick={send}
            disabled={(!input.trim() && pendingAttachments.length === 0) || uploading}
            aria-label="Send message"
          >
            <Send size={17} />
          </button>
        )}
      </div>

      <div className="chat-foot">
        <span>Den Den Mushi relay · Verify critical navigation charts.</span>
        <button onClick={() => setPage("fruits")}>Devil Fruit Encyclopedia</button>
      </div>
    </Wrapper>
  );
}
