-- 029: the day a client's month starts (pay-cycle months).
--
-- NOT APPLIED. Written for the monthly check-in work. Apply it when you are
-- ready; nothing else is needed for it to take effect.
--
-- Someone paid on the 28th does not live in calendar months. With this column
-- the app treats a month as the cycle that ENDS in it: with month_start_day = 28,
-- 28 Oct to 27 Nov is "November", and from 28 Nov the client is in "December".
-- The default of 1 is a calendar month, so every existing client is unchanged.
--
-- Until this is applied the app still works: the chosen day is kept on the
-- device (localStorage) and the check-in says so. Saving to the database simply
-- starts working once the column exists.
--
-- No policy change: the existing clients update policy already lets a client
-- (and an adviser) update their own row.

alter table wealth_os.clients
  add column if not exists month_start_day smallint not null default 1
  check (month_start_day between 1 and 28);

comment on column wealth_os.clients.month_start_day is
  'Day of the month a pay-cycle month starts (1 = calendar month). A month is named for the month its cycle ends in.';
