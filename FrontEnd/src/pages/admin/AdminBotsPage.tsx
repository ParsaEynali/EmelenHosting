import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../../services/api';

type BotSite = { slug: string; domain: string; type: string; title: string; visits: number; published: boolean };
type BotAgent = { slug: string; domain: string; name: string; model: string; status: string };
type Bot = {
  id: string; slug: string; displayName: string; email: string; company: string; industry: string;
  persona: { role?: string; personality?: string; communication?: string; background?: string; decisionStyle?: string };
  preferences: { preferredStack?: string[]; priority?: string; supportStyle?: string };
  walletBalance: string; status: string; mood: string; currentGoal: string;
  ticketCount: number; orderCount: number;
  sites: BotSite[]; agents: BotAgent[]; lastEvent?: { summary: string; createdAt: string } | null;
};

const money = (value: string) => Number(value).toLocaleString('fa-IR') + ' تومان';
const typeLabel: Record<string, string> = { personal: 'شخصی', ecommerce: 'فروشگاهی', saas: 'SaaS', blog: 'وبلاگ', 'ai-product': 'محصول AI' };

export default function AdminBotsPage() {
  const client = useQueryClient();
  const botsQuery = useQuery({
    queryKey: ['admin-bots'],
    queryFn: async () => (await api.get<{ bots: Bot[] }>('/admin/bots')).data,
    refetchInterval: 15_000,
  });
  const tick = useMutation({
    mutationFn: async () => (await api.post<{ events: Array<{ botName: string; summary: string }>; processed: number }>('/admin/bots/simulate-tick', { steps: 3 })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['admin-bots'] }),
  });
  const bots = botsQuery.data?.bots ?? [];
  return (
    <div className="bot-admin-page">
      <div className="page-heading">
        <div><span className="eyebrow">CUSTOMER WORLD</span><h1>مشتری‌های هوشمند</h1><p>کسب‌وکارها، پروژه‌ها و فعالیت‌های مستقل مشتریان شما.</p></div>
        <button className="button" onClick={() => tick.mutate()} disabled={tick.isPending}>{tick.isPending ? 'در حال اجرای چرخه...' : 'اجرای چرخه فعالیت'}</button>
      </div>
      {tick.isError && <p className="form-error">{getErrorMessage(tick.error)}</p>}
      {tick.data?.events.map((event, index) => <div className="bot-cycle-event" key={index}><span>●</span>{event.summary}</div>)}
      {botsQuery.isLoading && <p>در حال دریافت مشتری‌ها...</p>}
      {botsQuery.isError && <p className="form-error">{getErrorMessage(botsQuery.error)}</p>}
      <div className="bot-summary-strip">
        <div><strong>{bots.length.toLocaleString('fa-IR')}</strong><span>مشتری فعال</span></div>
        <div><strong>{bots.reduce((sum, bot) => sum + bot.sites.length, 0).toLocaleString('fa-IR')}</strong><span>وب‌سایت منتشرشده</span></div>
        <div><strong>{bots.reduce((sum, bot) => sum + bot.agents.length, 0).toLocaleString('fa-IR')}</strong><span>دستیار هوشمند</span></div>
      </div>
      <div className="bot-customer-grid">
        {bots.map((bot) => (
          <article className="card bot-customer-card" key={bot.id}>
            <div className="bot-customer-heading"><div className="bot-avatar">{bot.displayName.slice(0, 1)}</div><div><h2>{bot.displayName}</h2><span>{bot.company} · {bot.industry}</span></div><i className={bot.status === 'ACTIVE' ? 'bot-status online' : 'bot-status'}>{bot.status === 'ACTIVE' ? 'فعال' : 'متوقف'}</i></div>
            <p className="bot-role">{bot.persona.role ?? 'مدیر کسب‌وکار'}</p>
            <p>{bot.persona.personality ?? 'مشتری مستقل با ترجیحات مشخص.'}</p>
            <div className="bot-meta-grid"><div><small>اعتبار حساب</small><strong>{money(bot.walletBalance)}</strong></div><div><small>حال‌و‌هوا</small><strong>{bot.mood}</strong></div><div><small>سفارش‌های ثبت‌شده</small><strong>{bot.orderCount.toLocaleString('fa-IR')}</strong></div><div><small>تیکت‌های پشتیبانی</small><strong>{bot.ticketCount.toLocaleString('fa-IR')}</strong></div></div>
            <div className="bot-goal"><small>هدف فعلی</small><strong>{bot.currentGoal}</strong></div>
            <div className="bot-projects">
              <h3>پروژه‌ها</h3>
              {bot.sites.map((site) => <div className="bot-project-row" key={site.slug}><span>◈ {typeLabel[site.type] ?? site.type} · {site.title}</span><Link to={'/showcase/' + site.slug} target="_blank">بازدید ↗</Link></div>)}
              {bot.agents.map((agent) => <div className="bot-project-row" key={agent.slug}><span>✦ {agent.name} · {agent.model}</span><Link to={'/ai/' + agent.slug} target="_blank">باز کردن ↗</Link></div>)}
            </div>
            {bot.lastEvent && <div className="bot-last-event"><small>آخرین فعالیت</small><p>{bot.lastEvent.summary}</p></div>}
          </article>
        ))}
      </div>
      {botsQuery.data && bots.length === 0 && <div className="card empty-state">هنوز مشتری هوشمندی ثبت نشده است.</div>}
    </div>
  );
}
