-- Additive community feed migration. Existing catalogue and profile tables are unchanged.
CREATE TABLE IF NOT EXISTS club_posts (id INTEGER PRIMARY KEY AUTOINCREMENT, person TEXT NOT NULL, author TEXT NOT NULL, portrait INTEGER NOT NULL, frame INTEGER NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('post','news','poll','collection')), body TEXT NOT NULL, image TEXT NOT NULL DEFAULT '', extra TEXT NOT NULL DEFAULT '{}', created INTEGER NOT NULL, visible INTEGER NOT NULL DEFAULT 0 CHECK(visible IN (0,1)), pinned INTEGER NOT NULL DEFAULT 0 CHECK(pinned IN (0,1)));
CREATE INDEX IF NOT EXISTS club_posts_feed ON club_posts(visible,pinned,created,id);
CREATE INDEX IF NOT EXISTS club_posts_person ON club_posts(person,created);
CREATE TABLE IF NOT EXISTS club_comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post INTEGER NOT NULL REFERENCES club_posts(id) ON DELETE CASCADE, person TEXT NOT NULL, author TEXT NOT NULL, portrait INTEGER NOT NULL, frame INTEGER NOT NULL, body TEXT NOT NULL, parent INTEGER REFERENCES club_comments(id) ON DELETE CASCADE, created INTEGER NOT NULL, visible INTEGER NOT NULL DEFAULT 0 CHECK(visible IN (0,1)));
CREATE INDEX IF NOT EXISTS club_comments_post ON club_comments(post,visible,created,id);
CREATE INDEX IF NOT EXISTS club_comments_person ON club_comments(person,created);
CREATE TABLE IF NOT EXISTS club_reactions (kind TEXT NOT NULL CHECK(kind IN ('post','comment')), entry INTEGER NOT NULL, person TEXT NOT NULL, value INTEGER NOT NULL CHECK(value IN (-1,1)), created INTEGER NOT NULL, PRIMARY KEY(kind,entry,person));
CREATE INDEX IF NOT EXISTS club_reactions_period ON club_reactions(kind,created,entry);
CREATE TABLE IF NOT EXISTS club_reaction_history (kind TEXT NOT NULL, entry INTEGER NOT NULL, person TEXT NOT NULL, week INTEGER NOT NULL, value INTEGER NOT NULL CHECK(value IN(-1,0,1)), PRIMARY KEY(kind,entry,person,week));
CREATE INDEX IF NOT EXISTS club_reaction_history_week ON club_reaction_history(week,kind,entry);
CREATE TABLE IF NOT EXISTS club_poll_votes (post INTEGER NOT NULL REFERENCES club_posts(id) ON DELETE CASCADE, person TEXT NOT NULL, choice INTEGER NOT NULL CHECK(choice BETWEEN 0 AND 5), PRIMARY KEY(post,person));
CREATE TABLE IF NOT EXISTS club_reports (kind TEXT NOT NULL CHECK(kind IN ('post','comment')), entry INTEGER NOT NULL, person TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(kind,entry,person));
CREATE TABLE IF NOT EXISTS club_weekly_winners (week INTEGER NOT NULL, category TEXT NOT NULL CHECK(category IN ('commentators','authors')), place INTEGER NOT NULL CHECK(place BETWEEN 1 AND 5), person TEXT NOT NULL, score INTEGER NOT NULL, PRIMARY KEY(week,category,place), UNIQUE(week,category,person));
CREATE TABLE IF NOT EXISTS club_weekly_closed (week INTEGER NOT NULL, category TEXT NOT NULL, PRIMARY KEY(week,category));
CREATE TABLE IF NOT EXISTS club_awards (week INTEGER NOT NULL, category TEXT NOT NULL, person TEXT NOT NULL, card TEXT NOT NULL, rarity INTEGER NOT NULL CHECK(rarity BETWEEN 0 AND 4), PRIMARY KEY(week,category,person), UNIQUE(person,card));
