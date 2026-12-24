import type { ProcessPdfJob } from '@bingo/common';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import { PdfProcessor } from './pdf.processor';

const { convertir, fromPath } = vi.hoisted(() => {
  const convertir = vi.fn();
  return { convertir, fromPath: vi.fn(() => convertir) };
});
vi.mock('pdf2pic', () => ({ fromPath }));

describe('PdfProcessor', () => {
  let dir: string;
  let job: Job<ProcessPdfJob, void, string>;
  const update = vi.fn();
  const processor = new PdfProcessor({ pdfProcesado: { update } } as unknown as PrismaService);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    dir = mkdtempSync(join(tmpdir(), 'bingo-pdf-'));
    const data: ProcessPdfJob = {
      pdfId: 12,
      pdfPath: join(dir, 'uploads', 'cartones.pdf'),
      outputDir: join(dir, 'imagenes', 'pdf_12'),
      bannerPath: 'default',
      grupoId: null,
      usuariosIds: [],
      vendedorId: 1,
      dpi: 150,
    };
    job = { id: '1', data } as Job<ProcessPdfJob, void, string>;
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('lee el payload que envía la cola y marca el PDF como completado', async () => {
    convertir.mockResolvedValue({});
    await processor.process(job);

    expect(fromPath).toHaveBeenCalledWith(
      job.data.pdfPath,
      expect.objectContaining({ savePath: job.data.outputDir }),
    );
    expect(existsSync(job.data.outputDir)).toBe(true);
    expect(update).toHaveBeenCalledWith({ where: { id: 12 }, data: { estado: 'completado' } });
  });

  it('marca el PDF con error si la conversión falla', async () => {
    convertir.mockRejectedValue(new Error('PDF dañado'));

    await expect(processor.process(job)).rejects.toThrow('PDF dañado');
    expect(update).toHaveBeenCalledWith({ where: { id: 12 }, data: { estado: 'error' } });
  });
});
