-- Complete the catalogue's licensed campus and destination photo references.
-- Only fill missing images: preserve existing records and any manually curated image paths.
BEGIN;
UPDATE public.universities SET hero_image = '/images/universities/aalto.jpg' WHERE slug = 'aalto' AND hero_image = '';
UPDATE public.universities SET hero_image = '/images/universities/helsinki.jpg' WHERE slug = 'helsinki' AND hero_image = '';
UPDATE public.universities SET hero_image = '/images/universities/kuleuven.jpg' WHERE slug = 'kuleuven' AND hero_image = '';
UPDATE public.universities SET hero_image = '/images/universities/ghent.jpg' WHERE slug = 'ghent' AND hero_image = '';
UPDATE public.universities SET hero_image = '/images/universities/polimi.jpg' WHERE slug = 'polimi' AND hero_image = '';
UPDATE public.universities SET hero_image = '/images/universities/bologna.jpg' WHERE slug = 'bologna' AND hero_image = '';
UPDATE public.universities SET hero_image = '/images/universities/tuwien.jpg' WHERE slug = 'tuwien' AND hero_image = '';
UPDATE public.universities SET hero_image = '/images/universities/vienna.jpg' WHERE slug = 'vienna' AND hero_image = '';
UPDATE public.universities SET hero_image = '/images/universities/harvard.jpg' WHERE slug = 'harvard' AND hero_image = '';
UPDATE public.universities SET hero_image = '/images/universities/bristol.jpg' WHERE slug = 'bristol' AND hero_image = '';
UPDATE public.countries SET hero_image = '/images/destinations/finland.jpg' WHERE slug = 'finland' AND hero_image = '';
UPDATE public.countries SET hero_image = '/images/destinations/belgium.jpg' WHERE slug = 'belgium' AND hero_image = '';
UPDATE public.countries SET hero_image = '/images/destinations/austria.jpg' WHERE slug = 'austria' AND hero_image = '';
UPDATE public.countries SET hero_image = '/images/destinations/italy.jpg' WHERE slug = 'italy' AND hero_image = '';
COMMIT;
