/**
 * One walk through the classroom features with two real people: a teacher on a desktop and a
 * student on a phone. Sign-in uses the dev deployment's console OTP channel (the code is read from
 * `npx convex logs`). It creates an institute on the dev deployment each run. Screenshots go to
 * tests/e2e/shots (gitignored).
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

const TEACHER = '+919000000111';
const STUDENT = '+919000000222';
const SHOTS = 'tests/e2e/shots';

const watchOtp = (last4: string) => {
	const logs = spawn('npx', ['convex', 'logs'], { stdio: ['ignore', 'pipe', 'pipe'] });
	const attached = new Promise((r) => setTimeout(r, 5000));
	const code = new Promise<string>((resolve, reject) => {
		let buffer = '';
		const timer = setTimeout(() => (logs.kill(), reject(new Error('No OTP in the dev logs'))), 60_000);
		const read = (c: Buffer) => {
			buffer += c.toString();
			const m = new RegExp(`code for \\+91\\*+${last4}: (\\d{4,8})`).exec(buffer);
			if (m) (clearTimeout(timer), logs.kill(), resolve(m[1]));
		};
		logs.stdout.on('data', read);
		logs.stderr.on('data', read);
	});
	return { attached, code };
};

const errors: string[] = [];
const person = async (browser: Browser, phone: string, viewport: { width: number; height: number }) => {
	// A saved session saves a code: OTP sends are limited to 3 per 10 minutes per phone
	const state = `tests/e2e/.auth/walk-${phone.slice(-4)}.json`;
	const context = await browser.newContext({ viewport, ...(existsSync(state) ? { storageState: state } : {}) });
	const page = await context.newPage();
	page.on('pageerror', (e) => errors.push(`${phone.slice(-3)} pageerror: ${e.message}`));
	page.on('console', (m) => {
		if (m.type() === 'error') errors.push(`${phone.slice(-3)} console: ${m.text().slice(0, 200)}`);
	});
	await page.goto('/account');
	await page.waitForLoadState('networkidle');
	if (new URL(page.url()).pathname === '/account') return finish(page, context, state);
	await page.goto('/signin');
	const main = page.getByRole('main');
	const submit = main.locator('form button[type=submit]');
	const otp = watchOtp(phone.slice(-4));
	await otp.attached;
	await main.locator('#phone').fill(phone.replace(/^\+91/, ''));
	await submit.click();
	await main.locator('#otp').fill(await otp.code);
	await submit.click();
	const name = main.locator('#name');
	await expect(name.or(page.getByRole('button', { name: 'Account menu' }))).toBeVisible({ timeout: 30_000 });
	if (await name.isVisible()) {
		await name.fill(phone === TEACHER ? 'Test Teacher' : 'Test Student');
		await submit.click();
	}
	await expect(page.getByRole('button', { name: 'Account menu' })).toBeVisible({ timeout: 30_000 });
	return finish(page, context, state);
};

const finish = async (page: Page, context: BrowserContext, state: string) => {
	await page.goto('/profile');
	await page.waitForLoadState('networkidle');
	const dob = page.locator('input[type=date]');
	await expect(dob).toBeVisible({ timeout: 20_000 });
	if (await dob.isEnabled()) {
		await dob.fill('1990-01-01');
		await page.getByRole('main').locator('form button[type=submit]').click();
		await page.waitForURL((u) => !u.pathname.startsWith('/profile'), { timeout: 20_000 });
	}
	await context.storageState({ path: state });
	return page;
};
const go = async (page: Page, url: string) => {
	await page.goto(url);
	await page.waitForLoadState('networkidle');
};
const shot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });

test('teacher and student use a class end to end', async ({ browser }) => {
	test.setTimeout(300_000);
	const teacher = await person(browser, TEACHER, { width: 1366, height: 800 });
	const student = await person(browser, STUDENT, { width: 390, height: 844 });

	// Teacher creates a school and a class
	await go(teacher, '/institutes/new');
	await teacher.waitForLoadState('networkidle');
	await teacher.getByLabel('Name', { exact: false }).first().fill('Walk School');
	await teacher.getByLabel('What kind of place is it?').selectOption('school');
	await expect(teacher.getByLabel('What kind of place is it?')).toHaveValue('school');
	await teacher.getByRole('button', { name: 'Create' }).click();
	await teacher.waitForURL(/\/i\/[^/]+$/);
	const base = new URL(teacher.url()).pathname;
	await expect(teacher.getByRole('link', { name: 'Classes', exact: true }).first()).toBeVisible();
	await shot(teacher, '01-teacher-overview');

	await go(teacher, `${base}/batches`);
	await teacher.getByLabel('Name').fill('Class 9A');
	await teacher.getByRole('button', { name: 'Create' }).click();
	await teacher.waitForURL(/\/batches\/[^/]+$/);
	const classUrl = new URL(teacher.url()).pathname;
	await teacher.getByRole('tab', { name: 'People' }).click();
	const code = (await teacher.locator('strong').filter({ hasText: /^[A-Z0-9]{6,10}$/ }).first().textContent())!.trim();

	// Student joins with the code
	await go(student, `/join?code=${code}`);
	await expect(student.getByText('Class 9A')).toBeVisible();
	for (const box of await student.getByRole('checkbox').all()) await box.check();
	await student.getByRole('button', { name: 'Join', exact: true }).click();
	await student.waitForURL((u) => !u.pathname.startsWith('/join'), { timeout: 20_000 });
	await go(student, classUrl.replace(/\/batches\/.*/, '')); // the institute overview
	await expect(student.getByRole('link', { name: /Class 9A/ }).first()).toBeVisible();
	await shot(student, '02-student-overview-phone');

	// Stream: teacher posts, student comments
	await go(teacher, classUrl);
	await teacher.getByLabel('Post', { exact: true }).fill('Read chapter 2 tonight');
	await teacher.getByRole('button', { name: 'Post', exact: true }).click();
	await expect(teacher.getByText('Read chapter 2 tonight')).toBeVisible();
	await shot(teacher, '03-teacher-stream');
	await go(student, classUrl);
	await expect(student.getByText('Read chapter 2 tonight')).toBeVisible();
	await student.getByLabel('Comment').fill('Will do');
	await student.getByRole('button', { name: 'Send' }).click();
	await expect(student.getByText('Will do')).toBeVisible();
	await shot(student, '04-student-stream-phone');

	// Assignment: teacher assigns, student turns in, teacher returns a grade
	await teacher.getByRole('tab', { name: 'Classwork' }).click();
	await teacher.getByRole('button', { name: '+ New assignment' }).click();
	await teacher.locator('form.new').getByLabel('Title').fill('Essay on rivers');
	await teacher.getByRole('button', { name: 'Assign', exact: true }).click();
	await expect(teacher.getByRole('link', { name: /Essay on rivers/ })).toBeVisible();
	await shot(teacher, '05-teacher-classwork');

	await go(student, `${classUrl}?tab=classwork`);
	await student.getByRole('link', { name: /Essay on rivers/ }).click();
	await student.getByLabel('Answer').fill('Rivers carry water to the sea.');
	await student.getByRole('button', { name: 'Turn in' }).click();
	await expect(student.getByRole('button', { name: 'Update' })).toBeVisible();
	await shot(student, '06-student-turn-in-phone');

	await teacher.getByRole('link', { name: /Essay on rivers/ }).click();
	await teacher.getByLabel(/^Grade for/).fill('8');
	await teacher.getByRole('button', { name: 'Return', exact: true }).click();
	await expect(teacher.getByRole('button', { name: 'Update', exact: true })).toBeVisible();
	await shot(teacher, '07-teacher-grading');

	await student.reload();
	await expect(student.getByText('8 / 10')).toBeVisible();
	await shot(student, '08-student-result-phone');

	await go(teacher, `${classUrl}?tab=grades`);
	await expect(teacher.getByText('80%')).toBeVisible();
	await shot(teacher, '09-gradebook');

	// Messages: student to teacher; notification for the teacher
	await go(student, `${base}/messages`);
	await student.getByLabel('To').selectOption({ label: 'Test Teacher (owner)' });
	await student.getByLabel('Message').fill('Can I submit a day late?');
	await student.getByRole('button', { name: 'Send' }).click();
	await student.waitForURL(/\/messages\/[^/]+$/);
	await shot(student, '10-student-message-phone');
	await go(teacher, `${base}/notifications`);
	await expect(teacher.getByText(/New message from Test Student/)).toBeVisible();
	await shot(teacher, '11-teacher-notifications');

	// Office: a document opens and saves
	await go(teacher, `${base}/office`);
	await teacher.getByRole('button', { name: /New document/ }).click();
	await teacher.waitForURL(/\/office\/[^/]+$/);
	await teacher.getByRole('textbox', { name: 'Document' }).click();
	await teacher.keyboard.type('Lesson plan for week one');
	await expect(teacher.getByText('Saved')).toBeVisible({ timeout: 10_000 });
	await shot(teacher, '12-office-doc');

	expect(errors, errors.join('\n')).toEqual([]);
});
