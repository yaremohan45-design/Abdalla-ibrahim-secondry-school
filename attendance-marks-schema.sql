-- Abdalla Ibrahim School: attendance and exam marks upgrade
-- Run this in Supabase SQL Editor. Safe to run more than once.

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  attendance_date date not null,
  status text not null check (status in ('Present','Absent','Late','Excused')),
  created_at timestamptz not null default now(),
  unique(student_id, attendance_date)
);

create table if not exists public.exam_marks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  subject text not null check (subject in ('Somali','Islamic','Arabic','English','Chemistry','Physics','Biology','Mathematics','Geography','History','ICT')),
  academic_year text not null,
  first_monthly numeric(5,2) check (first_monthly is null or first_monthly between 0 and 20),
  midterm_exam numeric(5,2) check (midterm_exam is null or midterm_exam between 0 and 80),
  second_monthly numeric(5,2) check (second_monthly is null or second_monthly between 0 and 20),
  final_exam numeric(5,2) check (final_exam is null or final_exam between 0 and 80),
  created_at timestamptz not null default now(),
  unique(student_id, subject, academic_year)
);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.attendance_records, public.exam_marks to authenticated;
alter table public.attendance_records enable row level security;
alter table public.exam_marks enable row level security;
drop policy if exists "Admins manage attendance" on public.attendance_records;
create policy "Admins manage attendance" on public.attendance_records for all to authenticated using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
drop policy if exists "Admins manage exam marks" on public.exam_marks;
create policy "Admins manage exam marks" on public.exam_marks for all to authenticated using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
