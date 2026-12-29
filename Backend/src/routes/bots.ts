import { randomInt } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { withTransaction } from '../database/transaction.js';
import { query } from '../database/pool.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { HttpError } from '../utils/http.js';
import { validate } from '../validators/schemas.js';

export const adminBotsRouter = Router();
adminBotsRouter.use(authenticate, requireRole('ADMIN'));

export const publicBotsRouter = Router();

const tickSchema = z.object({ steps: z.number().int().min(1).max(10).default(3) });
const commandSchema = z.object({
  command: z.string().trim().min(1).max(1200),
  sessionId: z.uuid(),
});

adminBotsRouter.get('/', async (_req, res) => {
  const result = await query(
    `SELECT b.id, b.slug, b.display_name AS "displayName", b.email, b.company, b.industry,
       b.persona, b.preferences, b.wallet_balance AS "walletBalance", b.status, b.mood,
       b.current_goal AS "currentGoal", b.last_action_at AS "lastActionAt",
       COALESCE((SELECT json_agg(json_build_object(
         'id', s.id, 'slug', s.slug, 'domain', s.domain, 'type', s.site_type,
         'title', s.title, 'published', s.published, 'visits', s.visits
       ) ORDER BY s.created_at) FROM bot_sites s WHERE s.bot_id = b.id), '[]'::json) AS sites,
       COALESCE((SELECT json_agg(json_build_object(
         'id', a.id, 'slug', a.slug, 'domain', a.domain, 'name', a.display_name,
         'model', a.model_name, 'status', a.status
       ) ORDER BY a.created_at) FROM bot_ai_agents a WHERE a.bot_id = b.id), '[]'::json) AS agents,
       (SELECT COUNT(*)::int FROM bot_support_tickets t WHERE t.bot_id = b.id) AS "ticketCount",
       (SELECT COUNT(*)::int FROM bot_orders o WHERE o.bot_id = b.id) AS "orderCount",
       (SELECT json_build_object('summary', e.summary, 'createdAt', e.created_at)
        FROM bot_activity e WHERE e.bot_id = b.id ORDER BY e.created_at DESC LIMIT 1) AS "lastEvent"
     FROM hosting_bots b ORDER BY b.created_at`,
  );
  res.json({ bots: result.rows });
});

adminBotsRouter.get('/:id/activity', async (req, res) => {
  const bot = await query('SELECT id FROM hosting_bots WHERE id = $1', [req.params.id]);
  if (!bot.rows[0]) throw new HttpError(404, 'مشتری پیدا نشد', 'BOT_NOT_FOUND');
  const result = await query(
    `SELECT id, event_type AS "eventType", summary, details, created_at AS "createdAt"
     FROM bot_activity WHERE bot_id = $1 ORDER BY created_at DESC LIMIT 40`,
    [req.params.id],
  );
  res.json({ activity: result.rows });
});

