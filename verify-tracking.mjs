import assert from 'node:assert/strict';import fs from 'node:fs';
const read=n=>fs.readFileSync('public/'+n,'utf8');
assert.doesNotMatch(read('cinema.js'),/Календарь серий ›/);
assert.match(read('cinema.js'),/trackingCard\(d\)/);assert.match(read('app.js'),/airState\(d\)!=='live'/);
assert.match(read('index.html'),/data-track-inbox/);assert.match(read('games.js'),/Мои подписки/);
assert.match(read('app.js'),/track\.status/);assert.match(read('app.js'),/track\.set/);assert.match(read('app.js'),/track\.read/);
assert.match(read('app.js'),/Эфир по расписанию/);assert.match(read('app.js'),/Серия добавлена в каталог/);
assert.match(read('app.js'),/Не подключён сервис отправки/);assert.match(read('app.js'),/Не подключена отправка сообщений/);
console.log('OK: removed redundant movie calendar button, ongoing-only release tracking, inbox, profile settings, distinct statuses and honest external-channel state');
