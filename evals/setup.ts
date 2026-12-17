import { config } from "dotenv";

// The AI keys live in .env.local, which Next.js reads but Vitest does not.
config({ path: ".env.local", quiet: true });
