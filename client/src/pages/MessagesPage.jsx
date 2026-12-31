import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageSquare, Send, ShieldCheck } from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function MessagesPage() {
  const { user, refreshBadges } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(searchParams.get('conversationId') || '');
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  const loadConversations = async () => {
    try {
      const res = await api.get('/messages/conversations');
      const list = res.data.conversations || [];
      setConversations(list);
      if (!activeId && list.length > 0) {
        setActiveId(list[0]._id);
      }
    } catch {
      // Handled cleanly
    } finally {
      setLoading(false);
    }
  };

  const loadThread = async (convId) => {
    if (!convId) return;
    try {
      const res = await api.get(`/messages/conversations/${convId}`);
      setActiveConv(res.data.conversation);
      setMessages(res.data.messages || []);
      setConversations((prev) =>
        prev.map((c) => (c._id === convId ? { ...c, unreadCount: 0 } : c))
      );
      refreshBadges();
    } catch {
      // Handled cleanly
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    const paramId = searchParams.get('conversationId');
    if (paramId) setActiveId(paramId);
  }, [searchParams]);

  useEffect(() => {
    if (!activeId) return;
    loadThread(activeId);
    const timer = setInterval(() => loadThread(activeId), 6000);
    return () => clearInterval(timer);
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeId) return;
    const content = text.trim();
    setText('');
    try {
      const res = await api.post(`/messages/conversations/${activeId}`, { content });
      setMessages((prev) => [...prev, res.data.message]);
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeId
            ? { ...c, lastMessage: content, lastMessageAt: new Date().toISOString() }
            : c
        )
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send message.', 'error');
    }
  };

  const selectConversation = (id) => {
    setActiveId(id);
    setSearchParams({ conversationId: id });
  };

  const otherUser = activeConv?.participants?.find(
    (p) => String(p._id) !== String(user?._id)
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white">Campus Messages</h1>
        <p className="text-sm text-slate-500">
          Chat directly with fellow students to inspect devices and arrange safe campus meetups.
        </p>
      </div>

      <div className="grid h-[70vh] min-h-[520px] overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg md:grid-cols-12">
        {/* Conversation List */}
        <div className="border-r border-slate-200 dark:border-slate-800 md:col-span-4 overflow-y-auto">
          <div className="border-b border-slate-100 dark:border-slate-800 px-5 py-4 font-bold text-sm">
            Conversations ({conversations.length})
          </div>
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No messages yet. Click &ldquo;Contact Seller&rdquo; on any gadget to start chatting!
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {conversations.map((conv) => {
                const peer = conv.otherParticipant;
                const selected = conv._id === activeId;
                return (
                  <button
                    key={conv._id}
                    onClick={() => selectConversation(conv._id)}
                    className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                      selected ? 'bg-electric-500/10' : ''
                    }`}
                  >
                    <img
                      src={
                        peer?.profilePicture
                          ? resolveMediaUrl(peer.profilePicture)
                          : `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(peer?.fullName || 'Student')}`
                      }
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-xl object-cover bg-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {peer?.fullName}
                        </span>
                        {conv.unreadCount > 0 && (
                          <span className="rounded-full bg-electric-500 px-2 py-0.5 text-[10px] font-bold text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      {conv.gadget && (
                        <p className="truncate text-[11px] font-semibold text-electric-600 dark:text-electric-400">
                          Re: {conv.gadget.title}
                        </p>
                      )}
                      <p className="truncate text-xs text-slate-500 mt-0.5">
                        {conv.lastMessage || 'Conversation started'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Chat Area */}
        <div className="flex flex-col md:col-span-8 h-full overflow-hidden">
          {!activeConv ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-slate-400">
              <MessageSquare className="h-12 w-12 mb-3 opacity-50" />
              <p className="font-semibold">Select a conversation to view messages</p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
                <div className="flex items-center gap-3">
                  <img
                    src={
                      otherUser?.profilePicture
                        ? resolveMediaUrl(otherUser.profilePicture)
                        : `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(otherUser?.fullName || 'Student')}`
                    }
                    alt=""
                    className="h-10 w-10 rounded-xl object-cover"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {otherUser?.fullName}
                      </span>
                      {otherUser?.isVerifiedStudent && (
                        <ShieldCheck className="h-4 w-4 text-emerald-500" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{otherUser?.university}</p>
                  </div>
                </div>

                {activeConv.gadget && (
                  <Link
                    to={`/gadgets/${activeConv.gadget._id}`}
                    className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:border-electric-500 transition"
                  >
                    <span>{activeConv.gadget.title}</span>
                    <span className="text-electric-600 font-bold">${activeConv.gadget.price}</span>
                  </Link>
                )}
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-slate-50/70 dark:bg-slate-950/40">
                {messages.map((msg) => {
                  const mine = String(msg.sender?._id || msg.sender) === String(user?._id);
                  return (
                    <div key={msg._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                          mine
                            ? 'bg-gradient-to-r from-navy-900 via-electric-500 to-royal-500 text-white rounded-br-sm'
                            : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        <p
                          className={`mt-1 text-[10px] ${
                            mine ? 'text-sky-100 text-right' : 'text-slate-400'
                          }`}
                        >
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-3 border-t border-slate-200 dark:border-slate-800 p-4 bg-white dark:bg-slate-900"
              >
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a message about pickup time or gadget details..."
                  className="input-field flex-1"
                />
                <button type="submit" className="btn-primary px-5">
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
