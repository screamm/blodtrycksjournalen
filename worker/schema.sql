CREATE TABLE IF NOT EXISTS entries (
  id        TEXT    PRIMARY KEY,
  datetime  TEXT    NOT NULL,
  systolic  INTEGER NOT NULL,
  diastolic INTEGER NOT NULL,
  pulse     INTEGER
);
