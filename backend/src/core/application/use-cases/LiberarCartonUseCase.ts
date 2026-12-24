import { ICartonRepository } from '../../domain/repositories/ICartonRepository';
import { Carton, EstadoCarton } from '../../domain/entities/Carton';
import { RealtimeGateway } from '../../../realtime/realtime.gateway';
import { IAuditLogRepository } from '../../domain/repositories/IAuditLogRepository';

export interface LiberarCartonRequest {
  id: number;
  usuarioId: number;
  grupoId?: number | null;
  esAdmin?: boolean;
}

export class LiberarCartonUseCase {
  constructor(
    private readonly cartonRepository: ICartonRepository,
    private readonly realtimeGateway?: RealtimeGateway,
    private readonly auditLogRepository?: IAuditLogRepository,
  ) {}

  async execute(request: LiberarCartonRequest): Promise<Carton> {
    const carton = await this.cartonRepository.findById(request.id);
    if (!carton) {
      throw new Error('Cartón no encontrado');
    }

    if (!request.esAdmin) {
      if (!request.grupoId || carton.grupoId !== request.grupoId) {
        throw new Error('El cartón no pertenece a tu grupo');
      }
      if (carton.vendedorId !== request.usuarioId) {
        throw new Error('Solo puedes liberar tus propios cartones');
      }
    }

    const estadoAnteriorStr = carton.estado;
    const leido = { estado: carton.estado, vendedorId: carton.vendedorId };
    carton.liberar();

    const cartonGuardado = await this.cartonRepository.update(carton, leido);
    
    if (this.auditLogRepository) {
      await this.auditLogRepository.save({
        entidad: 'Carton',
        entidadId: cartonGuardado.id,
        accion: 'LIBERAR',
        usuarioId: request.usuarioId,
        estadoAnterior: { estado: estadoAnteriorStr },
        estadoNuevo: { estado: 'disponible' },
      });
    }

    if (this.realtimeGateway) {
      this.realtimeGateway.emitCartonLiberado(cartonGuardado.id);
    }
    
    return cartonGuardado;
  }
}
