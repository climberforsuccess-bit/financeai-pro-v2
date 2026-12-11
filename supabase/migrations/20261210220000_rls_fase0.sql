-- ============================================================================
-- FinanceAI Pro V2 — FASE 0: migracion RLS
-- Fecha: 10-dic-2026
-- Estado: migracion del repo, PENDIENTE de aplicar con `supabase db push`.
--   NO aplicar a mano en el panel de Supabase.
-- Origen: politicas de Smart Card Saver (Lovable, proyecto
--   b7315233-7b52-41b9-bda9-8702fe69118d,
--   supabase/migrations/20260605094909_74051b81-2d05-4e32-867b-2f65d953575e.sql
--   y 20260605094925_aad3f427-244a-40ce-868b-d1f518143531.sql),
--   adaptadas a la V2. Informe completo en
--   comparacion-smart-card-saver-vs-financeai-pro-v2-2026-12-10.md
--
-- ADAPTACIONES CLAVE (verificadas contra la auditoria del 9-dic-2026):
--   * SCS usa user_id en cards/transactions. La V2 usa profile_id
--     (hooks/useTransactions.ts, useDebts.ts, useCards.ts filtran
--     .eq('profile_id', user.id)). Aqui se usa profile_id.
--   * SCS usa auth.uid() = id en profiles. La V2 tambien:
--     DashboardHeader lee profiles con .eq('id', user.id).
--   * NO se crean tablas: profiles, transactions, debts y cards ya
--     existen en la V2. Solo se activan RLS y politicas. No se
--     incluyen goals ni subscriptions: no existen en el codigo V2.
--   * Se ELIMINA la politica abierta de la unica migracion V2
--     ("Allow trigger to create profiles", INSERT WITH CHECK (true)).
--     El trigger handle_new_user() es SECURITY DEFINER, asi que
--     sigue creando el perfil aunque la politica INSERT pase a ser
--     auth.uid() = id.
--   * Se incluye el REVOKE EXECUTE de SCS para handle_new_user(),
--     para que nadie pueda invocarla directamente.
--
-- ORDEN CORRECTO (auditoria 9-dic): primero `npm ci && npm run build`
-- en verde. Esta migracion es el paso 2, no el 1. No aplicar a mano
-- en el panel de Supabase: aplicar como migracion del repo
-- (supabase db push, o pegar en el SQL Editor y luego guardar el
-- archivo en supabase/migrations/ con la fecha real) para que el
-- repo y la base en vivo no se vuelvan a desincronizar.
--
-- PRUEBA VALIDA (la unica que cierra la FASE 0): con dos usuarios
-- distintos, comprobar que cada uno solo ve, edita y borra sus
-- propias filas en transactions, debts y cards, y que un intento
-- por API directa con la clave anonima sobre un id ajeno falla.
-- ============================================================================

-- --------------------------------------------------------------------------
-- profiles: el id ES el auth.uid()
-- --------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow trigger to create profiles" ON public.profiles;
DROP POLICY IF EXISTS "users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "users insert own profile" ON public.profiles;

CREATE POLICY "users read own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "users insert own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "users update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "users delete own profile"
  ON public.profiles FOR DELETE TO authenticated
  USING (auth.uid() = id);

-- --------------------------------------------------------------------------
-- transactions: propiedad por profile_id
-- --------------------------------------------------------------------------
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users manage own tx" ON public.transactions;

CREATE POLICY "users manage own tx"
  ON public.transactions FOR ALL TO authenticated
  USING (auth.uid() = profile_id)
  WITH CHECK (auth.uid() = profile_id);

-- --------------------------------------------------------------------------
-- debts: propiedad por profile_id
-- (SCS no tiene tabla debts; esta politica sigue el mismo patron,
--  porque useDebts.ts filtra por profile_id igual que transactions)
-- --------------------------------------------------------------------------
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users manage own debts" ON public.debts;

CREATE POLICY "users manage own debts"
  ON public.debts FOR ALL TO authenticated
  USING (auth.uid() = profile_id)
  WITH CHECK (auth.uid() = profile_id);

-- --------------------------------------------------------------------------
-- cards: propiedad por profile_id
-- --------------------------------------------------------------------------
ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users manage own cards" ON public.cards;

CREATE POLICY "users manage own cards"
  ON public.cards FOR ALL TO authenticated
  USING (auth.uid() = profile_id)
  WITH CHECK (auth.uid() = profile_id);

-- --------------------------------------------------------------------------
-- Cierre: el trigger de creacion de perfil no se puede invocar directo
-- (adaptado de la segunda migracion de SCS)
-- --------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- --------------------------------------------------------------------------
-- Verificacion rapida (correr a mano, no parte de la migracion):
--   SELECT tablename, rowsecurity FROM pg_tables
--     WHERE schemaname = 'public'
--     AND tablename IN ('profiles','transactions','debts','cards');
--   -- las 4 deben salir rowsecurity = true
--   SELECT schemaname, tablename, policyname, cmd
--     FROM pg_policies WHERE schemaname = 'public'
--     AND tablename IN ('profiles','transactions','debts','cards');
--   -- deben salir 4 en profiles, 1 en cada una de las otras tres
-- --------------------------------------------------------------------------
