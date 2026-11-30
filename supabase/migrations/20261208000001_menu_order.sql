-- ============================================================================
-- MIGRACIÓN: ORDEN PERSONAL DEL MENÚ
--
-- Cada persona puede ordenar los grupos del menú y los módulos dentro de su
-- grupo. menu_order guarda esa lista: "s:<grupo>" para un grupo y "r:<módulo>"
-- para un módulo; solo importa el orden relativo entre entradas del mismo tipo.
-- Es solo visual (no cambia permisos) y usa la RLS de user_preferences.
-- ============================================================================

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS menu_order TEXT[] NOT NULL DEFAULT '{}'
    CHECK (pg_catalog.cardinality(menu_order) <= 80);

COMMENT ON COLUMN public.user_preferences.menu_order IS
  'Orden del menú de la persona: "s:<grupo>" y "r:<módulo>" en el orden elegido. Solo visual.';
