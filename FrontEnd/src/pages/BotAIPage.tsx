import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../services/api';

type Agent = { slug: string; domain: string; displayName: string; description: string; modelName: string; personality: { tone?: string; intro?: string }; status: string; commands: string[] };
type Message = { role: string; content: string; createdAt?: string };

function getSessionId(slug: string) {
  const key = 'eh-ai-session-' + slug;
  let id = sessionStorage.getItem(key);
  if (!id) { id = crypto.randomUUID(); sessionStorage.setItem(key, id); }
  return id;
}

export default function BotAIPage() {
  const { slug = '' } = useParams();
  const [sessionId] = useState(() => getSessionId(slug));
  const [command, setCommand] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const agentQuery = useQuery({
    queryKey: ['public-bot-ai', slug],
    queryFn: async () => (await api.get<{ agent: Agent }>('/public/ai/' + encodeURIComponent(slug))).data.agent,
    enabled: Boolean(slug),
  });
  const send = useMutation({
    mutationFn: async (value: string) => (await api.post<{ output: string; history: Message[] }>('/public/ai/' + encodeURIComponent(slug) + '/command', { command: value, sessionId })).data,
    onSuccess: (result, value) => {
      if (value.trim().toLowerCase() === '/history') setMessages(result.history);
      else if (value.trim().toLowerCase() === '/clear') setMessages([{ role: 'assistant', content: result.output }]);
      else if (value.trim().toLowerCase() !== '/help' && value.trim().toLowerCase() !== '/about' && value.trim().toLowerCase() !== '/status' && value.trim().toLowerCase() !== '/models') {
        setMessages((old) => [...old, { role: 'user', content: value }, { role: 'assistant', content: result.output }]);
      } else setMessages((old) => [...old, { role: 'assistant', content: result.output }]);
      setCommand('');
    },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); if (command.trim()) send.mutate(command.trim()); };
  const agent = agentQuery.data;
  if (agentQuery.isLoading) return <div className="showcase-loading">در حال اتصال به دستیار...</div>;
  if (agentQuery.isError || !agent) return <main className="container section"><div className="card"><h1>دستیار پیدا نشد</h1><p>{getErrorMessage(agentQuery.error)}</p></div></main>;
  return (
    <main className="ai-console" dir="rtl">
      <header className="ai-console-header"><a href={'/showcase/aifaster-ir'} className="ai-console-brand"><span>✦</span>{agent.displayName}</a><div><i></i>{agent.status === 'ONLINE' ? 'آنلاین' : 'در دسترس نیست'}</div></header>
      <section className="ai-console-main"><div className="ai-console-intro"><span className="showcase-eyebrow">PERSONAL AI WORKSPACE</span><h1>{agent.displayName}</h1><p>{agent.description}</p><small>{agent.modelName} · {agent.personality.tone ?? 'دستیار هوشمند'}</small></div>
        <div className="ai-chat-panel"><div className="ai-chat-top"><strong>گفتگو</strong><span>Session {sessionId.slice(0, 8)}</span></div><div className="ai-chat-messages"><div className="ai-message assistant"><b>{agent.displayName}</b><p>{agent.personality.intro ?? 'سلام! چطور می‌توانم کمک کنم؟'}</p></div>{messages.map((message, index) => <div className={'ai-message ' + message.role} key={index}><b>{message.role === 'user' ? 'شما' : agent.displayName}</b><p>{message.content}</p></div>)}{send.isPending && <div className="ai-message assistant"><b>{agent.displayName}</b><p>در حال آماده‌سازی پاسخ...</p></div>}</div><form className="ai-chat-form" onSubmit={submit}><input value={command} onChange={(event) => setCommand(event.target.value)} placeholder="پیام یا دستور وارد کنید؛ مثلاً /help" aria-label="پیام به دستیار"/><button disabled={send.isPending || !command.trim()}>ارسال</button></form>{send.isError && <p className="form-error">{getErrorMessage(send.error)}</p>}<div className="ai-command-shortcuts">{agent.commands.map((item) => <button key={item} onClick={() => send.mutate(item)} disabled={send.isPending}>{item}</button>)}</div></div>
      </section>
      <footer className="ai-console-footer">محیط کاری {agent.displayName} · {agent.domain}</footer>
    </main>
  );
}
