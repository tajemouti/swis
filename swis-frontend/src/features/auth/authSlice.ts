import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  DataMode,
  getPermissionsForRole,
  RoleName,
  UserProfile,
} from '@/shared/types/swis';

interface AuthState {
  mode: DataMode;
  user: UserProfile;
  isAuthenticated: boolean;
}

const DEMO_USERS: Record<RoleName, Omit<UserProfile, 'permissions'>> = {
  ADMINISTRATOR: {
    id: 'demo-admin',
    email: 'admin@swis.ma',
    firstName: 'Ajrass',
    lastName: 'Tajemouti',
    role: 'ADMINISTRATOR',
  },
  OPERATIONS_MANAGER: {
    id: 'demo-ops',
    email: 'ops.manager@swis.ma',
    firstName: 'Nadia',
    lastName: 'Berrada',
    role: 'OPERATIONS_MANAGER',
  },
  FLEET_SUPERVISOR: {
    id: 'demo-fleet',
    email: 'fleet.sup@swis.ma',
    firstName: 'Omar',
    lastName: 'Kettani',
    role: 'FLEET_SUPERVISOR',
  },
  MAINTENANCE_SUPERVISOR: {
    id: 'demo-maint',
    email: 'maint.sup@swis.ma',
    firstName: 'Mehdi',
    lastName: 'Fassi',
    role: 'MAINTENANCE_SUPERVISOR',
  },
  FIELD_CONTROLLER: {
    id: 'demo-field',
    email: 'field.ctrl@swis.ma',
    firstName: 'Salma',
    lastName: 'Idrissi',
    role: 'FIELD_CONTROLLER',
  },
  DISPATCHER: {
    id: 'demo-dispatch',
    email: 'dispatcher@swis.ma',
    firstName: 'Amine',
    lastName: 'Alaoui',
    role: 'DISPATCHER',
  },
};

function buildDemoUser(role: RoleName): UserProfile {
  return {
    ...DEMO_USERS[role],
    permissions: getPermissionsForRole(role),
  };
}

const initialState: AuthState = {
  mode: 'demo',
  user: buildDemoUser('ADMINISTRATOR'),
  isAuthenticated: true,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setDataMode(state, action: PayloadAction<DataMode>) {
      state.mode = action.payload;
    },
    switchDemoRole(state, action: PayloadAction<RoleName>) {
      state.user = buildDemoUser(action.payload);
    },
    setAuthenticatedUser(state, action: PayloadAction<UserProfile>) {
      state.user = action.payload;
      state.isAuthenticated = true;
    },
  },
});

export const { setDataMode, switchDemoRole, setAuthenticatedUser } = authSlice.actions;
export default authSlice.reducer;
