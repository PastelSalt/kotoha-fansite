-- 0002_analytics_salts.sql — one random salt per Japan-time day for visitor hashes.
-- The app deletes a salt once its day is over, so a stored hash can no longer be tested against an address.
create table analytics_salts (
  day   date primary key,                     -- Japan-time calendar day
  salt  text not null check (char_length(salt) >= 32)
);
