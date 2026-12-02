// Copy every table in the configured MySQL database to a same-named MongoDB
// collection. MySQL is read-only here; Mongo writes are upserts keyed by the
// original primary key, so rerunning the command is safe and does not delete data.
require('dotenv').config();

const mysql = require('mysql2/promise');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const mongoUri = process.env.MONGO_URI;
if (!mongoUri) {
  console.error('MONGO_URI is missing. Add your MongoDB connection string to server/.env.');
  process.exit(1);
}

const quoteIdentifier = (name) => `\`${String(name).replace(/`/g, '``')}\``;

const stableId = (row, primaryKeys) => {
  if (primaryKeys.length === 1) return row[primaryKeys[0]];
  const key = primaryKeys.length
    ? primaryKeys.map((column) => [column, row[column]])
    : Object.entries(row).sort(([left], [right]) => left.localeCompare(right));
  const value = JSON.stringify(key);
  return primaryKeys.length ? value : crypto.createHash('sha256').update(value).digest('hex');
};

const main = async () => {
  let connection;
  const migrationFile = path.join(os.tmpdir(), `hr-nexus-mongo-migration-${process.pid}.js`);

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
      database: process.env.DB_NAME || 'hr_portal',
      dateStrings: true
    });

    const [tableRows] = await connection.query('SHOW TABLES');
    if (tableRows.length === 0) throw new Error('The configured MySQL database has no tables.');

    const results = [];
    for (const row of tableRows) {
      const table = Object.values(row)[0];
      const [primaryRows] = await connection.query(`SHOW KEYS FROM ${quoteIdentifier(table)} WHERE Key_name = 'PRIMARY' ORDER BY Seq_in_index`);
      const primaryKeys = primaryRows.map((key) => key.Column_name);
      const [records] = await connection.query(`SELECT * FROM ${quoteIdentifier(table)}`);
      const documents = records.map((record) => ({ ...record, _id: stableId(record, primaryKeys) }));

      fs.writeFileSync(migrationFile, `const docs = ${JSON.stringify(documents)};\nconst collection = db.getCollection(${JSON.stringify(table)});\nif (docs.length) { collection.bulkWrite(docs.map((doc) => ({ replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true } })), { ordered: true }); }\nprint(JSON.stringify({ collection: ${JSON.stringify(table)}, copied: docs.length }));\n`);
      execFileSync('mongosh', [mongoUri, '--quiet', '--file', migrationFile], { stdio: 'inherit' });
      results.push({ table, copied: records.length });
      console.log(`Copied ${records.length} rows from ${table}.`);
    }

    console.log(`Migration complete: ${results.length} collections copied. MySQL source data was not modified.`);
  } catch (error) {
    console.error('Migration stopped before completion:', error.message);
    process.exitCode = 1;
  } finally {
    if (connection) await connection.end();
    if (fs.existsSync(migrationFile)) fs.unlinkSync(migrationFile);
  }
};

main();
