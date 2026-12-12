-- Généré par scripts/generate-seed.ts — ne pas modifier à la main.

insert into public.challenges (id, title, description, category, duration_days, difficulty, xp_reward, xp_bonus, image_url, liturgical_window, is_published) values
  ('morning-7', '7 jours de prière du matin', 'Avant les écrans et l’agitation, quelques minutes pour offrir ta journée. Une semaine pour installer ce premier réflexe.', 'prayer', 7, 'easy', 10, 50, 'asset://sunrise-field', null, true),
  ('rosary-30', '30 jours avec le chapelet', 'Un chapelet par jour (ou une dizaine pour commencer) en méditant les mystères joyeux, lumineux, douloureux et glorieux.', 'prayer', 30, 'hard', 15, 200, 'asset://mist-forest', null, true),
  ('evening-7', '7 jours de prière du soir', 'Chaque soir, regarder sa journée sous le regard de Dieu : remercier, demander pardon, confier demain.', 'prayer', 7, 'easy', 10, 50, 'asset://night-stars', null, true),
  ('angelus-14', '14 jours avec l’Angélus', 'La prière de l’Incarnation, à midi, pour se rappeler que Dieu rejoint notre quotidien.', 'prayer', 14, 'medium', 10, 80, 'asset://poppies', null, true),
  ('regularity-21', '21 jours pour retrouver la régularité', 'Pas de performance : 5 minutes par jour, même imparfaites. Trois semaines pour retrouver un rythme qui te ressemble.', 'prayer', 21, 'medium', 10, 120, 'asset://bridge-path', null, true),
  ('gospel-7', '7 jours dans l’Évangile', 'Chaque jour, lis l’Évangile proposé par la liturgie et garde une phrase pour la journée.', 'bible', 7, 'easy', 10, 50, 'asset://bible-coffee', null, true),
  ('words-of-jesus-30', '30 jours avec les paroles de Jésus', 'L’Évangile de Marc est le plus court : un passage par jour pour le parcourir en un mois.', 'bible', 30, 'hard', 12, 180, 'asset://bible-hand', null, true),
  ('chapter-14', 'Un chapitre par jour pendant 14 jours', 'Quatorze jours pour suivre les premiers pas de l’Église, à raison d’un ou deux chapitres par jour.', 'bible', 14, 'medium', 12, 90, 'asset://bible-coffee', null, true),
  ('verses-7', 'Apprendre 7 versets', 'Un verset par jour à apprendre par cœur, pour le porter dans la journée.', 'bible', 7, 'medium', 10, 60, 'asset://forest-light', null, true),
  ('no-judging-7', '7 jours sans jugement', 'Remarquer ses jugements intérieurs et les remplacer par une prière pour la personne.', 'spiritual', 7, 'medium', 10, 60, 'asset://forest-lake', null, true),
  ('gratitude-7', '7 jours de gratitude', 'Chaque soir, nomme trois dons reçus dans ta journée et remercie Dieu pour chacun.', 'spiritual', 7, 'easy', 10, 50, 'asset://poppies', null, true),
  ('silence-14', '14 jours de silence quotidien', 'Dix minutes de silence chaque jour, sans téléphone, pour se rendre disponible à Dieu.', 'spiritual', 14, 'medium', 10, 90, 'asset://pier', null, true),
  ('patience-30', '30 jours pour travailler sa patience', 'Chaque jour, une situation concrète pour exercer la patience, et une prière le soir pour relire.', 'spiritual', 30, 'hard', 12, 180, 'asset://above-clouds', null, true),
  ('charity-7', '7 jours de charité', 'Un geste concret par jour : un service, une visite, un message, un don.', 'spiritual', 7, 'easy', 12, 60, 'asset://forest-light', null, true),
  ('advent', 'Parcours de l’Avent', 'Un pas chaque jour jusqu’au 24 décembre : prière, Parole et un geste d’attention.', 'liturgical', 28, 'medium', 12, 150, 'asset://night-stars', 'advent', true),
  ('lent', 'Parcours de Carême', 'Quarante jours pour revenir à Dieu, du mercredi des Cendres à Pâques.', 'liturgical', 46, 'hard', 12, 250, 'asset://above-clouds', 'lent', true),
  ('rosary-month', 'Octobre, mois du Rosaire', 'L’Église confie le mois d’octobre au Rosaire. Une dizaine par jour, à méditer.', 'liturgical', 31, 'medium', 10, 150, 'asset://mist-forest', 'rosary_month', true),
  ('holy-week', 'Semaine sainte', 'Des Rameaux à Pâques, un temps quotidien pour méditer la Passion et la Résurrection.', 'liturgical', 8, 'medium', 15, 100, 'asset://pier', 'holy_week', true),
  ('novena-immaculate', 'Neuvaine à l’Immaculée Conception', 'Une prière chaque jour pendant neuf jours pour se préparer à la fête de l’Immaculée Conception.', 'liturgical', 9, 'easy', 12, 70, 'asset://sunrise-field', 'novena_immaculate', true),
  ('novena-pentecost', 'Neuvaine à l’Esprit Saint', 'La plus ancienne des neuvaines : avec Marie et les Apôtres, attendre l’Esprit Saint.', 'liturgical', 9, 'easy', 12, 70, 'asset://sunrise-field', 'novena_pentecost', true)
on conflict (id) do update set title = excluded.title, description = excluded.description, duration_days = excluded.duration_days, xp_reward = excluded.xp_reward, xp_bonus = excluded.xp_bonus, liturgical_window = excluded.liturgical_window;

insert into public.badges (id, name, description, icon, criteria) values
  ('first_prayer', 'Premier pas', 'Valider ta première prière.', 'feather', '{"tier":"bronze","rule":"first_prayer"}'::jsonb),
  ('first_week', 'Une semaine entière', 'Sept jours consécutifs avec Dieu.', 'sunrise', '{"tier":"bronze","rule":"first_week"}'::jsonb),
  ('bible_7', 'Lampe pour mes pas', 'Lire la Bible pendant 7 jours.', 'book-open', '{"tier":"silver","rule":"bible_7"}'::jsonb),
  ('first_rosary', 'Premier chapelet', 'Prier ton premier chapelet.', 'circle-dot', '{"tier":"bronze","rule":"first_rosary"}'::jsonb),
  ('first_challenge', 'Promesse tenue', 'Terminer ton premier défi.', 'mountain', '{"tier":"silver","rule":"first_challenge"}'::jsonb),
  ('streak_30', 'Persévérance', '30 jours consécutifs de régularité.', 'flame', '{"tier":"gold","rule":"streak_30"}'::jsonb),
  ('habits_100', 'Cent petits pas', 'Accomplir 100 habitudes.', 'leaf', '{"tier":"gold","rule":"habits_100"}'::jsonb),
  ('challenges_10', 'Bâtisseur', 'Terminer 10 défis.', 'star', '{"tier":"gold","rule":"challenges_10"}'::jsonb)
on conflict (id) do update set name = excluded.name, description = excluded.description, icon = excluded.icon, criteria = excluded.criteria;
