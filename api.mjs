// The same schema is used on the server and in the editor.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
export const {cleanTitle,dramas}=runInNewContext(readFileSync(new URL('./public/schema.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('./public/catalog.js',import.meta.url),'utf8')+'\n;({cleanTitle,dramas})',{URL});
