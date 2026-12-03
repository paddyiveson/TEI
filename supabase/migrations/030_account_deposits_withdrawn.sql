-- 030: money taken out of an account in a month (cash spent from savings).
--
-- NOT APPLIED. Written for the monthly check-in work. Apply it when you are
-- ready; nothing else is needed for it to take effect.
--
-- The check-in asks, for each cash account, "spent or taken out this month?".
-- That figure is what stops spending from savings reading as negative market
-- movement. It sits beside the month's deposit on account_deposits, one row an
-- account and month (already unique), so the table and its policies are unchanged.
--
-- Until this is applied the app still works: the figure is kept on the device
-- (localStorage) and used from there. Saving to the database starts working
-- once the column exists. The existing deposit saves never send this column
-- unless a figure is being saved, so they are unaffected before or after.

alter table wealth_os.account_deposits
  add column if not exists withdrawn_amount numeric
  check (withdrawn_amount is null or withdrawn_amount >= 0);

comment on column wealth_os.account_deposits.withdrawn_amount is
  'Money spent or taken out of the account in this month (a positive number). Null = not recorded.';
