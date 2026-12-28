import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { pool } from '../database/pool.js';

async function main() {
  const terminal = createInterface({ input: stdin, output: stdout });
  try {
    console.log('\nElemenHost — Create Admin Account');
    console.log('این ابزار فقط حسابی را که قبلاً ثبت‌نام کرده به مدیر ارتقا می‌دهد.\n');
    const email = (await terminal.question('Registered user email: ')).trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('ایمیل معتبر نیست.');
    }

    const result = await pool.query<{ id: string; email: string; full_name: string; role: string }>(
      `SELECT u.id, u.email, u.full_name, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.email = $1 AND u.is_active = TRUE`,
      [email],
    );
    const user = result.rows[0];
    if (!user) {
      throw new Error('کاربر فعالی با این ایمیل پیدا نشد. ابتدا از سایت ثبت‌نام کند.');
    }
    if (user.role === 'ADMIN') {
      console.log(`\n${user.email} از قبل مدیر است.`);
      return;
    }

    console.log(`\nAccount: ${user.full_name} <${user.email}>`);
    console.log('Role: USER → ADMIN');
    const confirmation = await terminal.question('برای تأیید دقیقاً PROMOTE را وارد کنید: ');
    if (confirmation !== 'PROMOTE') {
      console.log('لغو شد؛ هیچ تغییری انجام نشد.');
      return;
    }

    const updated = await pool.query<{ email: string; full_name: string }>(
      `UPDATE users
       SET role_id = (SELECT id FROM roles WHERE name = 'ADMIN'), updated_at = NOW()
       WHERE id = $1
       RETURNING email, full_name`,
      [user.id],
    );
    if (!updated.rows[0]) throw new Error('ارتقای حساب انجام نشد.');
    console.log(`\nموفق! ${updated.rows[0].email} اکنون مدیر ElemenHost است.`);
    console.log('از حساب خارج شوید و دوباره وارد شوید تا نشست جدید ایجاد شود.');
  } finally {
    terminal.close();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error('\nخطا:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
