create table if not exists public.design_tokens (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  tokens jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger if not exists set_design_tokens_updated_at
before update on public.design_tokens
for each row
execute function public.set_updated_at();

alter table public.design_tokens enable row level security;

create policy if not exists "Design tokens readable by authenticated users"
  on public.design_tokens
  for select
  using (auth.role() = 'authenticated' or auth.role() = 'service_role');

create policy if not exists "Admins manage design tokens"
  on public.design_tokens
  for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

insert into public.design_tokens (name, tokens)
values (
  'default',
  jsonb_build_object(
    'colors', jsonb_build_object(
      'light', jsonb_build_object(
        'background', '0 0% 100%',
        'foreground', '220 13% 13%',
        'card', '0 0% 100%',
        'card-foreground', '220 13% 13%',
        'popover', '0 0% 100%',
        'popover-foreground', '220 13% 13%',
        'primary', '221 83% 53%',
        'primary-foreground', '0 0% 100%',
        'secondary', '220 13% 95%',
        'secondary-foreground', '220 13% 13%',
        'muted', '220 13% 95%',
        'muted-foreground', '220 9% 46%',
        'accent', '210 100% 95%',
        'accent-foreground', '221 83% 53%',
        'destructive', '0 84% 60%',
        'destructive-foreground', '0 0% 100%',
        'border', '220 13% 91%',
        'input', '220 13% 91%',
        'ring', '221 83% 53%',
        'sidebar-background', '220 13% 98%',
        'sidebar-foreground', '220 13% 13%',
        'sidebar-primary', '221 83% 53%',
        'sidebar-primary-foreground', '0 0% 100%',
        'sidebar-accent', '220 13% 95%',
        'sidebar-accent-foreground', '220 13% 13%',
        'sidebar-border', '220 13% 91%',
        'sidebar-ring', '221 83% 53%',
        'success', '142 71% 45%',
        'success-foreground', '0 0% 100%',
        'warning', '38 92% 50%',
        'warning-foreground', '0 0% 100%',
        'info', '199 89% 48%',
        'info-foreground', '0 0% 100%'
      ),
      'dark', jsonb_build_object(
        'background', '220 13% 9%',
        'foreground', '0 0% 95%',
        'card', '220 13% 11%',
        'card-foreground', '0 0% 95%',
        'popover', '220 13% 11%',
        'popover-foreground', '0 0% 95%',
        'primary', '221 83% 53%',
        'primary-foreground', '0 0% 100%',
        'secondary', '220 13% 16%',
        'secondary-foreground', '0 0% 95%',
        'muted', '220 13% 16%',
        'muted-foreground', '220 9% 65%',
        'accent', '220 13% 16%',
        'accent-foreground', '0 0% 95%',
        'destructive', '0 84% 60%',
        'destructive-foreground', '0 0% 100%',
        'border', '220 13% 16%',
        'input', '220 13% 16%',
        'ring', '221 83% 53%',
        'sidebar-background', '220 13% 9%',
        'sidebar-foreground', '0 0% 95%',
        'sidebar-primary', '221 83% 53%',
        'sidebar-primary-foreground', '0 0% 100%',
        'sidebar-accent', '220 13% 16%',
        'sidebar-accent-foreground', '0 0% 95%',
        'sidebar-border', '220 13% 16%',
        'sidebar-ring', '221 83% 53%',
        'success', '142 71% 45%',
        'success-foreground', '0 0% 100%',
        'warning', '38 92% 50%',
        'warning-foreground', '0 0% 100%',
        'info', '199 89% 48%',
        'info-foreground', '0 0% 100%'
      )
    ),
    'radii', jsonb_build_object('base', '0.5rem'),
    'typography', jsonb_build_object(
      'fontFamilies', jsonb_build_object(
        'sans', '\u0027Inter\u0027, \u0027Helvetica Neue\u0027, Arial, sans-serif',
        'heading', '\u0027Sora\u0027, \u0027Inter\u0027, \u0027Helvetica Neue\u0027, Arial, sans-serif',
        'mono', '\u0027Fira Code\u0027, \u0027SFMono-Regular\u0027, \u0027Menlo\u0027, monospace'
      ),
      'baseFontSize', '1rem',
      'lineHeight', '1.5'
    )
  )
)
on conflict (name) do update set tokens = excluded.tokens;
