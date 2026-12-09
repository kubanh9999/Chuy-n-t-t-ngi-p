import { create } from 'zustand';

export type RoleName = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: RoleName;
}

interface AuthState {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => { success: boolean; role?: RoleName; message?: string };
  logout: () => void;
}

const MOCK_ACCOUNTS: Record<string, { password: string; user: User }> = {
  'admin@eduspace.vn': {
    password: '123456',
    user: { id: 'u-1', full_name: 'Quản trị viên Hệ thống', email: 'admin@eduspace.vn', role: 'ADMIN' },
  },
  'teacher@eduspace.vn': {
    password: '123456',
    user: { id: 'u-2', full_name: 'Thầy Nguyễn Văn A', email: 'teacher@eduspace.vn', role: 'TEACHER' },
  },
  'student@eduspace.vn': {
    password: '123456',
    user: { id: 'u-3', full_name: 'Trần Minh B', email: 'student@eduspace.vn', role: 'STUDENT' },
  },
  'parent@eduspace.vn': {
    password: '123456',
    user: { id: 'u-4', full_name: 'Phụ huynh Trần Văn C', email: 'parent@eduspace.vn', role: 'PARENT' },
  },
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  login: (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    const record = MOCK_ACCOUNTS[normalizedEmail];

    if (!record || record.password !== password) {
      return { success: false, message: 'Email hoặc mật khẩu không chính xác.' };
    }

    set({
      user: record.user,
      token: `mock-jwt-token-${record.user.role.toLowerCase()}`,
    });

    return { success: true, role: record.user.role };
  },
  logout: () => set({ user: null, token: null }),
}));