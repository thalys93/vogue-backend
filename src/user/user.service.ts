/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Role } from 'src/roles/entities/role.entity';
import { Roles } from 'src/enums/Roles';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { IPaginationOptions, paginate } from 'nestjs-typeorm-paginate';
import { AuthUser } from 'src/auth/interfaces/auth-user.interface';
import { generatePass } from 'src/helpers/generateToken';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class UserService {
    private logger = new Logger(UserService.name);

    constructor(
        @InjectRepository(User)
        private readonly usersRepository: Repository<User>,
        @InjectRepository(Role)
        private readonly rolesRepository: Repository<Role>,

        private readonly emailService: MailService,
    ) {}

    async paginate(options: IPaginationOptions) {
        const queryBuilder = this.usersRepository.createQueryBuilder('user');

        queryBuilder.leftJoinAndSelect('user.role', 'role');
        // queryBuilder.leftJoinAndSelect('user.profile', 'profile');
        // queryBuilder.leftJoinAndSelect('user.events', 'events');
        queryBuilder.orderBy('user.role', 'DESC');
        return paginate<User>(queryBuilder, options);
    }

    async create(createUserDto: CreateUserDto) {
        let role: Role | null = null;
        if (createUserDto.role) {
            role = await this.rolesRepository.findOne({
                where: { name: createUserDto.role },
            });
        }

        const generatedPassword = generatePass();
        const defaultUserData = createUserDto;

        if (!defaultUserData.password)
            defaultUserData.password = generatedPassword;

        if (!role) {
            this.logger.warn(
                'Cargo não encontrado ou não fornecido, atribuindo role padrão.',
            );
            const defaultRole = await this.rolesRepository.findOne({
                where: { name: Roles.User },
            });

            if (!defaultRole) {
                this.logger.error(
                    "Role padrão 'User' não encontrado no banco de dados.",
                );
                throw new NotFoundException(
                    "Role padrão 'User' não encontrado.",
                );
            }

            const defaultUser = this.usersRepository.create({
                name: defaultUserData.name,
                email: defaultUserData.email,
                password: defaultUserData.password,
                recoverToken: defaultUserData.recoverToken,
                // cellphone: defaultUserData.cellphone,
                avatar_url: defaultUserData.avatar_url,
                role: defaultRole,
                settings: createUserDto.settings ?? {},
            });
            await this.usersRepository.save(defaultUser);
            await this.emailService.sendWelcomeMail(
                defaultUser.email,
                generatedPassword,
            );
            return { message: 'Usuário criado com role padrão!', defaultUser };
        }

        this.logger.debug('Usuário com Cargo Detectado, Criando..');
        const user = this.usersRepository.create({
            name: defaultUserData.name,
            email: defaultUserData.email,
            password: defaultUserData.password,
            recoverToken: defaultUserData.recoverToken,
            // cellphone: defaultUserData.cellphone,
            avatar_url: defaultUserData.avatar_url,
            role,
            settings: createUserDto.settings ?? {},
        });
        await this.usersRepository.save(user);
        this.emailService.sendWelcomeMail(user.email, generatedPassword);
        return { message: 'Usuário Criado com Sucesso!', user };
    }

    async findByIdWithRole(id: string): Promise<User | null> {
        return await this.usersRepository.findOne({
            where: { id },
            relations: ['role'],
        });
    }

    async findAll() {
        const allUsers = await this.usersRepository.find({
            select: ['id', 'name', 'email', 'role', 'avatar_url'],
        });

        if (allUsers.length === 0) {
            throw new NotFoundException('api.users.not.found');
        } else {
            return { found: allUsers };
        }
    }

    async findOne(id: string) {
        const user = await this.usersRepository.findOne({
            where: { id },
            relations: ['role'],
        });
        if (!user) {
            throw new NotFoundException('api.user.not.found');
        } else {
            delete user.password;
            return { found: user };
        }
    }

    async findByEmail(email: string) {
        try {
            return await this.usersRepository.findOneOrFail({
                where: { email },
                relations: ['role'],
            });
        } catch (e) {
            this.logger.error(e);
            throw new NotFoundException('api.user.email.not_found');
        }
    }

    async update(
        id: string,
        updateUserDto: UpdateUserDto,
        authUser?: AuthUser,
    ) {
        const user = await this.usersRepository.findOne({ where: { id } });
        if (!user) {
            throw new NotFoundException('api.user.not.found');
        }

        const allowedFields = ['name', 'email', 'avatar_url', 'settings'];

        const filteredUpdateData = {};
        for (const field of allowedFields) {
            if (updateUserDto[field])
                filteredUpdateData[field] = updateUserDto[field];
        }

        if (authUser && authUser.id === id) {
            Object.assign(user, filteredUpdateData);
        } else {
            Object.assign(user, filteredUpdateData);
        }

        await this.usersRepository.update(id, filteredUpdateData);
        return { message: 'api.user.updated', user };
    }

    async updateToken(id: string, token: string) {
        const user = await this.usersRepository.findOne({ where: { id } });
        if (!user) {
            throw new NotFoundException('api.user.not.found');
        } else {
            user.recoverToken = token;
            await this.usersRepository.update(id, user);
            return { message: 'api.user.token.updated', user };
        }
    }

    async remove(id: string) {
        const user = await this.usersRepository.findOne({ where: { id } });
        if (!user) {
            throw new NotFoundException('api.user.not.found');
        }

        // await this.eventsRepository.delete({ ownerId: id });
        await this.usersRepository.delete(id);
        return { message: 'api.user.deleted', userID: id };
    }

    async updatePasswordByEmail(email: string, newPassword: string) {
        const user = await this.usersRepository.findOne({ where: { email } });
        if (!user) {
            throw new NotFoundException('api.user.email.not_found');
        }
        const { hashSync } = await import('bcrypt');
        const hashed = hashSync(newPassword, 10);

        await this.usersRepository.update(user.id, {
            password: hashed,
            recoverToken: null,
        });

        return { message: 'api.user.password.updated', userId: user.id };
    }

    // Retorna os eventos de um usuário (owner)
    // async getUserEvents(userId: string) {
    //     return this.eventsRepository.find({
    //         where: { ownerId: userId },
    //         order: { createdAt: 'DESC' },
    //     });
    // }
}
