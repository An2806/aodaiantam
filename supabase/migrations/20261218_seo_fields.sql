-- Optional SEO columns for blog articles
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS seo_title text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS seo_description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS focus_keyword text NOT NULL DEFAULT '';
