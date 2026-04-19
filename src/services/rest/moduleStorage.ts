/**
 * moduleStorage — AsyncStorage IO for Dashboard module state
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Module } from '@/context';

const MODULE_STORAGE_KEY = 'dashboard_modules';

export async function loadModulesFromStorage(): Promise<Module[]> {
  try {
    const raw = await AsyncStorage.getItem(MODULE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Module[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch (error) {
    if (__DEV__) console.error('[moduleStorage] Failed to load local modules:', error);
    return [];
  }
}

export async function saveModulesToStorage(items: Module[]): Promise<void> {
  try {
    await AsyncStorage.setItem(MODULE_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    if (__DEV__) console.error('[moduleStorage] Failed to save local modules:', error);
  }
}
