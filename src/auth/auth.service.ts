import {
    HttpException,
    Injectable,
    Logger,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compareSync } from 'bcrypt';
import { UserService } from '../user/user.service';
import { loginDto } from './dto/login.dto';
import { AuthUser } from './interfaces/auth-user.interface';
import { MailService } from '../mail/mail.service';
import { generatePass } from '../helpers/generateToken';

@Injectable()
export class AuthService {
    private logger = new Logger(AuthService.name);

    constructor(
        private readonly userService: UserService,
        private readonly jwtService: JwtService,
        private readonly mailService: MailService,
    ) {}

    async login(user: AuthUser, Login: loginDto) {
        this.logger.log('Realizando Login...');
        if (!user.role) {
            this.logger.warn('Cargo do usuário não definido');
            throw new UnauthorizedException('api.user.role.not.defined');
        }

        const payload = {
            sub: user.id,
            email: Login.email,
            name: user.name,
            role: user.role,
        };

        this.logger.log('Login realizado com sucesso!!');
        return {
            token: this.jwtService.sign(payload),
            userData: {
                id: user.id,
                email: Login.email,
                role: user.role,
            },
        };
    }

    async me(user: AuthUser) {
        return await this.userService.findOne(user.id);
    }

    async validateUser(email: string, password: string) {
        let user: any;
        this.logger.log('Validando Usuário...');
        try {
            user = await this.userService.findByEmail(email);
        } catch (e) {
            return null;
        }

        if (!user.password && password === '') {
            this.logger.log('Login social efetuado com sucesso!!');
            return user;
        }

        const isPassWordValid = compareSync(password, user.password);
        if (!isPassWordValid) return null;

        this.logger.log('Login efetuado com sucesso!!');
        return user;
    }

    async checkToken(token: string, email: string) {
        const user = await this.userService.findByEmail(email);
        this.logger.log('Verificando Token...');
        if (user.recoverToken === token) {
            this.logger.log('Token Valido');
            return { message: 'api.user.token.valid', statusCode: 200 };
        } else {
            this.logger.log('Token Inválido');
            return new HttpException(
                { message: 'api.user.token.invalid' },
                401,
            );
        }
    }

    async requestPasswordReset(email: string) {
        const user = await this.userService.findByEmail(email);
        const code = generatePass();
        await this.mailService.sendPasswordResetMail(email, code);
        await this.userService.updateToken(user.id, code);
        return { message: 'api.password.reset.email.sent' };
    }

    async verifyResetCode(email: string, code: string) {
        const result = await this.checkToken(code, email);
        if (result instanceof HttpException) throw result;
        return { message: 'api.password.reset.code.valid' };
    }

    async resetPassword(email: string, password: string) {
        const user = await this.userService.findByEmail(email);
        if (!user.recoverToken) {
            throw new UnauthorizedException('api.user.token.invalid');
        }

        await this.userService.updatePasswordByEmail(email, password);
        await this.userService.updateToken(user.id, null as any);
        return { message: 'api.password.reset.success' };
    }
}
