import { localService } from './localService';
import { supabaseService } from './supabase';
export * from './types';
/** Single entry point for data access. Falls back to localStorage until Supabase is wired up. */
export const api = supabaseService ?? localService;
