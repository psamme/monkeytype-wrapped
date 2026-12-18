import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

const count = (key: string) => integer(key).notNull().default(0);
export const visits = sqliteTable('visits', {
 id:text('id').primaryKey(), visitor:text('visitor').notNull(),
 started:integer('started').notNull(), seen:integer('seen').notNull(),
 source:text('source').notNull(), device:text('device').notNull(),
 seconds:count('seconds'), load_ms:count('load_ms'), fcp:count('fcp'), lcp:count('lcp'),
 build_ms:count('build_ms'), files:count('files'), paste:count('paste'),
 made:count('made'), failed:count('failed'), play:count('play'), end_play:count('end_play'),
 card:count('card'), png:count('png'), mp4:count('mp4'), zip:count('zip'),
 export_error:count('export_error'), account:count('account'), copied:count('copied'), theme:count('theme')
},t=>[index('visit_date').on(t.started),index('visit_recent').on(t.seen)]);
