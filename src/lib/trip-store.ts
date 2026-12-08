/**
 * Unified trip data-access facade supporting both Supabase cloud sync and Local Sandbox mode.
 * Implemented across focused domain submodules under `src/lib/store/*`.
 */
export * from './store/auth';
export * from './store/expenses';
export * from './store/members';
export {
  type CreateTripInput,
  generateJoinCode,
  getActiveProfile,
  getDemoPersonaId,
  getLocalActorProfile,
  getStorageMode,
  type InsertStopInput,
  type LocalActorProfile,
  normalizeMobileNo,
  saveLocalActorProfile,
  setDemoPersonaId,
  type UpsertExpenseInput,
} from './store/shared';
export * from './store/stops';
export * from './store/trips';
export * from './store/trip-actions';
export * from './store/trip-sync';
