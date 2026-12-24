import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { IS_PUBLIC_KEY, AuthUser } from './decorators';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('Token requerido');

    let user: AuthUser;
    try {
      const payload = await this.jwt.verifyAsync(token);
      user = {
        id: parseInt(payload.sub, 10),
        rol: payload.rol,
        username: payload.username,
      };
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }

    // El grupo se lee de la base y no del token (dura 30 días): si el admin
    // cambia al vendedor de grupo o lo desactiva, aplica en la siguiente petición.
    const usuario = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { activo: true, grupoId: true },
    });
    if (!usuario?.activo) throw new UnauthorizedException('Usuario no autorizado');

    request.user = { ...user, grupoId: usuario.grupoId };
    return true;
  }
}
