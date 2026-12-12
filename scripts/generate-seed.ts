/// <reference types="node" />
/**
 * Génère supabase/seed.sql à partir des catalogues de l'application
 * (une seule source de vérité pour les défis et les badges).
 * Usage : npm run db:seed
 */
import { writeFileSync } from 'node:fs';
import { CHALLENGE_TEMPLATES } from '../src/data/challenges';
import { BADGES } from '../src/domain/badges';

const q = (s: string | null | undefined) => (s == null ? 'null' : `'${s.replace(/'/g, "''")}'`);
const lines: string[] = ['-- Généré par scripts/generate-seed.ts — ne pas modifier à la main.', ''];
lines.push('insert into public.challenges (id, title, description, category, duration_days, difficulty, xp_reward, xp_bonus, image_url, liturgical_window, is_published) values');
lines.push(
  CHALLENGE_TEMPLATES.map((c) => `  (${q(c.id)}, ${q(c.title)}, ${q(c.description)}, ${q(c.category)}, ${c.durationDays}, ${q(c.difficulty)}, ${c.xpPerDay}, ${c.xpBonus}, ${q(`asset://${c.image}`)}, ${q(c.liturgicalWindow ?? null)}, true)`).join(',\n') +
    '\non conflict (id) do update set title = excluded.title, description = excluded.description, duration_days = excluded.duration_days, xp_reward = excluded.xp_reward, xp_bonus = excluded.xp_bonus, liturgical_window = excluded.liturgical_window;',
);
lines.push('');
lines.push('insert into public.badges (id, name, description, icon, criteria) values');
lines.push(
  BADGES.map((b) => `  (${q(b.id)}, ${q(b.name)}, ${q(b.description)}, ${q(b.icon)}, ${q(JSON.stringify({ tier: b.tier, rule: b.id }))}::jsonb)`).join(',\n') +
    '\non conflict (id) do update set name = excluded.name, description = excluded.description, icon = excluded.icon, criteria = excluded.criteria;',
);
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), lines.join('\n') + '\n');
console.log(`seed.sql : ${CHALLENGE_TEMPLATES.length} défis, ${BADGES.length} badges`);
