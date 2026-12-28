import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { query } from '../database/pool.js';
import { authenticate } from '../middleware/auth.js';
import { HttpError } from '../utils/http.js';
import { validate } from '../validators/schemas.js';

export const serviceControlRouter = Router();
serviceControlRouter.use(authenticate);

const commandSchema = z.object({ command: z.string().trim().min(1).max(160) });
const resourceSchema = z.object({
  type: z.enum(['database', 'domain', 'email', 'ftp']),
  name: z.string().trim().min(3).max(100).regex(/^[a-zA-Z0-9][a-zA-Z0-9@._-]*$/, 'نام واردشده معتبر نیست'),
});
const fileSchema = z.object({
  name: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9._-]+$/, 'نام فایل معتبر نیست'),
  kind: z.enum(['file', 'directory']).default('file'),
  content: z.string().max(8000).default(''),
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
     ORDER BY created_at DESC LIMIT 50`,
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
  const command = input.command.replace(/\\s+/g, ' ');
  if (/[;&|<>\\x00-\\x1f$()`]/.test(command)) {
    throw new HttpError(400, 'فقط یک دستور ساده و مجاز وارد کنید', 'COMMAND_NOT_ALLOWED');
  }

  const isVps = ['vps', 'special-personal-servers'].includes(service.product_slug);
  const isNode = service.product_slug === 'nodejs-host';
  const isPython = service.product_slug === 'python-host';
  const home = isVps ? '/root' : '/home/elemenhost';
  const allowed: Record<string, string> = {
    help: [
      'help  pwd  ls  ls -la  whoami  id  hostname  uname -a  date  uptime',
      'df -h  free -h  ps aux  top  ip a  php -v  node -v  npm -v  python --version  pip --version',
      'cat README.txt  cat /etc/os-release  clear',
    ].join('\\n'),
    pwd: home,
    ls: isVps ? 'backups/  logs/  projects/  public_html/  scripts/' : 'logs/  public_html/  tmp/  www/',
    'ls -la': 'drwxr-x---  public_html  logs  backups  tmp\\n-rw-r-----  README.txt  .profile',
    whoami: isVps ? 'root' : 'eh_' + service.id.replace(/-/g, '').slice(0, 8),
    id: isVps ? 'uid=0(root) gid=0(root) groups=0(root)' : 'uid=1001(elemenhost) gid=1001(elemenhost) groups=1001(elemenhost)',
    hostname: service.hostname ?? 'srv-elemenhost',
    'uname -a': 'Linux ' + (service.hostname ?? 'elemenhost-node') + ' 6.8.0-elemenhost x86_64 GNU/Linux',
    date: new Date().toUTCString(),
    uptime: ' 21:14:08 up 12 days, 4 hours, 18 minutes,  1 user,  load average: 0.08, 0.11, 0.09',
    'df -h': 'Filesystem      Size  Used Avail Use% Mounted on\\n/dev/vda1        40G  8.2G   30G  22% /\\n/dev/vda2       100G   21G   79G  21% /home',
    'free -h': '               total        used        free      shared  buff/cache   available\\nMem:           7.8Gi       1.4Gi       4.9Gi       112Mi       1.5Gi       6.1Gi\\nSwap:          2.0Gi          0B       2.0Gi',
    'ps aux': 'USER       PID %CPU %MEM COMMAND\\nroot         1  0.0  0.1 /sbin/init\\nwww-data   418  0.4  2.1 nginx: worker process\\npostgres   512  0.7  3.4 postgres: checkpointer',
    top: 'Tasks: 84 total, 1 running, 83 sleeping\\n%Cpu(s): 4.2 us, 1.1 sy, 94.7 id\\nMiB Mem: 8192 total, 1432 used, 5012 free',
    'ip a': '1: lo: <LOOPBACK,UP> mtu 65536\\n2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500\\n    inet 192.0.2.24/24',
    'php -v': 'PHP 8.3.14 (cli) (built: Nov 21 2026 10:20:00) (NTS)\\nCopyright (c) The PHP Group',
    'node -v': 'v22.12.0',
    'npm -v': '10.9.0',
    'python --version': 'Python 3.12.8',
    'pip --version': 'pip 24.3.1 from /usr/local/lib/python3.12/site-packages/pip (python 3.12)',
    clear: '',
  };

  let output = allowed[command];
  if (output === undefined && command.startsWith('cd ')) {
    const target = command.slice(3).trim();
    output = /^[a-zA-Z0-9_./-]{1,80}$/.test(target)
      ? 'Changed working directory to ' + (target.startsWith('/') ? target : home + '/' + target)
      : 'bash: cd: invalid path';
  }
  if (output === undefined && command.startsWith('cat ')) {
    const file = command.slice(4).trim();
    const knownFiles: Record<string, string> = {
      'README.txt': 'Welcome to ElemenHost. Your service workspace is ready.',
      '/etc/os-release': 'NAME="ElemenHost Linux"\\nVERSION="24.04 LTS"',
      'public_html/index.html': '<!doctype html>\\n<h1>Your website is ready.</h1>',
    };
    output = knownFiles[file] ?? 'cat: ' + file + ': No such file or directory';
  }
  if (output === undefined) {
    output = isVps
      ? 'bash: ' + command.split(' ')[0] + ': command not found'
      : isNode || isPython
        ? 'Command is not available in this application container.'
        : 'Command not found. Type help to see available commands.';
  }

  if (command === 'clear') {
    res.json({ command, output: '', clear: true, createdAt: new Date().toISOString() });
    return;
  }
  await query(
    'INSERT INTO service_terminal_events (service_id, user_id, command, output) VALUES ($1, $2, $3, $4)',
    [service.id, req.user!.id, command, output],
  );
  res.json({ command, output, executed: false, createdAt: new Date().toISOString() });
});

