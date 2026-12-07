-- Masa Pro boleh pecahan setengah bulan (1,5 / 3 / 4,5 / 6 bulan).
-- 0,5 bulan dihitung 15 hari. Aman dijalankan ulang.
begin;

alter table public.bgy_users alter column grant_months type numeric(4,1) using grant_months::numeric;

-- Ganti versi integer dengan versi numeric (pemanggil lama dengan angka bulat tetap jalan).
drop function if exists public.bgy_pro_end(timestamptz, integer, timestamptz);
create or replace function public.bgy_pro_end(p_from timestamptz, p_months numeric, p_now timestamptz default now())
returns timestamptz
language sql immutable set search_path = '' as $$
  select greatest(
    p_from + make_interval(months => floor(p_months)::int, days => round((p_months - floor(p_months)) * 30)::int),
    case when p_now >= timestamptz '2026-11-01 00:00:00+07' and p_now < timestamptz '2026-12-01 00:00:00+07'
         then timestamptz '2027-06-30 23:59:59+07' end
  );
$$;
revoke all on function public.bgy_pro_end(timestamptz, numeric, timestamptz) from public, anon, authenticated;

drop function if exists public.admin_issue_license(text, integer);
create or replace function public.admin_issue_license(p_email text, p_months numeric default 6)
returns table (email text, code text, active_until timestamptz, activated boolean)
language plpgsql security definer set search_path = '' as $$
declare
  normalized_email text := lower(trim(coalesce(p_email, '')));
  r public.bgy_users;
begin
  if not public.is_pak_choy_admin() then raise exception 'Akses admin diperlukan.'; end if;
  if normalized_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Email tidak valid.'; end if;
  if p_months is null or p_months < 0.5 or p_months > 24 or (p_months * 2) <> floor(p_months * 2) then
    raise exception 'Lama Pro harus kelipatan setengah bulan, 0,5–24 bulan.';
  end if;
  perform public.bgy_request_activation_code(normalized_email, 'wali_kelas');
  select * into r from public.bgy_users u where u.email = normalized_email and u.access = 'wali_kelas' for update;
  if r.activated_at is null then
    update public.bgy_users u set grant_months = p_months where u.id = r.id returning * into r;
  else
    update public.bgy_users u set is_pro = true, grant_months = p_months,
      active_until = public.bgy_pro_end(greatest(coalesce(u.active_until, now()), now()), p_months)
      where u.id = r.id returning * into r;
  end if;
  return query select r.email, r.code, r.active_until, r.activated_at is not null;
end;
$$;
revoke all on function public.admin_issue_license(text, numeric) from public, anon;
grant execute on function public.admin_issue_license(text, numeric) to authenticated;

commit;
