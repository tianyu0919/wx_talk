import fs from 'fs';
import initSqlJs from 'sql.js';
import os from 'os';
import path from 'path';
import bplist from 'bplist-parser';

async function dump() {
    const dbPath = path.join(os.homedir(), 'Library', 'Group Containers', 'group.com.apple.usernoted', 'db2', 'db');
    const filebuffer = fs.readFileSync(dbPath);
    const SQL = await initSqlJs();
    const db = new SQL.Database(filebuffer);
    
    const query = `
        SELECT record.rec_id, app.identifier, record.data, record.delivered_date
        FROM record
        JOIN app ON record.app_id = app.app_id
        WHERE LOWER(app.identifier) = 'com.tencent.xinwechat'
        ORDER BY record.delivered_date DESC
        LIMIT 5
      `;
    const res = db.exec(query);
    console.log("WeChat notifications:");
    if (res.length > 0) {
        for (const row of res[0].values) {
            console.log("ID:", row[0], "Date:", row[3]);
            try {
                const parsed = await bplist.parseBuffer(Buffer.from(row[2]));
                console.log(JSON.stringify(parsed[0].req, null, 2));
            } catch(e) {
                console.log("bplist parse error:", e.message);
            }
        }
    } else {
        console.log("No WeChat notifications found in the database.");
    }
}
dump();
