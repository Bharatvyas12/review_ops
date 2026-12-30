-- =============================================================================
-- 0017  ZorShor Onboarding, Email OTP, ZorShor ID & PAN Card Support.
--
-- Adds:
--   * profiles.zorshor_id (unique memorable member ID, e.g. ZS-RAHUL-482)
--   * profiles.email_verified & profiles.onboarding_completed
--   * bank_details.pan_number (for payout TDS compliance)
--   * public.email_verifications + public.verify_email_otp() (service_role only)
--   * Updated user_save_bank_details() with optional 6th arg p_pan_number
--   * Updated prevent_profile_escalation() to lock server-managed onboarding cols
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Profile columns for ZorShor ID & onboarding progress
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists zorshor_id text,
  add column if not exists email_verified boolean not null default false,
  add column if not exists onboarding_completed boolean not null default false;

create unique index if not exists profiles_zorshor_id_upper_idx
  on public.profiles (upper(zorshor_id))
  where zorshor_id is not null;

comment on column public.profiles.zorshor_id is
  'Unique memorable ZorShor member ID (e.g. ZS-RAHUL-482) usable for sign-in.';
comment on column public.profiles.email_verified is
  'True once the user completes Email OTP verification.';
comment on column public.profiles.onboarding_completed is
  'True once Email OTP and Bank/PAN payout details are completed.';

-- -----------------------------------------------------------------------------
-- 2. PAN card column on bank_details + column-level grants
-- -----------------------------------------------------------------------------
alter table public.bank_details
  add column if not exists pan_number text;

alter table public.bank_details
  drop constraint if exists bank_details_pan_format;

alter table public.bank_details
  add constraint bank_details_pan_format
    check (pan_number is null or pan_number ~ '^[A-Z]{5}[0-9]{4}[A-Z]$');

comment on column public.bank_details.pan_number is
  'Indian PAN card number (ABCDE1234F) collected for payout TDS compliance.';

grant select (pan_number) on public.bank_details to authenticated;
grant insert (pan_number) on public.bank_details to authenticated;
grant update (pan_number) on public.bank_details to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Protect new server-managed profile fields from client self-escalation
-- -----------------------------------------------------------------------------
create or replace function public.prevent_profile_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin(auth.uid()) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.role := 'user';
    new.phone_verified := false;
    new.email_verified := false;
    new.onboarding_completed := false;
    new.zorshor_id := null;
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'only admins may change profiles.role' using errcode = '42501';
  end if;
  if new.phone_verified is distinct from old.phone_verified then
    raise exception 'phone_verified is managed by the server' using errcode = '42501';
  end if;
  if new.email_verified is distinct from old.email_verified then
    raise exception 'email_verified is managed by the server' using errcode = '42501';
  end if;
  if new.onboarding_completed is distinct from old.onboarding_completed then
    raise exception 'onboarding_completed is managed by the server' using errcode = '42501';
  end if;
  if new.zorshor_id is distinct from old.zorshor_id then
    raise exception 'zorshor_id is managed by the server' using errcode = '42501';
  end if;

  new.id := old.id;
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. Email OTP verifications table (register + reset_password)
-- -----------------------------------------------------------------------------
create table if not exists public.email_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    constraint email_verifications_user_id_fkey references public.profiles(id) on delete cascade,
  email text not null,
  purpose text not null check (purpose in ('register', 'reset_password')),
  code_hash text not null,
  attempts int not null default 0,
  max_attempts int not null default 5,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_verifications_user_idx
  on public.email_verifications (user_id, purpose, created_at desc);

create index if not exists email_verifications_live_idx
  on public.email_verifications (user_id, purpose)
  where consumed_at is null;

alter table public.email_verifications enable row level security;

revoke all on public.email_verifications from anon, authenticated;
grant all on public.email_verifications to service_role;

comment on table public.email_verifications is
  'One-time email verification & password-reset codes. Hash-only; service_role only.';

