// Gives or takes away admin access. Only someone with the database address in .env can run it.
//
//   npm run make-admin name@example.com     makes the account an admin and prints a setup code
//   npm run reset-admin name@example.com    for a lost phone: connects a new authenticator app
//   npm run remove-admin name@example.com   turns the admin back into a customer
import mongoose from 'mongoose';
import { createHash, randomInt } from 'node:crypto';

const SETUP_HOURS = 24;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const [action, address] = process.argv.slice(2);
const email = address?.trim().toLowerCase();

try {
  if (!['make', 'reset', 'remove'].includes(action) || !email) {
    throw new Error(
      'Write the email after the command, for example: npm run make-admin name@example.com',
    );
  }
  if (!process.env.MONGODB_URI)
    throw new Error('MONGODB_URI is missing. Check your .env file.');

  const { connection } = await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });
  const users = connection.collection('users');
  const mfa = connection.collection('admin_mfa');
  const sessions = connection.collection('admin_sessions');

  const user = await users.findOne({ email });
  if (!user)
    throw new Error(
      `No account uses ${email}. Sign up on the website first, then run this again.`,
    );

  if (action === 'remove') await remove();
  else await connectApp();

  async function remove() {
    // The role goes first: without it, everything else is already useless.
    await users.updateOne({ _id: user._id }, { $set: { role: 'customer' } });
    await sessions.deleteMany({ user: user._id });
    await mfa.deleteMany({ user: user._id });
    console.log(`\n${email} is no longer an admin.\n`);
  }

  async function connectApp() {
    if (action === 'reset' && user.role !== 'admin') {
      throw new Error(
        `${email} is not an admin. Use: npm run make-admin ${email}`,
      );
    }
    const current = await mfa.findOne({ user: user._id });
    if (action === 'make' && user.role === 'admin' && current?.enabledAt) {
      console.log(
        `\n${email} is already an admin. For a lost phone, use: npm run reset-admin ${email}\n`,
      );
      return;
    }

    const code = Array.from(
      { length: 16 },
      () => LETTERS[randomInt(LETTERS.length)],
    ).join('');
    await mfa.replaceOne(
      { user: user._id },
      {
        user: user._id,
        setupHash: createHash('sha256').update(code).digest('hex'),
        setupExpiresAt: new Date(Date.now() + SETUP_HOURS * 60 * 60 * 1000),
        lastStep: 0,
        attempts: 0,
      },
      { upsert: true },
    );
    await sessions.deleteMany({ user: user._id });
    await users.updateOne({ _id: user._id }, { $set: { role: 'admin' } });

    console.log(`
${email} is an admin.

Setup code:  ${code.match(/.{4}/g).join('-')}

1. Log in on the website and open /admin.
2. Enter the setup code, then scan the QR code with an authenticator app.

The code works once, for ${SETUP_HOURS} hours. Share it only with this admin.
`);
  }
} catch (error) {
  console.error(`\n${error.message}\n`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
