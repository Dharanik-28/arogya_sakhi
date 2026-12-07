import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, LoaderCircle, PhoneCall, RotateCcw, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBanner } from './StatusBanner';
import { AiChatReply } from '../types';

export interface ChatPrompt {
  en: string;
  te: string;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  disclaimer?: string;
  escalate?: boolean;
}

interface AiChatPanelProps {
  title: string;
  description: string;
  disclaimerTitle: string;
  disclaimer: string;
  welcomeMessage: string;
  suggestedPrompts: ChatPrompt[];
  onSend: (message: string, language: 'te' | 'en') => Promise<AiChatReply>;
  onNavigate?: (page: 'emergency') => void;
}

function createMessageId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

export function AiChatPanel({
  title,
  description,
  disclaimerTitle,
  disclaimer,
  welcomeMessage,
  suggestedPrompts,
  onSend,
  onNavigate,
}: AiChatPanelProps) {
  const { i18n } = useTranslation();
  const isTe = i18n.language === 'te';
  const language = isTe ? 'te' : 'en';
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', sender: 'assistant', text: welcomeMessage },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  useEffect(() => {
    setMessages((current) =>
      current.map((message) =>
        message.id === 'welcome' ? { ...message, text: welcomeMessage } : message
      )
    );
  }, [welcomeMessage]);

  const sendPrompt = async (prompt: string, appendUserMessage = true) => {
    const trimmed = prompt.trim();
    if (!trimmed || sending) return;

    setError(null);
    setFailedPrompt(null);
    if (appendUserMessage) {
      setMessages((current) => [
        ...current,
        { id: createMessageId(), sender: 'user', text: trimmed },
      ]);
    }
    setInput('');
    setSending(true);

    try {
      const result = await onSend(trimmed, language);
      setMessages((current) => [
        ...current,
        {
          id: createMessageId(),
          sender: 'assistant',
          text: result.reply,
          disclaimer: result.disclaimer,
          escalate: result.escalate,
        },
      ]);
    } catch (requestError) {
      setFailedPrompt(trimmed);
      setError(
        requestError instanceof Error
          ? requestError.message
          : isTe
            ? 'సహాయకురాలిని చేరుకోలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.'
            : 'The assistant could not be reached. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void sendPrompt(input);
  };

  const clearConversation = () => {
    setMessages([{ id: 'welcome', sender: 'assistant', text: welcomeMessage }]);
    setInput('');
    setError(null);
    setFailedPrompt(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-600 mt-1">{description}</p>
      </header>

      <StatusBanner
        variant="warning"
        title={disclaimerTitle}
        body={disclaimer}
      />

      <section aria-label={isTe ? 'సూచించిన ప్రశ్నలు' : 'Suggested questions'}>
        <div className="flex flex-wrap gap-2">
          {suggestedPrompts.map((prompt) => {
            const text = isTe ? prompt.te : prompt.en;
            return (
              <button
                key={prompt.en}
                type="button"
                onClick={() => void sendPrompt(text)}
                disabled={sending}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-500 disabled:opacity-50 text-xs sm:text-sm text-slate-700 text-left transition-colors"
              >
                {text}
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-label={isTe ? 'చాట్ సంభాషణ' : 'Chat conversation'}
        className="bg-white rounded-2xl border border-slate-200 flex flex-col min-h-[50vh] max-h-[68vh]"
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-100">
          <p className="text-xs text-slate-500">
            {isTe ? 'ఈ సంభాషణ ఈ స్క్రీన్‌లో మాత్రమే ఉంటుంది.' : 'Conversation history stays in this screen.'}
          </p>
          <button
            type="button"
            onClick={clearConversation}
            className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {isTe ? 'కొత్త చాట్' : 'New chat'}
          </button>
        </div>

        <div
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4"
          aria-live="polite"
          aria-relevant="additions text"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex flex-col ${message.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  message.sender === 'user'
                    ? 'bg-blue-700 text-white'
                    : message.escalate
                      ? 'bg-red-50 border border-red-300 text-red-950'
                      : 'bg-slate-100 text-slate-900'
                }`}
              >
                {message.escalate && (
                  <div className="flex items-center gap-1.5 text-red-700 font-bold text-xs mb-2">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    <span>{isTe ? 'అత్యవసరం — వెంటనే వైద్య సహాయం పొందండి' : 'URGENT — SEEK MEDICAL CARE NOW'}</span>
                  </div>
                )}
                <p>{message.text}</p>
                {message.escalate && onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('emergency')}
                    className="mt-3 min-h-[40px] px-4 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isTe ? 'అత్యవసర హెల్ప్‌లైన్‌లు తెరవండి' : 'Open emergency helplines'}</span>
                  </button>
                )}
                {message.disclaimer && (
                  <p className="mt-2.5 pt-2 border-t border-slate-200/70 text-[11px] text-slate-600">
                    {message.disclaimer}
                  </p>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500" role="status">
              <LoaderCircle className="w-4 h-4 animate-spin" aria-hidden="true" />
              {isTe ? 'సమాధానం సిద్ధం అవుతోంది...' : 'Preparing a response...'}
            </div>
          )}
          <div ref={transcriptEndRef} />
        </div>

        {error && (
          <div className="px-4 sm:px-5 pb-3 space-y-2" role="alert">
            <StatusBanner
              variant="danger"
              title={isTe ? 'సహాయకురాలు అందుబాటులో లేదు' : 'Assistant unavailable'}
              body={error}
            />
            {failedPrompt && (
              <button
                type="button"
                onClick={() => void sendPrompt(failedPrompt, false)}
                disabled={sending}
                className="min-h-[40px] px-3 rounded-lg border border-blue-200 text-blue-800 hover:bg-blue-50 disabled:opacity-50 text-sm font-semibold"
              >
                {isTe ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-3 sm:p-4 border-t border-slate-200 flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={1000}
            placeholder={
              isTe ? 'తెలుగు లేదా ఆంగ్లంలో మీ ప్రశ్న అడగండి...' : 'Ask your question in Telugu or English...'
            }
            aria-label={isTe ? 'మీ సందేశం' : 'Your message'}
            className="flex-1 min-w-0 min-h-[44px] px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="min-h-[44px] px-3 sm:px-5 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-slate-950 font-semibold text-sm inline-flex items-center gap-1.5 shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{isTe ? 'పంపండి' : 'Send'}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
