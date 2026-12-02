// Code generated with AI assistance (Gemini / Claude), declared per the CIS046-3 brief.
// Usage: npm run make-admin -- <username-or-email>
import { closeDb, connectDb, usersCol } from '../db.js';

const identifier = process.argv[2]?.trim();
if (!identifier) {
  console.error('Usage: npm run make-admin -- <username-or-email>');
  process.exit(1);
}

await connectDb();
try {
  const user = await usersCol().findOneAndUpdate(
    { $or: [{ username: identifier }, { email: identifier.toLowerCase() }] },
    { $set: { role: 'admin', disabled: false } },
    { returnDocument: 'after' }
  );
  if (!user) {
    console.error(`No user found matching "${identifier}".`);
    process.exitCode = 1;
  } else {
    console.log(`Promoted "${user.username}" (${user.email}) to admin.`);
  }
} finally {
  await closeDb();
}