export async function runCustomerWorldCycle(steps = 3) {
  const events = await withTransaction(async (client) => {
    const selected = await client.query(
      `SELECT id, slug, display_name, company, mood, current_goal, preferences, wallet_balance
       FROM hosting_bots WHERE status = 'ACTIVE'
       ORDER BY last_action_at ASC NULLS FIRST, created_at ASC
       LIMIT $1 FOR UPDATE SKIP LOCKED`,
      [steps],
    );
    const output: Array<{ botId: string; botName: string; eventType: string; summary: string }> = [];
    for (const bot of selected.rows) {
      const countResult = await client.query(
        'SELECT COUNT(*)::int AS count FROM bot_activity WHERE bot_id = $1',
        [bot.id],
      );
      const count = Number(countResult.rows[0]?.count ?? 0);
      const actions = [
        { type: 'site_traffic', summary: 'آمار بازدید سایت را بررسی کرد.', mood: 'focused' },
        { type: 'site_update', summary: 'محتوای صفحه اصلی را به‌روزرسانی کرد.', mood: 'creative' },
        { type: 'support_request', summary: 'یک درخواست پشتیبانی درباره منابع سرویس ثبت کرد.', mood: 'concerned' },
        { type: 'project_review', summary: 'عملکرد پروژه را بررسی و برنامه بعدی را تنظیم کرد.', mood: 'focused' },
        { type: 'billing_review', summary: 'هزینه‌ها و مانده اعتبار حساب را بررسی کرد.', mood: 'careful' },
        { type: 'ai_iteration', summary: 'پاسخ‌ها و دستورهای دستیار هوشمند خود را بهبود داد.', mood: 'curious' },
        { type: 'service_purchase', summary: 'برای رشد پروژه یک سرویس جدید سفارش داد.', mood: 'ambitious' },
      ];
      const priority = String(bot.preferences?.priority ?? 'balanced');
      const preferredSequence =
        priority === 'performance'
          ? [0, 3, 1, 4, 6, 2]
          : priority === 'reliability'
            ? [3, 2, 4, 0, 5, 6]
            : [1, 0, 3, 4, 2, 5, 6];
      const action = actions[preferredSequence[count % preferredSequence.length]];
      if (action.type === 'site_traffic') {
        await client.query(
          'UPDATE bot_sites SET visits = visits + $2, updated_at = NOW() WHERE bot_id = $1 AND published = TRUE',
          [bot.id, randomInt(2, 18)],
        );
      } else if (action.type === 'site_update') {
        await client.query(
          `UPDATE bot_sites SET content = jsonb_set(content, '{lastUpdateNote}', to_jsonb($2::text), TRUE),
           updated_at = NOW() WHERE id = (SELECT id FROM bot_sites WHERE bot_id = $1 ORDER BY updated_at ASC LIMIT 1)`,
          [bot.id, 'به‌روزرسانی محتوایی توسط ' + bot.display_name],
        );
      } else if (action.type === 'ai_iteration') {
        await client.query(
          "UPDATE bot_ai_agents SET updated_at = NOW() WHERE bot_id = $1 AND status = 'ONLINE'",
          [bot.id],
        );
        await client.query(
          'INSERT INTO bot_memories (bot_id, memory_type, content, importance) VALUES ($1, $2, $3, $4)',
          [bot.id, 'project', 'در چرخه اخیر، وضعیت و کیفیت پاسخ‌گویی دستیار هوشمند بازبینی شد.', 3],
        );
      } else if (action.type === 'support_request') {
        await client.query(
          'INSERT INTO bot_support_tickets (bot_id, subject, body, priority) VALUES ($1, $2, $3, $4)',
          [bot.id, 'بررسی وضعیت سرویس میزبانی', 'مشتری در بررسی دوره‌ای پروژه، درخواست بررسی منابع و پایداری سرویس را ثبت کرده است.', bot.preferences?.priority === 'performance' ? 'HIGH' : 'NORMAL'],
        );
      } else if (action.type === 'service_purchase' && Number(bot.wallet_balance) >= 450000) {
        const balanceAfter = Number(bot.wallet_balance) - 450000;
        await client.query('UPDATE hosting_bots SET wallet_balance = $2 WHERE id = $1', [bot.id, balanceAfter]);
        await client.query(
          'INSERT INTO bot_wallet_transactions (bot_id, amount, balance_after, transaction_type, description) VALUES ($1, $2, $3, $4, $5)',
          [bot.id, -450000, balanceAfter, 'PURCHASE', 'خرید ارتقای منابع میزبانی برای پروژه'],
        );
        await client.query(
          'INSERT INTO bot_orders (bot_id, product_name, plan_name, amount, details) VALUES ($1, $2, $3, $4, $5::jsonb)',
          [bot.id, 'ارتقای منابع میزبانی', 'Growth', 450000, JSON.stringify({ cpu: '+1 vCPU', storage: '+10 GB NVMe', source: 'autonomous_customer' })],
        );
      } else if (action.type === 'service_purchase') {
        action.type = 'billing_review';
        action.summary = 'خرید را به دلیل محدودیت اعتبار به زمان دیگری موکول کرد.';
        action.mood = 'careful';
      }
      const details = {
        company: bot.company,
        goal: bot.current_goal,
        mood: action.mood,
        walletBalance: bot.wallet_balance,
        priority: bot.preferences?.priority ?? 'balanced',
        note: 'این فعالیت بر اساس شخصیت، صنعت و اولویت‌های ثبت‌شده مشتری تولید شده است.',
      };
      await client.query(
        'INSERT INTO bot_activity (bot_id, event_type, summary, details) VALUES ($1, $2, $3, $4::jsonb)',
        [bot.id, action.type, bot.display_name + ' ' + action.summary, JSON.stringify(details)],
      );
      await client.query(
        'UPDATE hosting_bots SET mood = $2, last_action_at = NOW(), updated_at = NOW() WHERE id = $1',
        [bot.id, action.mood],
      );
      output.push({ botId: bot.id, botName: bot.display_name, eventType: action.type, summary: bot.display_name + ' ' + action.summary });
    }
    return output;
  });
  return events;
}

adminBotsRouter.post('/simulate-tick', async (req, res) => {
  const input = validate(tickSchema, req.body ?? {});
  const events = await runCustomerWorldCycle(input.steps);
  res.json({ events, processed: events.length });
});

publicBotsRouter.get('/sites/:slug', async (req, res) => {
  const result = await query(
    `SELECT s.slug, s.domain, s.site_type AS "siteType", s.title, s.tagline, s.theme, s.content,
       s.visits, s.created_at AS "createdAt", b.display_name AS "createdBy", b.company
     FROM bot_sites s JOIN hosting_bots b ON b.id = s.bot_id
     WHERE s.slug = $1 AND s.published = TRUE`,
    [req.params.slug],
  );
  const site = result.rows[0];
  if (!site) throw new HttpError(404, 'وب‌سایت پیدا نشد', 'SITE_NOT_FOUND');
  await query('UPDATE bot_sites SET visits = visits + 1 WHERE slug = $1', [req.params.slug]);
  res.json({ site: { ...site, visits: Number(site.visits) + 1 } });
});

