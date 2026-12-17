// Run PageSpeed Insights (Lighthouse + Core Web Vitals) on many URLs, print a summary and save report.csv.
// Usage: APIFY_TOKEN=your_token node examples/audit.mjs <url> [more urls...]
//    or: APIFY_TOKEN=your_token node examples/audit.mjs urls.txt   (one URL per line)
// Optional: STRATEGY=desktop or both; FAIL_ON_DROP=1 exits with code 1 when a score dropped since the last run.
import fs from 'node:fs/promises';
import { ApifyClient } from 'apify-client';

const args = process.argv.slice(2);
const urls = args.length === 1 && !/^https?:/.test(args[0])
    ? (await fs.readFile(args[0], 'utf8')).split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('#'))
    : args;
if (urls.length === 0) {
    console.error('Usage: node examples/audit.mjs <url> [more urls...]  or  node examples/audit.mjs urls.txt');
    process.exit(1);
}
if (!process.env.APIFY_TOKEN) {
    console.error('Set APIFY_TOKEN first. You can find it at https://console.apify.com/settings/integrations');
    process.exit(1);
}

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });
const run = await client.actor('manta_labs/pagespeed-audit').call({
    urls,
    strategy: process.env.STRATEGY ?? 'mobile', // mobile, desktop or both
    compareWithPrevious: true, // remembers last run's scores in your Apify account
});

// One dataset row per URL and device. Pages Google could not load are listed but not charged.
const { items } = await client.dataset(run.defaultDatasetId).listItems();
const columns = ['url', 'strategy', 'status', 'performanceScore', 'accessibilityScore', 'bestPracticesScore', 'seoScore',
    'coreWebVitals', 'fieldLcpMs', 'fieldInpMs', 'fieldCls', 'labLcpMs', 'labTbtMs', 'performanceScoreChange', 'regression', 'topIssue'];
const rows = items.map((page) => ({ ...page, topIssue: page.topIssues?.[0]?.title ?? '' }));

for (const page of rows) {
    if (page.status !== 'ok') {
        console.log(`${page.url} (${page.strategy}): ${page.status} ${page.error ?? ''}`);
        continue;
    }
    const change = page.performanceScoreChange == null ? '' : ` (${page.performanceScoreChange > 0 ? '+' : ''}${page.performanceScoreChange} since last run)`;
    console.log(`${page.url} (${page.strategy}): performance ${page.performanceScore}${change}, Core Web Vitals ${page.coreWebVitals}` +
        (page.topIssue ? `, top issue: ${page.topIssue}` : ''));
}

const cell = (value) => (value == null ? '' : /[",\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value));
await fs.writeFile('report.csv', [columns.join(','), ...rows.map((row) => columns.map((c) => cell(row[c])).join(','))].join('\n') + '\n');
console.log(`\nSaved report.csv (${rows.length} rows)`);

const dropped = rows.filter((page) => page.regression);
if (process.env.FAIL_ON_DROP && dropped.length > 0) {
    console.error(`Performance dropped on: ${dropped.map((page) => `${page.url} (${page.strategy})`).join(', ')}`);
    process.exit(1);
}
