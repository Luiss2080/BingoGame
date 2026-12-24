import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from './jwt-auth.guard';

const jwt = new JwtService({ secret: 'secreto-de-prueba' });

function preparar(
  usuario: { activo: boolean; grupoId: number | null } | null,
  request: Record<string, any>,
) {
  const findUnique = vi.fn().mockResolvedValue(usuario);
  const prisma = { user: { findUnique } } as unknown as PrismaService;
  const context = {
    getHandler: () => preparar,
    getClass: () => JwtAuthGuard,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { guard: new JwtAuthGuard(jwt, new Reflector(), prisma), context, findUnique };
}

const conToken = (payload: object, body: object = {}): Record<string, any> => ({
  headers: { authorization: `Bearer ${jwt.sign(payload)}` },
  body,
});

const vendedor = { sub: '7', rol: 'vendedor', username: 'ana' };

describe('JwtAuthGuard', () => {
  it('incluye en el usuario el grupo guardado en la base', async () => {
    const request = conToken(vendedor);
    const { guard, context, findUnique } = preparar({ activo: true, grupoId: 3 }, request);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(findUnique.mock.calls[0][0].where).toEqual({ id: 7 });
    expect(request.user).toEqual({ id: 7, rol: 'vendedor', username: 'ana', grupoId: 3 });
  });

  it('ignora el grupo que venga en el cuerpo o en el token', async () => {
    const request = conToken({ ...vendedor, grupoId: 99 }, { grupoId: 99, grupo_id: 99 });
    const { guard, context } = preparar({ activo: true, grupoId: 3 }, request);

    await guard.canActivate(context);
    expect(request.user.grupoId).toBe(3);
  });

  it('deja grupoId en null si el usuario no tiene grupo', async () => {
    const request = conToken(vendedor);
    const { guard, context } = preparar({ activo: true, grupoId: null }, request);

    await guard.canActivate(context);
    expect(request.user.grupoId).toBeNull();
  });

  it.each([
    ['desactivado', { activo: false, grupoId: 3 }],
    ['eliminado', null],
  ])('rechaza a un usuario %s aunque su token siga vigente', async (_caso, usuario) => {
    const request = conToken(vendedor);
    const { guard, context } = preparar(usuario, request);

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    expect(request.user).toBeUndefined();
  });

  it('rechaza un token inválido sin consultar la base', async () => {
    const request = { headers: { authorization: 'Bearer falso' } };
    const { guard, context, findUnique } = preparar({ activo: true, grupoId: 3 }, request);

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    expect(findUnique).not.toHaveBeenCalled();
  });
});
