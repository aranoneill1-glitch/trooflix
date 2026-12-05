"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lightbulb, Send, X, ThumbsUp, ThumbsDown, MessageCircle } from "lucide-react";
import { getCachedUser } from "@/lib/cache";

type FeedbackItem = {
  id: string;
  videoId: number;
  userId: string;
  text: string;
  createdAt: number;
  likes: string[];      // user ids who agree
  dislikes: string[];   // user ids who disagree
  replies?: { id: string; userId: string; text: string; createdAt: number }[];
};

const KEY = "trooflix:feedback";

function loadAll(): Record<string, FeedbackItem[]> {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}
function saveAll(all: Record<string, FeedbackItem[]>) {
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
}

/**
 * FeedbackSheet — comments-style sheet strictly for constructive feedback.
 * Lightbulb. Prompt at top. Post feedback -> view everyone's feedback -> like/dislike (agree/disagree) + comment on others' feedback.
 */
export default function FeedbackSheet({ videoId, open, onClose }: { videoId: number | null; open: boolean; onClose: () => void }) {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [text, setText] = useState("");
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [me, setMe] = useState<string | null>(null);

  useEffect(() => { getCachedUser().then(u => setMe(u?.id || null)).catch(() => {}); }, []);

  const refresh = useCallback(() => {
    if (videoId == null) return;
    const all = loadAll();
    setItems(all[String(videoId)] || []);
  }, [videoId]);

  useEffect(() => { if (open) { refresh(); setText(""); setReplyFor(null); } }, [open, refresh]);

  const persist = (next: FeedbackItem[]) => {
    if (videoId == null) return;
    const all = loadAll();
    all[String(videoId)] = next;
    saveAll(all);
    setItems(next);
  };

  const submitFeedback = () => {
    const t = text.trim();
    if (!t || videoId == null) return;
    const item: FeedbackItem = { id: `fb-${Date.now()}`, videoId, userId: me || "anon", text: t, createdAt: Date.now(), likes: [], dislikes: [], replies: [] };
    persist([item, ...items]);
    setText("");
  };

  const toggleReaction = (id: string, kind: "likes" | "dislikes") => {
    const uid = me || "anon";
    persist(items.map(it => {
      if (it.id !== id) return it;
      const has = it[kind].includes(uid);
      const other = kind === "likes" ? "dislikes" : "likes";
      return { ...it, [kind]: has ? it[kind].filter(x => x !== uid) : [...it[kind], uid], [other]: it[other].filter(x => x !== uid) };
    }));
  };

  const addReply = (id: string) => {
    const t = replyText.trim();
    if (!t) return;
    persist(items.map(it => it.id === id ? { ...it, replies: [...(it.replies || []), { id: `r-${Date.now()}`, userId: me || "anon", text: t, createdAt: Date.now() }] } : it));
    setReplyText(""); setReplyFor(null);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[600] bg-black/60 flex items-end sm:items-center justify-center" onClick={onClose}>
          <motion.div initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-lg max-h-[88dvh] bg-[#0f0f12] border border-white/10 rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden">
            {/* header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="text-xl">💡</span>
                <h2 className="text-sm font-bold text-white">Feedback</h2>
              </div>
              <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-white"><X size={18} /></button>
            </div>

            {/* prompt at top */}
            <div className="px-4 py-3 bg-[#F59E0B]/10 border-b border-[#F59E0B]/20">
              <p className="text-sm font-semibold text-[#F59E0B]">Help your fellow creator grow 🌱</p>
              <p className="text-xs text-white/70 mt-1">Tell them their <span className="font-bold text-white">strengths</span> and <span className="font-bold text-white">weaknesses</span>, and <span className="font-bold text-white">how they can grow and improve</span>. Be kind and specific.</p>
            </div>

            {/* composer */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
              <Lightbulb size={18} className="text-[#F59E0B] shrink-0" />
              <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") submitFeedback(); }} placeholder="Share constructive feedback…" className="flex-1 bg-white/[0.06] border border-white/10 rounded-full px-3 py-2 text-sm text-white placeholder:text-white/40 outline-none" />
              <button onClick={submitFeedback} disabled={!text.trim()} aria-label="Post feedback" className="w-9 h-9 rounded-full bg-[#F59E0B] flex items-center justify-center text-black disabled:opacity-50"><Send size={16} /></button>
            </div>

            {/* everybody's feedback */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {items.length === 0 && <p className="text-center text-sm text-white/40 py-10">No feedback yet. Be the first to help this creator grow.</p>}
              {items.map((it) => (
                <div key={it.id} className="rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                  <p className="text-sm text-white leading-snug">{it.text}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <button onClick={() => toggleReaction(it.id, "likes")} aria-label="Agree" className={`flex items-center gap-1 text-xs font-semibold ${it.likes.includes(me || "anon") ? "text-[#22C55E]" : "text-white/55"}`}><ThumbsUp size={14} />{it.likes.length}</button>
                    <button onClick={() => toggleReaction(it.id, "dislikes")} aria-label="Disagree" className={`flex items-center gap-1 text-xs font-semibold ${it.dislikes.includes(me || "anon") ? "text-[#E53945]" : "text-white/55"}`}><ThumbsDown size={14} />{it.dislikes.length}</button>
                    <button onClick={() => setReplyFor(replyFor === it.id ? null : it.id)} aria-label="Comment on feedback" className="flex items-center gap-1 text-xs font-semibold text-white/55"><MessageCircle size={14} />{(it.replies || []).length}</button>
                  </div>

                  {(it.replies || []).length > 0 && (
                    <div className="mt-2 space-y-1.5 border-l border-white/10 pl-3">
                      {(it.replies || []).map(r => <p key={r.id} className="text-xs text-white/70">{r.text}</p>)}
                    </div>
                  )}

                  {replyFor === it.id && (
                    <div className="flex items-center gap-2 mt-2">
                      <input value={replyText} onChange={(e) => setReplyText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addReply(it.id); }} placeholder="Comment on this feedback…" className="flex-1 bg-white/[0.06] border border-white/10 rounded-full px-3 py-1.5 text-xs text-white placeholder:text-white/40 outline-none" />
                      <button onClick={() => addReply(it.id)} aria-label="Post comment" className="w-8 h-8 rounded-full bg-[#3B82F6] flex items-center justify-center text-white"><Send size={13} /></button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
