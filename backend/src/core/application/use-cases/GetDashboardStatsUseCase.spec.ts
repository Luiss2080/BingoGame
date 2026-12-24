import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../../prisma/prisma.service';
import { GetDashboardStatsUseCase } from './GetDashboardStatsUseCase';

function preparar() {
  const queryRaw = vi.fn(async (sql: { sql: string }) =>
    sql.sql.includes('fecha_venta')
      ? [{ hora: '2026-12-24 14:00', cantidad: 2n, ingresos: '50.50' }]
      : [{ total: 4n }],
  );
  const prisma = {
    carton: {
      count: vi.fn().mockResolvedValue(0),
      aggregate: vi.fn().mockResolvedValue({ _sum: { precio: null } }),
      groupBy: vi.fn().mockResolvedValue([]),
    },
    user: { findMany: vi.fn().mockResolvedValue([]) },
    pdfProcesado: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    },
    $queryRaw: queryRaw,
  };
  return {
    useCase: new GetDashboardStatsUseCase(prisma as unknown as PrismaService),
    prisma,
    consultas: () => queryRaw.mock.calls.map(([sql]) => sql.sql).join('\n'),
  };
}

describe('GetDashboardStatsUseCase', () => {
  it('agrupa las ventas por hora con funciones de PostgreSQL', async () => {
    const { useCase, consultas } = preparar();
    const stats = await useCase.execute({ userId: 1, rol: 'admin' });

    expect(consultas()).toContain("to_char(fecha_venta, 'YYYY-MM-DD HH24:00')");
    expect(consultas()).not.toContain('strftime');
    expect(stats.ventas_por_hora).toEqual([
      { hora: '2026-12-24 14:00', cantidad: 2, ingresos: 50.5 },
    ]);
  });

  it('limita al vendedor a los cartones de su grupo y no le da datos financieros', async () => {
    const { useCase, prisma, consultas } = preparar();
    const stats = await useCase.execute({ userId: 7, rol: 'vendedor', grupoId: 3 });

    expect(prisma.carton.count).toHaveBeenCalledWith({ where: { grupoId: 3 } });
    expect(consultas()).not.toContain('fecha_venta');
    expect(stats.financiero).toBeUndefined();
    expect(stats.ventas_por_hora).toEqual([]);
  });
});
