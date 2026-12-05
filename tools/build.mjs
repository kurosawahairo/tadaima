// Build the single-file distributable: dist/index.html
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const order = ['logic.js', 'story_calls.js', 'story_scenes.js', 'story_present.js', 'story_end.js', 'story_notes.js', 'visuals.js', 'audio.js', 'engine.js'];
let js = order.map(f => `/* ---- ${f} ---- */\n` + src(f)).join('\n');
if (/<\/script/i.test(js)) throw new Error('script terminator inside JS');
const css = src('styles.css');
let html = src('index.html').replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'index.html'), html);
console.log('dist/index.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
