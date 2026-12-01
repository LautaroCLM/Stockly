-- ============================================================================
-- MIGRACIÓN: ACCESOS RÁPIDOS DEL DASHBOARD
--
-- Cada persona puede elegir hasta 6 módulos para tener a un clic en el Dashboard.
-- `shortcuts` guarda los módulos en el orden elegido; vacío significa "los que
-- vienen por defecto según el tipo de negocio". Es solo visual (no cambia
-- permisos) y usa la RLS de user_preferences.
-- ============================================================================

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS shortcuts TEXT[] NOT NULL DEFAULT '{}'
    CHECK (pg_catalog.cardinality(shortcuts) <= 6);

COMMENT ON COLUMN public.user_preferences.shortcuts IS
  'Accesos rápidos del Dashboard de la persona (módulos, en orden). Vacío: los del tipo de negocio. Solo visual.';
