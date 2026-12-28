import { Router } from 'express';
import { z } from 'zod';
import { query } from '../database/pool.js';
import { authenticate } from '../middleware/auth.js';
import { HttpError } from '../utils/http.js';
import { validate } from '../validators/schemas.js';

export const serviceControlRouter = Router();
serviceControlRouter.use(authenticate);

const commandSchema = z.object({
  command: z.string().trim().min(1).max(160),
});

type ServiceRow = {
  id: string;
  user_id: string;
  status: string;
  hostname: string | null;
  domain: string | null;
  resources: Record<string, unknown>;
  control_state: Record<string, unknown>;
  product_slug: string;
  product_name: string;
  plan_name: string;
  provisioned_at: string | null;
};

async function ownedService(serviceId: string, userId: string) {
  const result = await query<ServiceRow>(
    `SELECT s.id, s.user_id, s.status, s.hostname, s.domain, s.resources, s.control_state,
       p.slug AS product_slug, p.name_fa AS product_name, pl.name AS plan_name,
       s.provisioned_at
     FROM hosting_services s
     JOIN products p ON p.id = s.product_id
     JOIN plans pl ON pl.id = s.plan_id
     WHERE s.id = $1 AND s.user_id = $2`,
    [serviceId, userId],
  );
  const service = result.rows[0];
  if (!service) throw new HttpError(404, 'سرویس پیدا نشد', 'SERVICE_NOT_FOUND');
  if (service.status !== 'ACTIVE') {
    throw new HttpError(409, 'این سرویس در حال حاضر فعال نیست', 'SERVICE_NOT_ACTIVE');
  }
  return service;
}

serviceControlRouter.get('/:serviceId', async (req, res) => {
  const service = await ownedService(req.params.serviceId, req.user!.id);
  const events = await query(
    `SELECT command, output, created_at AS "createdAt"
     FROM service_terminal_events
     WHERE service_id = $1 AND user_id = $2
     ORDER BY created_at DESC LIMIT 20`,
    [service.id, req.user!.id],
  );
  res.json({
    service: {
      id: service.id,
      hostname: service.hostname,
      domain: service.domain,
      status: service.status,
      resources: service.resources,
      controlState: service.control_state,
      productSlug: service.product_slug,
      productName: service.product_name,
      planName: service.plan_name,
      provisionedAt: service.provisioned_at,
    },
    terminalHistory: events.rows.reverse(),
  });
});

serviceControlRouter.post('/:serviceId/terminal', async (req, res) => {
  const input = validate(commandSchema, req.body);
  const service = await ownedService(req.params.serviceId, req.user!.id);
  const command = input.command.trim().replace(/\s+/g, ' ');

  // Deliberately emulate a small command vocabulary. Never pass user input to a shell.
  const slug = service.product_slug;
  const isVps = slug === 'vps' || slug === 'special-personal-servers';
  const home = isVps ? '/root' : '/home/elemenhost';
  const outputs: Record<string, string> = {
    help: 'دستورات مجاز: help, pwd, ls, whoami, uname -a, uptime, df -h, free -h, php -v, node -v, python --version, clear',
    pwd: home,
    ls: isVps ? 'backups/  logs/  projects/  public_html/  scripts/' : 'logs/  public_html/  tmp/  www/',
    whoami: isVps ? 'root' : 'u' + service.id.replace(/-/g, '').slice(0, 8),
    'uname -a': 'Linux ' + (service.hostname ?? 'elemenhost-node') + ' 6.8.0-elemenhost x86_64 GNU/Linux',
    uptime: 'up 12 days, 4 hours, 18 minutes,  load average: 0.08, 0.11, 0.09',
    'df -h': 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/vda1        40G  8.2G   30G  22% /\n/dev/vda2       100G   21G   79G  21% /home',
    'free -h': '               total        used        free      shared  buff/cache   available\nMem:           7.8Gi       1.4Gi       4.9Gi       112Mi       1.5Gi       6.1Gi\nSwap:          2.0Gi          0B       2.0Gi',
    'php -v': 'PHP 8.3.14 (cli) (built: Nov 21 2026 10:20:00) (NTS)\nCopyright (c) The PHP Group',
    'node -v': 'v22.12.0',
    'python --version': 'Python 3.12.8',
    clear: '',
  };

  let output = outputs[command];
  if (output === undefined && command.startsWith('cd ')) {
    const target = command.slice(3).trim();
    output = /^[a-zA-Z0-9_./-]{1,80}$/.test(target)
      ? `مسیر کاری به‌صورت نمایشی تغییر کرد: ${target.startsWith('/') ? target : home + '/' + target}`
      : 'مسیر نامعتبر است.';
  }
  if (output === undefined && command.startsWith('cat ')) {
    const file = command.slice(4).trim();
    const knownFiles: Record<string, string> = {
      'README.txt': 'Welcome to ElemenHost. Service workspace is ready.',
      '/etc/os-release': 'NAME="ElemenHost Linux"\nVERSION="24.04 LTS"',
      'public_html/index.html': '<!doctype html>\n<h1>Your website is ready.</h1>',
    };
    output = knownFiles[file] ?? `cat: ${file}: No such file or directory`;
  }
  if (output === undefined) {
    output = isVps
      ? `bash: ${command.split(' ')[0]}: command not found (دستور در محیط مدیریت این سرویس در دسترس نیست)`
      : 'این دستور در ترمینال میزبانی وب پشتیبانی نمی‌شود. برای فهرست دستورات help را اجرا کنید.';
  }

  // Reject shell composition and control characters before recording anything.
  if (/[;&|<>\x00-\x1f$()`]/.test(command)) {
    throw new HttpError(400, 'فقط یک دستور ساده و مجاز وارد کنید', 'COMMAND_NOT_ALLOWED');
  }

  await query(
    'INSERT INTO service_terminal_events (service_id, user_id, command, output) VALUES ($1, $2, $3, $4)',
    [service.id, req.user!.id, command, output],
  );
  res.json({ command, output, executed: false, createdAt: new Date().toISOString() });
});

const actionSchema = z.object({
  action: z.enum(['clear-cache', 'create-backup', 'restart-service', 'refresh-ssl']),
});

serviceControlRouter.post('/:serviceId/actions', async (req, res) => {
  const input = validate(actionSchema, req.body);
  const service = await ownedService(req.params.serviceId, req.user!.id);
  const labels: Record<string, string> = {
    'clear-cache': 'کش برنامه پاک شد.',
    'create-backup': 'نسخه پشتیبان جدید به فهرست نسخه‌ها اضافه شد.',
    'restart-service': 'درخواست راه‌اندازی مجدد سرویس ثبت شد.',
    'refresh-ssl': 'وضعیت گواهی SSL به‌روزرسانی شد.',
  };
  const key = input.action === 'create-backup' ? 'backups' : 'lastActions';
  const entry = { action: input.action, label: labels[input.action], at: new Date().toISOString() };
  const update = await query(
    `UPDATE hosting_services
     SET control_state = jsonb_set(
       COALESCE(control_state, '{}'::jsonb),
       ARRAY[$2],
       COALESCE(control_state -> $2, '[]'::jsonb) || $3::jsonb,
       TRUE
     ),
     updated_at = NOW()
     WHERE id = $1 AND user_id = $4
     RETURNING control_state AS "controlState"`,
    [service.id, key, JSON.stringify([entry]), req.user!.id],
  );
  res.json({ message: labels[input.action], controlState: update.rows[0].controlState, executed: false });
});
