import { useEffect, useRef, useState, useMemo } from 'react';
import { Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Send, ArrowLeft, Search, MessageSquare, Mail, User,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/States';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MessageRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  car_id: string | null;
}

interface Conversation {
  partnerId: string;
  partnerName: string;
  partnerAvatar: string | null;
  lastMessage: string;
  lastAt: string;
  unread: number;
  messages: MessageRow[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const day = 24 * 60 * 60 * 1000;
  if (diff < day && now.getDate() === d.getDate()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (diff < 2 * day) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function initials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function Messages() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();

  const [conversations, setConversations] = useState<Record<string, Conversation>>({});
  const [activePartner, setActivePartner] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const [showThreadMobile, setShowThreadMobile] = useState(false);

  const threadRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // ---- Fetch messages ----
  const fetchMessages = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('messages')
      .select('id, sender_id, receiver_id, content, is_read, created_at, car_id')
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order('created_at', { ascending: true });

    if (data) {
      const grouped = groupConversations(data as MessageRow[], user.id);
      setConversations(grouped);
    }
    setLoading(false);
  };

  // ---- Group raw messages into conversation buckets ----
  const groupConversations = (rows: MessageRow[], uid: string): Record<string, Conversation> => {
    const map: Record<string, Conversation> = {};
    for (const m of rows) {
      const partnerId = m.sender_id === uid ? m.receiver_id : m.sender_id;
      if (!map[partnerId]) {
        map[partnerId] = {
          partnerId,
          partnerName: partnerId,
          partnerAvatar: null,
          lastMessage: '',
          lastAt: '',
          unread: 0,
          messages: [],
        };
      }
      map[partnerId].messages.push(m);
      if (!map[partnerId].lastAt || new Date(m.created_at) > new Date(map[partnerId].lastAt)) {
        map[partnerId].lastMessage = m.content;
        map[partnerId].lastAt = m.created_at;
      }
      if (!m.is_read && m.receiver_id === uid) map[partnerId].unread += 1;
    }
    return map;
  };

  // ---- Fetch partner profile names ----
  const fetchPartnerProfiles = async (ids: string[]) => {
    if (ids.length === 0) return;
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .in('id', ids);
    if (data) {
      setConversations((prev) => {
        const next = { ...prev };
        for (const p of data) {
          if (next[p.id]) {
            next[p.id] = {
              ...next[p.id],
              partnerName: p.full_name || 'User',
              partnerAvatar: p.avatar_url,
            };
          }
        }
        return next;
      });
    }
  };

  useEffect(() => {
    if (!user) return;
    fetchMessages();
  }, [user]);

  // After conversations are loaded, fetch partner names
  useEffect(() => {
    const ids = Object.keys(conversations).filter((id) => conversations[id].partnerName === id);
    fetchPartnerProfiles(ids);
  }, [conversations]);

  // ---- Realtime subscription ----
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('messages-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const row = payload.new as MessageRow;
          if (row.sender_id !== user.id && row.receiver_id !== user.id) return;
          setConversations((prev) => {
            const next = { ...prev };
            const partnerId = row.sender_id === user.id ? row.receiver_id : row.sender_id;
            if (!next[partnerId]) {
              next[partnerId] = {
                partnerId,
                partnerName: partnerId,
                partnerAvatar: null,
                lastMessage: row.content,
                lastAt: row.created_at,
                unread: row.sender_id !== user.id && !row.is_read ? 1 : 0,
                messages: [row],
              };
              fetchPartnerProfiles([partnerId]);
            } else {
              next[partnerId] = {
                ...next[partnerId],
                messages: [...next[partnerId].messages, row],
                lastMessage: row.content,
                lastAt: row.created_at,
                unread: row.sender_id !== user.id && !row.is_read ? next[partnerId].unread + 1 : next[partnerId].unread,
              };
            }
            return next;
          });
        }
      )
      .subscribe();
    channelRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // ---- Auto-scroll to bottom on new message ----
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [conversations, activePartner]);

  // ---- Mark conversation as read when opened ----
  useEffect(() => {
    if (!user || !activePartner) return;
    const conv = conversations[activePartner];
    if (!conv || conv.unread === 0) return;
    supabase
      .from('messages')
      .update({ is_read: true })
      .eq('sender_id', activePartner)
      .eq('receiver_id', user.id)
      .eq('is_read', false)
      .then(() => {
        setConversations((prev) => {
          const next = { ...prev };
          if (next[activePartner]) next[activePartner].unread = 0;
          return next;
        });
      });
  }, [activePartner, user, conversations]);

  // ---- Send message ----
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activePartner || !draft.trim()) return;
    setSending(true);
    const content = draft.trim();
    setDraft('');
    // optimistic insert
    const tempId = `temp-${Date.now()}`;
    const optimistic: MessageRow = {
      id: tempId,
      sender_id: user.id,
      receiver_id: activePartner,
      content,
      is_read: false,
      created_at: new Date().toISOString(),
      car_id: null,
    };
    setConversations((prev) => {
      const next = { ...prev };
      if (!next[activePartner]) {
        next[activePartner] = {
          partnerId: activePartner,
          partnerName: activePartner,
          partnerAvatar: null,
          lastMessage: content,
          lastAt: optimistic.created_at,
          unread: 0,
          messages: [optimistic],
        };
      } else {
        next[activePartner] = {
          ...next[activePartner],
          messages: [...next[activePartner].messages, optimistic],
          lastMessage: content,
          lastAt: optimistic.created_at,
        };
      }
      return next;
    });

    const { error } = await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: activePartner,
      content,
    });
    if (error) {
      // remove optimistic message on failure
      setConversations((prev) => {
        const next = { ...prev };
        if (next[activePartner]) {
          next[activePartner].messages = next[activePartner].messages.filter((m) => m.id !== tempId);
        }
        return next;
      });
    }
    setSending(false);
  };

  // ---- Derived ----
  const sortedConvos = useMemo(() => {
    return Object.values(conversations).sort(
      (a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime()
    );
  }, [conversations]);

  const filteredConvos = useMemo(() => {
    if (!search.trim()) return sortedConvos;
    const q = search.toLowerCase();
    return sortedConvos.filter((c) => c.partnerName.toLowerCase().includes(q));
  }, [sortedConvos, search]);

  const activeConv = activePartner ? conversations[activePartner] : null;
  const totalUnread = Object.values(conversations).reduce((sum, c) => sum + c.unread, 0);

  // ---- Guards ----
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background pt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-10 w-48 mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="h-[600px] lg:col-span-1" />
            <Skeleton className="h-[600px] lg:col-span-2" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex items-center justify-between"
        >
          <div>
            <h1 className="font-heading text-2xl font-bold text-ink dark:text-white sm:text-3xl">
              {t('nav.messages') || 'Messages'}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              {totalUnread > 0
                ? `${totalUnread} unread ${totalUnread === 1 ? 'message' : 'messages'}`
                : 'All caught up'}
            </p>
          </div>
        </motion.div>

        {/* Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {/* Conversation list */}
          <div
            className={`card overflow-hidden lg:col-span-1 xl:col-span-1 ${
              showThreadMobile ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="border-b border-gray-100 p-4 dark:border-slate-700">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search conversations..."
                  className="input-field pl-9 text-sm"
                />
              </div>
            </div>

            <div className="max-h-[520px] overflow-y-auto">
              {loading ? (
                <div className="space-y-3 p-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex gap-3">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-3 w-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredConvos.length === 0 ? (
                <EmptyState
                  icon={<MessageSquare className="h-8 w-8" />}
                  title="No conversations yet"
                  description="Start chatting with car owners from a listing page."
                />
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-slate-700">
                  {filteredConvos.map((conv) => (
                    <li key={conv.partnerId}>
                      <button
                        onClick={() => {
                          setActivePartner(conv.partnerId);
                          setShowThreadMobile(true);
                        }}
                        className={`flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-gray-50 dark:hover:bg-slate-700/50 ${
                          activePartner === conv.partnerId
                            ? 'bg-secondary-50 dark:bg-slate-700/70'
                            : ''
                        }`}
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-900 text-sm font-bold text-white dark:bg-white dark:text-primary-900">
                          {conv.partnerAvatar ? (
                            <img
                              src={conv.partnerAvatar}
                              alt={conv.partnerName}
                              className="h-full w-full rounded-full object-cover"
                            />
                          ) : (
                            initials(conv.partnerName) || <User className="h-5 w-5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-ink dark:text-white">
                              {conv.partnerName}
                            </p>
                            <span className="shrink-0 text-[10px] text-gray-400 dark:text-slate-500">
                              {conv.lastAt ? formatTime(conv.lastAt) : ''}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                              {conv.lastMessage}
                            </p>
                            {conv.unread > 0 && (
                              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-error-500 px-1.5 text-[10px] font-bold text-white">
                                {conv.unread}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Message thread */}
          <div
            className={`card flex flex-col overflow-hidden lg:col-span-2 xl:col-span-3 ${
              showThreadMobile ? 'block' : 'hidden lg:flex'
            }`}
            style={{ height: '600px' }}
          >
            {activeConv ? (
              <>
              {/* Thread header */}
              <div className="flex items-center gap-3 border-b border-gray-100 p-4 dark:border-slate-700">
                <button
                  onClick={() => setShowThreadMobile(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-slate-700 lg:hidden"
                >
                  <ArrowLeft className="h-5 w-5 text-ink dark:text-white" />
                </button>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-900 text-sm font-bold text-white dark:bg-white dark:text-primary-900">
                  {activeConv.partnerAvatar ? (
                    <img
                      src={activeConv.partnerAvatar}
                      alt={activeConv.partnerName}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    initials(activeConv.partnerName) || <User className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-ink dark:text-white">
                    {activeConv.partnerName}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-slate-500">Online</p>
                </div>
              </div>

              {/* Messages */}
              <div ref={threadRef} className="flex-1 space-y-3 overflow-y-auto p-4">
                {activeConv.messages.map((m, idx) => {
                  const isMine = m.sender_id === user.id;
                  const prev = activeConv.messages[idx - 1];
                  const showAvatar = !isMine && (!prev || prev.sender_id !== m.sender_id);
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isMine && (
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[10px] font-bold text-gray-600 dark:bg-slate-600 dark:text-slate-200">
                          {showAvatar ? (initials(activeConv.partnerName) || 'U') : ''}
                        </div>
                      )}
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                          isMine
                            ? 'rounded-br-md bg-primary-900 text-white dark:bg-white dark:text-primary-900'
                            : 'rounded-bl-md bg-gray-100 text-ink dark:bg-slate-700 dark:text-white'
                        }`}
                      >
                        <p className="break-words">{m.content}</p>
                        <p className={`mt-1 text-[10px] ${isMine ? 'text-white/60 dark:text-primary-900/60' : 'text-gray-400 dark:text-slate-500'}`}>
                          {formatTime(m.created_at)}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Input */}
              <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-gray-100 p-4 dark:border-slate-700">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message..."
                  className="input-field flex-1"
                  disabled={sending}
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="btn-primary !px-4 !py-3"
                >
                  <Send className="h-5 w-5" />
                </button>
              </form>
              </>
            ) : (
              <div className="flex h-full items-center justify-center">
                <EmptyState
                  icon={<Mail className="h-8 w-8" />}
                  title="Select a conversation"
                  description="Choose a conversation from the list to start messaging."
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
