import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type ThemeMode = 'dark' | 'light';
export type LangCode = 'en' | 'fr';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface UiState {
  theme: ThemeMode;
  lang: LangCode;
  sidebarOpen: boolean;
  toasts: ToastMessage[];
}

function getInitialTheme(): ThemeMode {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem('swis_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  }
  return 'light';
}

function getInitialLang(): LangCode {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem('swis_lang');
    if (saved === 'en' || saved === 'fr') return saved;
  }
  return 'en';
}

const initialState: UiState = {
  theme: getInitialTheme(),
  lang: getInitialLang(),
  sidebarOpen: false,
  toasts: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleTheme(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('swis_theme', state.theme);
      }
    },
    setLang(state, action: PayloadAction<LangCode>) {
      state.lang = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('swis_lang', state.lang);
      }
    },
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
    },
    pushToast(state, action: PayloadAction<Omit<ToastMessage, 'id'>>) {
      state.toasts.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...action.payload,
      });
      if (state.toasts.length > 4) {
        state.toasts.shift();
      }
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { toggleTheme, setLang, setSidebarOpen, pushToast, dismissToast } = uiSlice.actions;
export default uiSlice.reducer;
