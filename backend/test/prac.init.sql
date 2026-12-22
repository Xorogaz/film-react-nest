CREATE TABLE IF NOT EXISTS films (
    id uuid PRIMARY KEY,
    rating double precision NOT NULL,
    director text NOT NULL,
    tags text[] NOT NULL DEFAULT '{}',
    title text NOT NULL,
    about text NOT NULL,
    description text NOT NULL,
    image text NOT NULL,
    cover text NOT NULL
);

CREATE TABLE IF NOT EXISTS schedules (
    id uuid PRIMARY KEY,
    film_id uuid NOT NULL REFERENCES films (id) ON DELETE CASCADE,
    daytime timestamptz NOT NULL,
    hall integer NOT NULL CHECK (hall >= 0),
    rows integer NOT NULL CHECK (rows > 0),
    seats integer NOT NULL CHECK (seats > 0),
    price double precision NOT NULL CHECK (price >= 0),
    taken text[] NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS schedules_film_id_idx ON schedules (film_id);

ALTER TABLE films ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE schedules ALTER COLUMN id SET DEFAULT gen_random_uuid();
