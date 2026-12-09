import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '@shared/domain/errors/app-error';
import { requirePermission } from '@shared/middlewares/rbac.middleware';

describe('requirePermission RBAC middleware (AND semantics)', () => {
  const mockRes = {} as Response;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockNext = jest.fn();
  });

  it('throws UnauthorizedError when req.user is missing', () => {
    const req = {} as Request;
    const middleware = requirePermission('vehicles.read');

    expect(() => middleware(req, mockRes, mockNext)).toThrow(UnauthorizedError);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('calls next() when user has the required permission', () => {
    const req = {
      user: {
        id: 'user-1',
        email: 'fleet@swis.local',
        role: 'FLEET_SUPERVISOR',
        permissions: ['vehicles.read', 'vehicles.create', 'vehicles.update'],
      },
    } as unknown as Request;

    const middleware = requirePermission('vehicles.create');
    middleware(req, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);
  });

  it('enforces AND semantics when multiple permissions are required', () => {
    const req = {
      user: {
        id: 'user-2',
        email: 'dispatcher@swis.local',
        role: 'DISPATCHER',
        permissions: ['routes.read', 'routes.create'],
      },
    } as unknown as Request;

    const middleware = requirePermission('routes.read', 'routes.update');

    expect(() => middleware(req, mockRes, mockNext)).toThrow(ForbiddenError);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('calls next() when user has ALL required permissions', () => {
    const req = {
      user: {
        id: 'user-3',
        email: 'admin@swis.local',
        role: 'ADMINISTRATOR',
        permissions: ['routes.read', 'routes.update', 'vehicles.read'],
      },
    } as unknown as Request;

    const middleware = requirePermission('routes.read', 'routes.update');
    middleware(req, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);
  });
});
