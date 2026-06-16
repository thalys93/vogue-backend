import {
    Injectable,
    CanActivate,
    ExecutionContext,
    ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { AuthUser } from 'src/auth/interfaces/auth-user.interface';
import { Roles } from 'src/enums/Roles';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.get<Roles[]>(
            ROLES_KEY,
            context.getHandler(),
        );
        if (!requiredRoles) {
            return true;
        }

        const request = context
            .switchToHttp()
            .getRequest<Request & { user?: AuthUser | any }>();

        const user = request.user;
        const roleCandidate = user?.role;
        const userRole: Roles | undefined =
            typeof roleCandidate === 'string'
                ? (roleCandidate as Roles)
                : (roleCandidate?.name as Roles);

        const hasRole = userRole ? requiredRoles.includes(userRole) : false;

        if (!hasRole) {
            throw new ForbiddenException('api.role.forbidden');
        }

        return true;
    }
}
