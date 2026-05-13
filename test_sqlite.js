import { execSync } from 'child_process';
import os from 'os';
import path from 'path';
import bplist from 'bplist-parser';

async function test() {
    const dbPath = path.join(os.homedir(), 'Library', 'Group Containers', 'group.com.apple.usernoted', 'db2', 'db');
    const query = `SELECT record.rec_id, hex(record.data) FROM record JOIN app ON record.app_id = app.app_id WHERE LOWER(app.identifier) LIKE '%wechat%' ORDER BY record.delivered_date DESC LIMIT 1;`;
    const cmd = `sqlite3 "${dbPath}" "${query}"`;
    const output = execSync(cmd).toString().trim();
    
    if (output) {
        const parts = output.split('|');
        const recId = parts[0];
        const hexData = parts[1];
        const buffer = Buffer.from(hexData, 'hex');
        
        const parsed = await bplist.parseBuffer(buffer);
        console.log("Rec ID:", recId);
        console.log(JSON.stringify(parsed[0].req, null, 2));
    } else {
        console.log("No data found.");
    }
}
test();