-- -----------------------------------------------------------------------------
-- 5. verify_email_otp: atomic consume + attempt cap + register flag flip
-- -----------------------------------------------------------------------------
create or replace function public.verify_email_otp(
  p_user_id uuid,
  p_purpose text,
  p_code_hash text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.email_verifications;
begin
  if p_user_id is null
     or p_purpose not in ('register', 'reset_password')
     or p_code_hash is null
     or length(p_code_hash) = 0
  then
    return 'invalid';
  end if;

  select * into v_row
    from public.email_verifications
   where user_id = p_user_id
     and purpose = p_purpose
     and consumed_at is null
   order by created_at desc
   limit 1
   for update;

  if not found then
    return 'missing';
  end if;

  if v_row.expires_at <= now() then
    update public.email_verifications set consumed_at = now() where id = v_row.id;
    return 'expired';
  end if;

  if v_row.attempts >= v_row.max_attempts then
    update public.email_verifications set consumed_at = now() where id = v_row.id;
    return 'too_many_attempts';
  end if;

  update public.email_verifications set attempts = attempts + 1 where id = v_row.id;

  if v_row.code_hash <> p_code_hash then
    return 'invalid';
  end if;

  update public.email_verifications set consumed_at = now() where id = v_row.id;

  if p_purpose = 'register' then
    update public.profiles set email_verified = true where id = p_user_id;
  end if;

  return 'verified';
end;
$$;

revoke all on function public.verify_email_otp(uuid, text, text) from public;
revoke execute on function public.verify_email_otp(uuid, text, text) from anon, authenticated;
grant execute on function public.verify_email_otp(uuid, text, text) to service_role;

-- -----------------------------------------------------------------------------
-- 6. user_save_bank_details: add p_pan_number (default null keeps 5-arg calls valid)
-- -----------------------------------------------------------------------------
drop function if exists public.user_save_bank_details(text, text, text, text, text);

create or replace function public.user_save_bank_details(
  p_account_holder_name text default null,
  p_account_number_encrypted text default null,
  p_account_number_last4 text default null,
  p_ifsc_code text default null,
  p_upi_id text default null,
  p_pan_number text default null
)
returns table (
  user_id uuid,
  account_holder_name text,
  account_number_last4 text,
  ifsc_code text,
  upi_id text,
  pan_number text,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_prev public.bank_details;
  v_existed boolean;
  v_holder text;
  v_req_enc text;
  v_req_last4 text;
  v_ifsc text;
  v_upi text;
  v_pan text;
  v_enc text;
  v_last4 text;
  v_changed boolean;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '42501', hint = 'auth_required';
  end if;

  select * into v_prev from public.bank_details b where b.user_id = v_user;
  v_existed := found;

  v_holder := nullif(btrim(coalesce(p_account_holder_name, '')), '');
  v_req_enc := nullif(btrim(coalesce(p_account_number_encrypted, '')), '');
  v_req_last4 := nullif(btrim(coalesce(p_account_number_last4, '')), '');
  v_ifsc := upper(nullif(btrim(coalesce(p_ifsc_code, '')), ''));
  v_upi := nullif(btrim(coalesce(p_upi_id, '')), '');
  v_pan := upper(nullif(btrim(coalesce(p_pan_number, '')), ''));

  v_enc := coalesce(v_req_enc, v_prev.account_number_encrypted);
  v_last4 := coalesce(v_req_last4, v_prev.account_number_last4);
  v_ifsc := coalesce(v_ifsc, v_prev.ifsc_code);
  v_upi := coalesce(v_upi, v_prev.upi_id);
  v_holder := coalesce(v_holder, v_prev.account_holder_name);
  v_pan := coalesce(v_pan, v_prev.pan_number);

  if v_enc is null and v_upi is null then
    raise exception 'provide a bank account or a UPI id'
      using errcode = 'P0001', hint = 'payout_required';
  end if;

  if v_req_enc is not null then
    if v_req_last4 is null or v_req_last4 !~ '^[0-9]{4}$' then
      raise exception 'the last four digits of the account number are required'
        using errcode = 'P0001', hint = 'invalid_last4';
    end if;
    if length(v_req_enc) > 2048 or v_req_enc !~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$' then
      raise exception 'the account number was not encrypted correctly'
        using errcode = 'P0001', hint = 'invalid_ciphertext';
    end if;
  end if;

  if v_enc is not null and v_ifsc is not null and v_ifsc !~ '^[A-Z]{4}0[A-Z0-9]{6}$' then
    raise exception 'enter a valid IFSC code' using errcode = 'P0001', hint = 'invalid_ifsc';
  end if;

  if v_req_enc is not null and (v_ifsc is null or v_ifsc !~ '^[A-Z]{4}0[A-Z0-9]{6}$') then
    raise exception 'an IFSC code is required with a bank account number'
      using errcode = 'P0001', hint = 'invalid_ifsc';
  end if;

  if v_upi is not null
     and (length(v_upi) > 256 or v_upi !~ '^[A-Za-z0-9._+-]{2,64}@[A-Za-z][A-Za-z0-9]{1,63}$')
  then
    raise exception 'enter a valid UPI id' using errcode = 'P0001', hint = 'invalid_upi';
  end if;

  if v_pan is not null and v_pan !~ '^[A-Z]{5}[0-9]{4}[A-Z]$' then
    raise exception 'enter a valid 10-character PAN card number'
      using errcode = 'P0001', hint = 'invalid_pan';
  end if;

  if v_holder is not null and length(v_holder) > 120 then
    raise exception 'the account holder name is too long'
      using errcode = 'P0001', hint = 'invalid_field';
  end if;

  v_changed := v_req_enc is not null
    and (not v_existed or v_req_enc is distinct from v_prev.account_number_encrypted);

  insert into public.bank_details (
    user_id, account_holder_name, account_number_encrypted, account_number_last4, ifsc_code, upi_id, pan_number
  )
  values (v_user, v_holder, v_enc, v_last4, v_ifsc, v_upi, v_pan)
  on conflict on constraint bank_details_pkey do update
    set account_holder_name = excluded.account_holder_name,
        account_number_encrypted = excluded.account_number_encrypted,
        account_number_last4 = excluded.account_number_last4,
        ifsc_code = excluded.ifsc_code,
        upi_id = excluded.upi_id,
        pan_number = excluded.pan_number,
        updated_at = now();

  insert into public.audit_log (admin_id, action, target_table, target_id, details)
  values (
    v_user,
    case when v_existed then 'update_bank_details' else 'create_bank_details' end,
    'bank_details',
    v_user,
    jsonb_build_object(
      'actor_role', 'user',
      'account_number_changed', v_changed,
      'account_number_last4', v_last4,
      'ifsc_code', v_ifsc,
      'upi_id', v_upi,
      'pan_present', v_pan is not null,
      'holder_name', v_holder
    )
  );

  return query
    select b.user_id, b.account_holder_name, b.account_number_last4, b.ifsc_code, b.upi_id, b.pan_number, b.updated_at
      from public.bank_details b
     where b.user_id = v_user;
end;
$$;

revoke all on function public.user_save_bank_details(text, text, text, text, text, text) from public;
revoke execute on function public.user_save_bank_details(text, text, text, text, text, text) from anon;
grant execute on function public.user_save_bank_details(text, text, text, text, text, text) to authenticated;
