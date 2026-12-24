import { describe, expect, it, vi } from 'vitest';
import { LiberarCartonUseCase } from './LiberarCartonUseCase';
import { Carton, EstadoCarton } from '../../domain/entities/Carton';

describe('LiberarCartonUseCase', () => {
  const preparar = () => {
    const carton = new Carton(1, '001', 1, 1, 'x.jpg', EstadoCarton.RESERVADO, 7, 3);
    const repo = {
      findById: vi.fn().mockResolvedValue(carton),
      update: vi.fn().mockImplementation(async (c) => c),
    };
    return { repo, caso: new LiberarCartonUseCase(repo as any) };
  };

  it('libera un cartón propio', async () => {
    const { caso } = preparar();
    const r = await caso.execute({ id: 1, usuarioId: 7, grupoId: 3 });
    expect(r.estado).toBe(EstadoCarton.DISPONIBLE);
  });

  it.each([
    ['de otro grupo', { usuarioId: 7, grupoId: 4 }, 'El cartón no pertenece a tu grupo'],
    ['sin grupo asignado', { usuarioId: 7, grupoId: null }, 'El cartón no pertenece a tu grupo'],
    ['de otro vendedor', { usuarioId: 8, grupoId: 3 }, 'Solo puedes liberar tus propios cartones'],
  ])('rechaza un cartón %s', async (_n, datos, mensaje) => {
    const { caso, repo } = preparar();
    await expect(caso.execute({ id: 1, ...datos })).rejects.toThrow(mensaje);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('el administrador libera cualquiera', async () => {
    const { caso } = preparar();
    const r = await caso.execute({ id: 1, usuarioId: 1, grupoId: null, esAdmin: true });
    expect(r.estado).toBe(EstadoCarton.DISPONIBLE);
  });
});