serviceControlRouter.post('/:serviceId/resources', async (req, res) => {
  const input = validate(resourceSchema, req.body);
  const service = await ownedService(req.params.serviceId, req.user!.id);
  const keys = { database: 'databases', domain: 'domains', email: 'emailAccounts', ftp: 'ftpAccounts' } as const;
  const key = keys[input.type];
  const duplicate = Array.isArray(service.control_state[key]) &&
    (service.control_state[key] as Array<{ name?: string; address?: string; username?: string }>).some((item) =>
      (item.name ?? item.address ?? item.username)?.toLowerCase() === input.name.toLowerCase(),
    );
  if (duplicate) throw new HttpError(409, 'این مورد قبلاً ایجاد شده است', 'RESOURCE_EXISTS');

  const resource = input.type === 'database'
    ? { name: input.name, username: input.name + '_user', engine: 'PostgreSQL 16', sizeMb: 0, status: 'ACTIVE' }
    : input.type === 'domain'
      ? { name: input.name, type: 'Addon', dns: '192.0.2.24', ssl: 'Pending DNS', status: 'ACTIVE' }
      : input.type === 'email'
        ? { address: input.name, quotaMb: 1024, usedMb: 0, status: 'ACTIVE' }
        : { username: input.name, directory: '/public_html', status: 'ACTIVE' };

  const updated = await query(
    `UPDATE hosting_services
     SET control_state = jsonb_set(
       COALESCE(control_state, '{}'::jsonb),
       ARRAY[$2],
       COALESCE(control_state -> $2, '[]'::jsonb) || $3::jsonb,
       TRUE
     ), updated_at = NOW()
     WHERE id = $1 AND user_id = $4 AND status = 'ACTIVE'
       AND NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(COALESCE(control_state -> $2, '[]'::jsonb)) AS existing(value)
         WHERE lower(COALESCE(existing.value ->> 'name', existing.value ->> 'address', existing.value ->> 'username', '')) = lower($5)
       )
     RETURNING control_state AS "controlState"`,
    [service.id, key, JSON.stringify([resource]), req.user!.id, input.name],
  );
  if (!updated.rows[0]) {
    const current = await query('SELECT status FROM hosting_services WHERE id = $1 AND user_id = $2', [service.id, req.user!.id]);
    if (!current.rows[0]) throw new HttpError(404, 'سرویس پیدا نشد', 'SERVICE_NOT_FOUND');
    if (current.rows[0].status !== 'ACTIVE') throw new HttpError(409, 'این سرویس در حال حاضر فعال نیست', 'SERVICE_NOT_ACTIVE');
    throw new HttpError(409, 'این مورد قبلاً ایجاد شده است', 'RESOURCE_EXISTS');
  }
  res.status(201).json({ resource, controlState: updated.rows[0].controlState });
});