publicBotsRouter.get('/ai/:slug', async (req, res) => {
  const result = await query(
    `SELECT slug, domain, display_name AS "displayName", description, model_name AS "modelName",
       personality, status, commands
     FROM bot_ai_agents WHERE slug = $1`,
    [req.params.slug],
  );
  if (!result.rows[0]) throw new HttpError(404, 'دستیار پیدا نشد', 'AI_NOT_FOUND');
  res.json({ agent: result.rows[0] });
});

publicBotsRouter.post('/ai/:slug/command', async (req, res) => {
  const input = validate(commandSchema, req.body);
  const result = await query(
    'SELECT id, display_name, description, model_name, personality, status FROM bot_ai_agents WHERE slug = $1',
    [req.params.slug],
  );
  const agent = result.rows[0];
  if (!agent) throw new HttpError(404, 'دستیار پیدا نشد', 'AI_NOT_FOUND');
  if (agent.status !== 'ONLINE') throw new HttpError(503, 'دستیار موقتاً در دسترس نیست', 'AI_UNAVAILABLE');
  const command = input.command.trim();
  const normalized = command.toLowerCase();
  let output = '';
  let history: Array<{ role: string; content: string; createdAt: string }> = [];
  if (normalized === '/help' || normalized === 'help') {
    output = 'دستورهای در دسترس:\n/help  راهنما\n/about  معرفی\n/status  وضعیت سرویس\n/models  مدل‌های فعال\n/chat متن  گفتگو با دستیار\n/history  تاریخچه گفتگو\n/clear  پاک کردن تاریخچه';
  } else if (normalized === '/about' || normalized === 'about') {
    output = agent.description + ' من ' + agent.display_name + ' هستم و برای گفتگوهای فنی و ایده‌پردازی طراحی شده‌ام.';
  } else if (normalized === '/status' || normalized === 'status') {
    output = 'وضعیت: ONLINE\nمدل: ' + agent.model_name + '\nپاسخ‌گویی: آماده';
  } else if (normalized === '/models' || normalized === 'models') {
    output = agent.model_name + '\nمدل گفتگو و راهنمایی عمومی';
  } else if (normalized === '/clear' || normalized === 'clear') {
    await query('DELETE FROM bot_ai_messages WHERE agent_id = $1 AND session_id = $2', [agent.id, input.sessionId]);
    output = 'تاریخچه این نشست پاک شد.';
  } else if (normalized === '/history' || normalized === 'history') {
    const rows = await query(
      `SELECT role, content, created_at AS "createdAt" FROM bot_ai_messages
       WHERE agent_id = $1 AND session_id = $2 ORDER BY created_at DESC LIMIT 20`,
      [agent.id, input.sessionId],
    );
    history = rows.rows.map((row) => ({ role: String(row.role), content: String(row.content), createdAt: String(row.createdAt) })).reverse();
    output = history.length ? 'آخرین پیام‌های این گفتگو در پایین نمایش داده شده‌اند.' : 'هنوز گفتگویی در این نشست ثبت نشده است.';
  } else {
    const prompt = command.replace(/^\/chat\s*/i, '').trim();
    if (!prompt || prompt === command && command.startsWith('/')) {
      throw new HttpError(400, 'متن گفتگو را بعد از /chat وارد کنید', 'CHAT_TEXT_REQUIRED');
    }
    await query(
      "INSERT INTO bot_ai_messages (agent_id, session_id, role, content) VALUES ($1, $2, 'user', $3)",
      [agent.id, input.sessionId, prompt],
    );
    const lower = prompt.toLowerCase();
    if (/(typescript|javascript|react|node|کد|برنامه|python|پایتون)/i.test(lower)) {
      output = 'برای این موضوع پیشنهاد می‌کنم مسئله را به ورودی، خروجی و محدودیت‌ها تقسیم کنیم. اگر کد یا خطا را بفرستی، مرحله‌به‌مرحله بررسی می‌کنم.\n\nموضوعی که گفتی: ' + prompt.slice(0, 360);
    } else if (/(سلام|hello|hi|درود)/i.test(lower)) {
      output = 'سلام! خوشحالم اینجایی. روی چه پروژه‌ای کار می‌کنی؟ می‌توانیم از یک سؤال کوچک شروع کنیم.';
    } else {
      output = 'متوجه شدم. برای اینکه پاسخ دقیق‌تری بدهم، هدفت و نتیجه‌ای که انتظار داری را کمی مشخص‌تر کن.\n\nبرداشت من از درخواستت: ' + prompt.slice(0, 360);
    }
    await query(
      "INSERT INTO bot_ai_messages (agent_id, session_id, role, content) VALUES ($1, $2, 'assistant', $3)",
      [agent.id, input.sessionId, output],
    );
  }
  res.json({ output, history });
});
