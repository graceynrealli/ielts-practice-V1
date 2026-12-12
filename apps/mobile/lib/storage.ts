import AsyncStorage from "@react-native-async-storage/async-storage";

/** Async key-value store for NON-secret data (guest progress, waiting results). Tokens never go here. */
export interface KeyValueStore {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

export const deviceStore: KeyValueStore = AsyncStorage;
