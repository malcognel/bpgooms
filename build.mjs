import * as esbuild from 'esbuild';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
execSync('npx tailwindcss -c tailwind.config.cjs -i src/styles.css -o dist/app.css --minify', { stdio: 'inherit' });
await esbuild.build({ entryPoints: ['src/App.jsx'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: 'dist/app.js',
  define: { 'process.env.NODE_ENV': '"production"' }, jsx: 'automatic', loader: { '.js': 'jsx' }, legalComments: 'none', logLevel: 'warning' });
const css = fs.readFileSync('dist/app.css', 'utf8');
const js = fs.readFileSync('dist/app.js', 'utf8').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>BP GOOMS</title>
<meta name="claude:search" content="Business Plan Studio for a handmade ceramics studio brand: a financial planning web app with dashboard, business model canvas, competitor matrix, product unit economics, capex and staffing, 12-month P&amp;L and cash flow, break-even and roadmap tabs. Users edit tables, import or export Excel and JSON, and print a report. Clean white dashboard with indigo accents; a startup business plan and financial model tool.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap">
<style>${css}</style></head>
<body><div id="root"><div style="font:15px system-ui;color:#64748b;padding:40px">Đang tải Business Plan Studio…</div></div>
<script>${js}</script></body></html>`;
fs.writeFileSync('dist/index.html', html);
console.log('html bytes', html.length);
