import { ICartonRepository } from '../../domain/repositories/ICartonRepository';
import { Carton, EstadoCarton } from '../../domain/entities/Carton';
import { RealtimeGateway } from '../../../realtime/realtime.gateway';
import { IAuditLogRepository } from '../../domain/repositories/IAuditLogRepository';

export interface VenderCartonRequest {
  id: number;
  vendedorId: number;
  grupoId: number;
  comprador?: string;
  precio?: number;
  telefono?: string;
}

export class VenderCartonUseCase {
  constructor(
    private readonly cartonRepository: ICartonRepository,
    private readonly realtimeGateway?: RealtimeGateway,
    private readonly auditLogRepository?: IAuditLogRepository,
  ) {}

  async execute(request: VenderCartonRequest): Promise<Carton> {
    const precioFinal = request.precio ?? 0;
    if (precioFinal < 0) {
      throw new Error('El precio no puede ser negativo');
    }

    const carton = await this.cartonRepository.findById(request.id);

    if (!carton) {
      throw new Error('Cartón no encontrado');
    }

    if (carton.grupoId !== request.grupoId) {
      throw new Error('El cartón no pertenece a tu grupo');
    }

    if (carton.estado === EstadoCarton.VENDIDO) {
      throw new Error('El cartón ya fue vendido');
    }

    if (carton.estado === EstadoCarton.RESERVADO && carton.vendedorId !== request.vendedorId) {
      throw new Error('El cartón está reservado por otro vendedor');
    }

    const leido = { estado: carton.estado, vendedorId: carton.vendedorId };
    carton.marcarComoVendido(
      request.vendedorId,
      request.comprador ?? '',
      precioFinal,
      request.telefono
    );

    const cartonGuardado = await this.cartonRepository.update(carton, leido);
    
    if (this.auditLogRepository) {
      await this.auditLogRepository.save({
        entidad: 'Carton',
        entidadId: cartonGuardado.id,
        accion: 'VENDER',
        usuarioId: request.vendedorId,
        estadoAnterior: { estado: 'disponible_o_reservado' },
        estadoNuevo: { 
          estado: 'vendido', 
          precio: precioFinal, 
          comprador: request.comprador 
        },
      });
    }

    if (this.realtimeGateway) {
      this.realtimeGateway.emitCartonVendido(cartonGuardado.id);
    }
    
    return cartonGuardado;
  }
}
