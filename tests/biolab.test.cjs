const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { test, before, after } = require('node:test');
const { mkdir, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require('playwright-core');

const root = join(__dirname, '..');
const assets = new Map([
    ['/biolab.html', ['biolab.html', 'text/html']],
    ['/index.js', ['index.js', 'text/javascript']],
    ['/style.css', ['style.css', 'text/css']]
]);
let server, browser, origin;

before(async () => {
    server = createServer(async (req, res) => {
        const asset = assets.get(new URL(req.url, 'http://localhost').pathname);
        if (!asset) { res.writeHead(404).end(); return; }
        try {
            res.writeHead(200, { 'Content-Type': `${asset[1]};charset=utf-8` }).end(await readFile(join(root, asset[0])));
        } catch { res.destroy(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    origin = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch(process.env.BROWSER_PATH
        ? { executablePath: process.env.BROWSER_PATH }
        : { channel: 'chrome' });
});
after(async () => {
    await browser?.close();
    await new Promise(resolve => server?.close(resolve) ?? resolve());
});

async function start(t, { role = 'lab_manager', mobile = false, modules = {}, language = 'he' } = {}) {
    const context = await browser.newContext({
        viewport: mobile ? { width: 393, height: 852 } : { width: 1366, height: 960 },
        isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block'
    });
    const allowed = new Set([...assets.keys()].map(path => origin + path));
    const chart = await readFile(join(root, 'node_modules/chart.js/dist/chart.umd.min.js'));
    // Never send a browser request to the network. Chart.js is served from the
    // installed package; auth, fonts and all other remote requests are aborted.
    await context.route('**/*', route => {
        const url = route.request().url();
        if (allowed.has(url)) return route.continue();
        if (url === 'https://cdn.jsdelivr.net/npm/chart.js') return route.fulfill({ contentType: 'text/javascript', body: chart });
        return route.abort();
    });
    await context.addInitScript(lang => localStorage.setItem('language', lang), language);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    t.after(async () => { await context.close(); assert.deepEqual(errors, []); });
    await page.goto(origin + '/biolab.html');
    // Set only synthetic state after boot. Do not authenticate, load a lab, or
    // add a production-only test hook to the app.
    await page.evaluate(async ({ role, modules }) => {
        const lab = role === 'admin' ? 'ADMIN' : 'TEST-OFFICE';
        labInfoData = { name: 'סביבת הדגמה', status: 'active' };
        await enterLabAs(lab, { role, username: 'demo', name: 'משתמש הדגמה', uid: 'demo-user' });
        labInfoData = { name: 'סביבת הדגמה', status: 'active' };
        labModules = modules;
        const office = { category: 'general', quantity: 2, minQuantity: 20, unit: 'אריזות', supplier: 'Demo stationery' };
        inventory = [
            { ...office, name: 'תוויות למדפים', internalSku: 'OFF-100', adminSupply: 'shelf-labels' },
            { ...office, name: 'נייר למדפסת', internalSku: 'OFF-200', adminSupply: 'printer-paper', quantity: 20 },
            { ...office, name: 'טופס הדגמה ללא סיווג', internalSku: 'GEN-301' },
            { ...office, name: 'מדבקות אחריות', internalSku: 'OFF-300', expiryDate: '2000-01-01' },
            { ...office, name: 'תיקיות בהמתנה', internalSku: 'OFF-400', adminSupply: 'file-folders', minQuantity: 0 },
            { ...office, name: 'ציוד ללא כמות', internalSku: 'OFF-500', adminSupply: 'office-pens', quantity: null }
        ];
        finances = [
            { name: 'Office receipt', type: 'expense', date: '2026-01-12', amount: 42.5, approved: true, adminSupply: 'shelf-labels', invoiceData: 'DO NOT EXPORT' },
            { name: 'Office income', type: 'income', amount: 909, adminSupply: 'shelf-labels' },
            { name: 'Unclassified expense', type: 'expense', amount: 999 }
        ];
        orders = [
            { name: 'Printer paper', supplier: 'Not part of CSV', status: 'pending', price: 22, adminSupply: 'printer-paper', notes: 'DO NOT EXPORT' },
            { name: 'Unclassified order', supplier: 'Demo vendor', status: 'delivered', price: 999 }
        ];
        renderMenu();
        changeTab('dashboard');
    }, { role, modules });
    return page;
}

const nav = (page, tab) => page.locator(`.menu-item[data-tab="${tab}"]`);
const items = page => page.locator('.item-card .item-title');
const filter = (page, value) => page.locator(`.filter-chip[onclick="setFilter('inventory', '${value}')"]`);

async function still(page, name) {
    const dir = process.env.SCREENSHOT_DIR;
    if (!dir) return;
    await mkdir(dir, { recursive: true });
    await page.screenshot({ path: join(dir, `biolab-${name}.png`), animations: 'disabled' });
}

test('dashboard opens filtered office stock; shopping add is manual and cannot duplicate', async t => {
    const page = await start(t);
    const banner = page.locator('[data-office-stock-alert]');
    assert.match(await banner.innerText(), /1/);
    assert.equal(await page.locator('.alert-banner').count(), 2);
    await page.waitForFunction(() => !!Chart.getChart('dashboardChart'));
    await still(page, 'office-dashboard');
    await banner.focus();
    await page.keyboard.press('Enter');
    assert.equal(await nav(page, 'inventory').getAttribute('aria-current'), 'page');
    assert.equal(await filter(page, 'low-office').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await items(page).allTextContents(), ['תוויות למדפים']);
    assert.equal(await page.evaluate(() => shoppingListItems.length), 0);
    await still(page, 'office-inventory');
    await page.locator('[data-office-add]').click();
    await page.locator('[data-office-listed]').waitFor();
    assert.equal(await page.locator('[data-office-add]').count(), 0);
    assert.match(await page.locator('.live-toast').innerText(), /בסשן הנוכחי בלבד/);
    await page.evaluate(() => addLowOfficeSupply(0));
    assert.equal(await page.evaluate(() => shoppingListItems.length), 1);
    assert.equal(await page.evaluate(() => orders.length), 2);
    assert.equal(await page.evaluate(() => inventory[0].quantity), 2);
    await nav(page, 'shopping-list').click();
    assert.match(await page.locator('#contentArea li').innerText(), /תוויות למדפים.*× 1/);
    assert.doesNotMatch(await page.locator('#contentArea li').innerText(), /OFF-100|Demo stationery/);
});

test('search by item ID and combined filters; expiry shortcut resets stale search', async t => {
    const page = await start(t);
    await nav(page, 'inventory').click();
    const search = page.locator('#inventorySearchInput');
    await search.fill('off-200');
    await page.waitForFunction(() => document.querySelectorAll('.item-card').length === 1);
    assert.deepEqual(await items(page).allTextContents(), ['נייר למדפסת']);
    await filter(page, 'low-office').click();
    assert.equal(await items(page).count(), 0);
    await nav(page, 'dashboard').click();
    await page.locator('.alert-banner:not([data-office-stock-alert])').click();
    assert.equal(await search.inputValue(), '');
    assert.equal(await filter(page, 'expiring').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await items(page).allTextContents(), ['מדבקות אחריות']);
    for (const tab of ['calendar', 'orders', 'equipment', 'finances', 'reports']) {
        await nav(page, tab).click();
        assert.equal(await nav(page, tab).getAttribute('aria-current'), 'page');
        assert.ok((await page.locator('#contentArea').innerText()).trim());
    }
});

test('shopping shortcut respects role, module flags, and fixed supply types', async t => {
    const page = await start(t, { role: 'engineer' });
    await page.locator('[data-office-stock-alert]').click();
    assert.equal(await page.locator('[data-office-add]').count(), 0);
    await page.evaluate(() => { addLowOfficeSupply(0); exportOfficeCsv('expenses'); });
    assert.equal(await page.evaluate(() => shoppingListItems.length), 0);
    await page.evaluate(() => { currentUser.permissions = permissions.lab_manager; labModules['shopping-list'] = false; renderContent(); });
    assert.equal(await page.locator('[data-office-add]').count(), 0);
    await page.evaluate(() => { labModules['shopping-list'] = true; labModules.inventory = false; changeTab('dashboard'); });
    assert.equal(await page.locator('[data-office-stock-alert]').count(), 0);
    await page.evaluate(() => { labModules.inventory = true; for (const index of [1, 2, 3, 4, 5]) addLowOfficeSupply(index); });
    assert.equal(await page.evaluate(() => shoppingListItems.length), 0);
});

test('shopping save is scoped to the checklist and reports a mocked write failure', async t => {
    const page = await start(t);
    await page.locator('[data-office-stock-alert]').click();
    await page.evaluate(() => {
        window.testWritePaths = [];
        firebaseReady = true;
        database = { ref(path) {
            window.testWritePaths.push(path);
            return { async set() { throw new Error('Mock write denied'); } };
        } };
    });
    await page.locator('[data-office-add]').click();
    await page.locator('.live-toast').waitFor();
    assert.match(await page.locator('.live-toast').innerText(), /השמירה נכשלה/);
    assert.equal(await page.locator('[data-office-add]').count(), 1);
    assert.deepEqual(await page.evaluate(() => window.testWritePaths), ['labs/TEST-OFFICE/shoppingListItems']);
    assert.equal(await page.evaluate(() => shoppingListItems.length), 0);
    await page.evaluate(() => { firebaseReady = false; database = null; });
});

test('inventory and finance edit forms classify a row using a fixed office supply list', async t => {
    const page = await start(t);
    await nav(page, 'inventory').click();
    await page.locator('.item-card').filter({ hasText: 'טופס הדגמה ללא סיווג' }).locator('button[onclick^="editInventory"]').click();
    await page.locator('#modal_field_adminSupply').selectOption('file-folders');
    await page.locator('#richModalSubmitBtn').click();
    await filter(page, 'low-office').click();
    assert.deepEqual(await items(page).allTextContents(), ['תוויות למדפים', 'טופס הדגמה ללא סיווג']);
    await nav(page, 'finances').click();
    await page.locator('.item-card').filter({ hasText: 'Unclassified expense' }).locator('button[onclick^="editFinances"]').click();
    await page.locator('#modal_field_adminSupply').selectOption('office-pens');
    await page.locator('#richModalSubmitBtn').click();
    assert.equal(await page.evaluate(() => finances[2].adminSupply), 'office-pens');
    await nav(page, 'orders').click();
    await page.locator('.item-card').filter({ hasText: 'Unclassified order' }).locator('button[onclick^="editOrders"]').click();
    await page.locator('#modal_field_adminSupply').selectOption('printer-paper');
    await page.locator('#richModalSubmitBtn').click();
    assert.equal(await page.evaluate(() => orders[1].adminSupply), 'printer-paper');
});

async function download(page, selector) {
    const waiting = page.waitForEvent('download');
    await page.locator(selector).click();
    const result = await waiting;
    return [result.suggestedFilename(), await readFile(await result.path())];
}

test('invoice scanner opens visibly, saves a fictional expense and views it', async t => {
    const page = await start(t);
    await nav(page, 'finances').click();
    await page.locator('button[onclick="openInvoiceScanner()"]').click();
    const modal = page.locator('#invoiceModal');
    assert.match(await modal.locator('#invoiceSessionNote').innerText(), /רק עד רענון/);
    await page.waitForFunction(() => getComputedStyle(document.getElementById('invoiceModal')).opacity === '1');
    assert.equal(await modal.getAttribute('class'), 'rich-modal active');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'invoiceChooseFile');
    assert.ok(await modal.locator('.btn-primary').evaluate(el => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return hit === el || el.contains(hit);
    }));
    await still(page, 'invoice-open');
    const png = await page.evaluate(() => {
        const c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
        g.fillStyle = '#000'; g.font = '12px sans-serif'; g.fillText('DEMO', 8, 32);
        return c.toDataURL('image/png').split(',')[1];
    });
    await page.setInputFiles('#invoiceFileInput', { name: 'fictional-office-receipt.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await page.waitForFunction(() => getComputedStyle(document.getElementById('invoicePreview')).display === 'block');
    await page.fill('#invoiceName', 'ספק משרד בדיוני');
    await page.fill('#invoiceItemName', 'נייר למדפסת');
    await page.fill('#invoiceAmount', '89.9');
    await still(page, 'invoice-filled');
    await modal.locator('.btn-primary').click();
    await page.waitForFunction(() => !document.getElementById('invoiceModal').classList.contains('active'));
    assert.equal(await page.evaluate(() => finances.length), 4);
    assert.equal(await page.evaluate(() => finances[3].name), 'ספק משרד בדיוני');
    assert.ok(await page.evaluate(() => finances[3].invoiceData.startsWith('data:image/jpeg')));
    const card = page.locator('.item-card').filter({ hasText: 'ספק משרד בדיוני' });
    const [popup] = await Promise.all([page.context().waitForEvent('page'), card.locator('button[onclick^="viewInvoice"]').click()]);
    await popup.waitForLoadState();
    await popup.waitForFunction(() => document.querySelector('img')?.naturalWidth > 0);
    await popup.close();
    await page.locator('button[onclick="openInvoiceScanner()"]').click();
    await page.waitForFunction(() => document.getElementById('invoiceModal').classList.contains('active'));
    await page.keyboard.press('Escape');
    assert.equal(await modal.evaluate(el => el.inert), true);
    assert.ok(await page.locator('button[onclick="openInvoiceScanner()"]').evaluate(el => el === document.activeElement));
});

test('invoice form is reachable and stays inside the keyboard order at mobile width', async t => {
    const page = await start(t, { mobile: true });
    await page.locator('.theme-toggle').click();
    await page.locator('.nav-toggle').click();
    await nav(page, 'finances').click();
    await page.locator('button[onclick="openInvoiceScanner()"]').click();
    const modal = page.getByRole('dialog', { name: 'צירוף חשבונית' });
    assert.ok(await modal.evaluate(el => el.scrollWidth <= el.clientWidth));
    const cancel = modal.getByRole('button', { name: 'ביטול' });
    await cancel.focus();
    await page.keyboard.press('Tab');
    assert.ok(await modal.getByRole('button', { name: 'סגור', exact: true }).evaluate(el => el === document.activeElement));
    await modal.getByRole('button', { name: /בחירת קובץ/ }).focus();
    await still(page, 'invoice-mobile');
    await cancel.click();
    await page.waitForFunction(() => document.getElementById('invoiceModal').inert);
    assert.equal(await page.evaluate(() => finances.length), 3);
});

test('saved PDF invoices open embedded instead of navigating to a blocked data URL', async t => {
    const page = await start(t);
    await page.evaluate(() => {
        const pdf = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>';
        finances.push({ name: 'Fictional PDF supplier', itemName: 'Binders', amount: 10, type: 'expense', approved: false, date: '2026-01-15', invoiceData: 'data:application/pdf;base64,' + btoa(pdf), invoiceName: 'fictional-pdf', invoiceMime: 'application/pdf' });
        changeTab('finances');
    });
    const card = page.locator('.item-card').filter({ hasText: 'Fictional PDF supplier' });
    const [popup] = await Promise.all([
        page.context().waitForEvent('page'),
        card.locator('button[onclick^="viewInvoice"]').click()
    ]);
    await popup.waitForLoadState();
    assert.ok(await popup.evaluate(() => {
        const frame = document.querySelector('iframe');
        return frame && frame.src.startsWith('data:application/pdf');
    }));
    await popup.close();
});

test('accountant can download spreadsheet-readable, limited CSV files; JSON remains', async t => {
    const page = await start(t, { role: 'accountant' });
    await nav(page, 'export').click();
    await still(page, 'office-export');
    const [expenseName, expense] = await download(page, '[data-office-csv="expenses"]');
    const [orderName, order] = await download(page, '[data-office-csv="orders"]');
    assert.match(expenseName, /^biolab-office-expenses-\d{4}-\d{2}-\d{2}\.csv$/);
    assert.match(orderName, /^biolab-office-orders-\d{4}-\d{2}-\d{2}\.csv$/);
    assert.deepEqual([...expense.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
    assert.equal(expense.toString('utf8'), '\uFEFF"תאריך","ציוד משרדי","סכום (₪)","מאושר"\r\n"2026-01-12","תוויות למדפים",42.5,"כן"\r\n');
    assert.match(order.toString('utf8'), /"נייר למדפסת",22,/);
    assert.doesNotMatch(order.toString('utf8'), /999|Unclassified|DO NOT EXPORT|Not part of CSV/);
    const filePanel = page.getByRole('region', { name: 'קובצי נתונים' });
    assert.equal(await filePanel.getByRole('button').count(), 6);
    assert.equal(await filePanel.locator('.export-format').textContent(), '.json');
    for (const type of ['experiments', 'inventory', 'equipment', 'orders', 'finances']) {
        const [name, bytes] = await download(page, `button[onclick="exportData('${type}')"]`);
        assert.match(name, new RegExp(`^biolab-${type}-.*[.]json$`));
        assert.ok(Array.isArray(JSON.parse(bytes.toString('utf8'))));
    }
    const [debugName, debugBytes] = await download(page, '.export-screen button[onclick="exportDebugData()"]');
    assert.match(debugName, /^biolab-debug-.*[.]json$/);
    assert.equal(JSON.parse(debugBytes.toString('utf8')).system.firebaseReady, false);
    await page.evaluate(() => { labModules.orders = false; renderContent(); });
    assert.equal(await page.locator('[data-office-csv="orders"]').count(), 0);
    assert.equal(await page.locator('[data-office-csv="expenses"]').count(), 1);
    await page.evaluate(() => { labModules.finances = false; renderContent(); });
    assert.equal(await page.locator('.export-panel-office').count(), 0);
    assert.equal(await filePanel.getByRole('button').count(), 6);
});

test('admin local note says nothing was sent and records only a local entry', async t => {
    const page = await start(t, { role: 'admin' });
    await nav(page, 'admin-panel').click();
    const note = page.getByRole('button', { name: 'רישום הערה מקומית' });
    const initial = await page.evaluate(() => activityLog.length);
    const dialogs = [];
    page.on('dialog', async dialog => {
        dialogs.push(dialog.message());
        if (dialog.type() === 'prompt') await dialog.accept('בדיקת הערה בדיונית');
        else await dialog.accept();
    });
    await note.click();
    assert.equal(dialogs.length, 2);
    assert.match(dialogs[0], /לא תישלח לצוות/);
    assert.match(dialogs[1], /דבר לא נשלח לצוות/);
    assert.equal(await page.evaluate(() => activityLog.length), initial);
    assert.equal(await page.locator('.local-admin-notes li').innerText(), 'בדיקת הערה בדיונית');
    await still(page, 'office-local-note');
});

test('mobile navigation, RTL/LTR and light mode keep the new controls reachable', async t => {
    const page = await start(t, { mobile: true, language: 'en' });
    const toggle = page.locator('.nav-toggle');
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    await toggle.click();
    await nav(page, 'dashboard').click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    await page.getByRole('button', { name: /Low office supply stock/ }).click();
    assert.ok(await page.getByRole('button', { name: 'Add to shopping list' }).isVisible());
    await page.evaluate(() => changeLanguage('he'));
    await page.locator('.theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    assert.equal(await page.locator('body.light-mode').count(), 1);
    assert.ok(await page.getByRole('button', { name: 'הוסף לרשימת הקניות' }).isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await still(page, 'office-mobile');
});

test('mobile export has plain labels and keeps its download icon', async t => {
    const page = await start(t, { role: 'accountant', mobile: true });
    await page.locator('.nav-toggle').click();
    await nav(page, 'export').click();
    const orderExport = page.getByRole('button', { name: 'ייצוא הזמנות', exact: true });
    assert.ok(await orderExport.isVisible());
    const officeExport = page.locator('[data-office-csv="orders"]');
    assert.equal(await officeExport.locator('svg use').getAttribute('href'), '#i-download');
    assert.doesNotMatch(await page.locator('#contentArea').innerText(), /\p{Extended_Pictographic}/u);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    const exports = page.locator('.export-screen button');
    assert.equal(await exports.count(), 8);
    assert.ok(await exports.evaluateAll(buttons => buttons.every(button => button.getBoundingClientRect().height >= 44)));
    await still(page, 'export-mobile');
});

test('export keyboard order and format labels work in light LTR and narrow RTL', async t => {
    const page = await start(t, { role: 'accountant', mobile: true, language: 'en' });
    await page.locator('.nav-toggle').click();
    await nav(page, 'export').click();
    await page.locator('.theme-toggle').click();
    await page.setViewportSize({ width: 320, height: 780 });
    const screen = page.locator('.export-screen');
    const csvPanel = screen.getByRole('region', { name: 'Office supplies for Excel' });
    assert.equal(await csvPanel.locator('.export-format').textContent(), '.csv');
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    const expenses = csvPanel.getByRole('button', { name: 'Office expenses' });
    await expenses.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('button:focus').getAttribute('data-office-csv'), 'orders');
    assert.ok(await page.locator('button:focus').evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle === 'solid'));
    assert.ok(await screen.evaluate(el => el.scrollWidth <= el.clientWidth));
    await still(page, 'export-mobile-light');
    await page.evaluate(() => changeLanguage('ar'));
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    assert.equal(await screen.getByRole('button', { name: 'طلبات اللوازم المكتبية' }).count(), 1);
    assert.ok(await screen.evaluate(el => el.scrollWidth <= el.clientWidth));
});