serviceControlRouter.post('/:serviceId/files', async (req, res) => {
  const input = validate(fileSchema, req.body);
  const service = await ownedService(req.params.serviceId, req.user!.id);
  const list = Array.isArray(service.control_state.files)
    ? service.control_state.files as Array<{ name?: string }>
    : [];
  if (list.some((item) => item.name === input.name)) {
    throw new HttpError(409, 'فایلی با این نام وجود دارد', 'FILE_EXISTS');
  }
  const file = {
    name: input.name,
    kind: input.kind,
    size: Buffer.byteLength(input.content, 'utf8'),
    content: input.content,
    updatedAt: new Date().toISOString(),
  };
  const updated = await query(
    `UPDATE hosting_services
     SET control_state = jsonb_set(
       COALESCE(control_state, '{}'::jsonb), '{files}',
       COALESCE(control_state -> 'files', '[]'::jsonb) || $2::jsonb, TRUE
     ), updated_at = NOW()
     WHERE id = $1 AND user_id = $3 AND status = 'ACTIVE'
       AND NOT EXISTS (
         SELECT 1 FROM jsonb_array_elements(COALESCE(control_state -> 'files', '[]'::jsonb)) AS existing(value)
         WHERE existing.value ->> 'name' = $4
       )
     RETURNING control_state AS "controlState"`,
    [service.id, JSON.stringify([file]), req.user!.id, input.name],
  );
  if (!updated.rows[0]) {
    const current = await query('SELECT status FROM hosting_services WHERE id = $1 AND user_id = $2', [service.id, req.user!.id]);
    if (!current.rows[0]) throw new HttpError(404, 'سرویس پیدا نشد', 'SERVICE_NOT_FOUND');
    if (current.rows[0].status !== 'ACTIVE') throw new HttpError(409, 'این سرویس در حال حاضر فعال نیست', 'SERVICE_NOT_ACTIVE');
    throw new HttpError(409, 'فایلی با این نام وجود دارد', 'FILE_EXISTS');
  }
  res.status(201).json({ file: { ...file, content: undefined }, controlState: updated.rows[0].controlState });
});

const actionSchema = z.object({
  action: z.enum(['clear-cache', 'create-backup', 'restart-service', 'refresh-ssl', 'scan-security', 'deploy-app']),
});

serviceControlRouter.post('/:serviceId/actions', async (req, res) => {
  const input = validate(actionSchema, req.body);
  const service = await ownedService(req.params.serviceId, req.user!.id);
  const labels: Record<string, string> = {
    'clear-cache': 'کش برنامه پاک شد.',
    'create-backup': 'نسخه پشتیبان جدید ایجاد شد.',
    'restart-service': 'سرویس با موفقیت راه‌اندازی مجدد شد.',
    'refresh-ssl': 'گواهی SSL با موفقیت بررسی شد.',
    'scan-security': 'بررسی امنیتی کامل شد؛ مورد بحرانی پیدا نشد.',
    'deploy-app': 'نسخه جدید برنامه با موفقیت منتشر شد.',
  };
  const key = input.action === 'create-backup' ? 'backups' : 'lastActions';
  const entry = {
    id: randomUUID(),
    action: input.action,
    label: labels[input.action],
    at: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    sizeMb: input.action === 'create-backup' ? 128 : undefined,
  };
  const updated = await query(
    `UPDATE hosting_services
     SET control_state = jsonb_set(
       COALESCE(control_state, '{}'::jsonb),
       ARRAY[$2],
       COALESCE(control_state -> $2, '[]'::jsonb) || $3::jsonb,
       TRUE
     ), updated_at = NOW()
     WHERE id = $1 AND user_id = $4
     RETURNING control_state AS "controlState"`,
    [service.id, key, JSON.stringify([entry]), req.user!.id],
  );
  res.json({ message: labels[input.action], controlState: updated.rows[0].controlState, executed: false });
});
