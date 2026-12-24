import { Carton, EstadoCarton } from '../entities/Carton';

export interface EstadoLeido {
  estado: EstadoCarton;
  vendedorId?: number | null;
}

export interface ICartonRepository {
  findById(id: number): Promise<Carton | null>;
  findByNumeroAndGrupo(numero: string, grupoId: number): Promise<Carton | null>;
  findAll(filters?: { estado?: string; vendedorId?: number; grupoId?: number }): Promise<Carton[]>;
  save(carton: Carton): Promise<Carton>;
  /**
   * Con `leido`, solo guarda si el cartón sigue como estaba al leerlo; si otra
   * petición lo cambió antes, lanza un error.
   */
  update(carton: Carton, leido?: EstadoLeido): Promise<Carton>;
  delete(id: number): Promise<void>;
}

export const ICartonRepositoryToken = Symbol('ICartonRepository');
