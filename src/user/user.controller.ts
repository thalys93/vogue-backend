import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    UseGuards,
    HttpCode,
    ForbiddenException,
} from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthGuard } from '@nestjs/passport';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiParam,
    ApiQuery,
    ApiBearerAuth,
    ApiBody,
} from '@nestjs/swagger';
import { Methods } from 'src/enums/Methods';
import { RolesGuard } from 'src/security/roles.guard';
import { RolesDecorator } from 'src/security/roles.decorator';
import { User } from 'src/security/auth-user.decorator';
import { AuthUser } from 'src/auth/interfaces/auth-user.interface';
import { PaginationHelper } from 'src/helpers/utils';
import { ADMIN_ROLES } from 'src/enums/RoleGroups';

@ApiTags('User Protected Routes')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('/auth/users')
export class UserControllerProtected {
    constructor(private readonly usersService: UserService) {}

    @RolesDecorator(...ADMIN_ROLES)
    @Get('')
    @HttpCode(200)
    @ApiOperation({
        summary: 'Listar usuários',
        description:
            'Retorna uma lista paginada de todos os usuários do sistema. Apenas usuários com permissões de infraestrutura podem executar esta ação.',
    })
    @ApiQuery({
        name: 'page',
        description: 'Número da página para paginação',
        type: Number,
        example: 1,
        required: false,
    })
    @ApiQuery({
        name: 'limit',
        description: 'Limite de itens por página',
        type: Number,
        example: 10,
        required: false,
    })
    @ApiResponse({
        status: 200,
        description: 'Lista de usuários retornada com sucesso',
        schema: {
            type: 'object',
            properties: {
                data: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'string', example: 'uuid-do-usuario' },
                            name: { type: 'string', example: 'João Silva' },
                            email: {
                                type: 'string',
                                example: 'joao.silva@exemplo.com',
                            },
                            created_at: { type: 'string', format: 'date-time' },
                            updated_at: { type: 'string', format: 'date-time' },
                        },
                    },
                },
                meta: {
                    type: 'object',
                    properties: {
                        totalItems: { type: 'number', example: 100 },
                        itemCount: { type: 'number', example: 10 },
                        itemsPerPage: { type: 'number', example: 10 },
                        totalPages: { type: 'number', example: 10 },
                        currentPage: { type: 'number', example: 1 },
                    },
                },
            },
        },
    })
    @ApiResponse({
        status: 401,
        description: 'Token de autenticação inválido ou ausente',
    })
    @ApiResponse({
        status: 403,
        description: 'Usuário não possui permissão para executar esta ação',
    })
    findAll(@PaginationHelper() { page, limit }) {
        return this.usersService.paginate({
            page,
            limit,
            route: '/auth/user',
        });
    }

    @RolesDecorator(...ADMIN_ROLES)
    @Get(`:id`)
    @HttpCode(200)
    @ApiOperation({
        summary: 'Buscar usuário por ID',
        description:
            'Retorna os detalhes de um usuário específico pelo seu ID.',
    })
    @ApiParam({
        name: 'id',
        description: 'ID do usuário a ser buscado',
        type: 'string',
        example: 'uuid-do-usuario',
    })
    @ApiResponse({
        status: 200,
        description: 'Usuário encontrado com sucesso',
        schema: {
            type: 'object',
            properties: {
                id: { type: 'string', example: 'uuid-do-usuario' },
                name: { type: 'string', example: 'João Silva' },
                email: { type: 'string', example: 'joao.silva@exemplo.com' },
                cellphone: { type: 'string', example: '+55 11 99999-9999' },
                avatar_url: {
                    type: 'string',
                    example: 'https://exemplo.com/avatar.jpg',
                },
                role: {
                    type: 'object',
                    properties: {
                        id: { type: 'number', example: 1 },
                        name: { type: 'string', example: 'user' },
                    },
                },
                created_at: { type: 'string', format: 'date-time' },
                updated_at: { type: 'string', format: 'date-time' },
            },
        },
    })
    @ApiResponse({
        status: 401,
        description: 'Token de autenticação inválido ou ausente',
    })
    @ApiResponse({
        status: 403,
        description: 'Usuário não possui permissão para executar esta ação',
    })
    @ApiResponse({
        status: 404,
        description: 'Usuário não encontrado',
    })
    findOne(@Param('id') id: string) {
        return this.usersService.findOne(id);
    }

    @Patch(`${Methods.UPDATE}/me`)
    @HttpCode(202)
    @ApiOperation({
        summary: 'Atualizar próprios dados',
        description:
            'Permite que o usuário autenticado atualize seus próprios dados.',
    })
    @ApiBody({
        type: UpdateUserDto,
        description: 'Dados do usuário a serem atualizados',
        examples: {
            example1: {
                summary: 'Exemplo de auto-atualização',
                value: {
                    name: 'João Silva Santos',
                    cellphone: '+55 11 99999-9999',
                    avatar_url: 'https://exemplo.com/avatar.jpg',
                },
            },
        },
    })
    @ApiResponse({
        status: 202,
        description: 'Dados atualizados com sucesso',
    })
    @ApiResponse({
        status: 401,
        description: 'Token de autenticação inválido ou ausente',
    })
    @ApiResponse({
        status: 404,
        description: 'Usuário não encontrado',
    })
    updateMe(@User() authUser: AuthUser, @Body() updateUserDto: UpdateUserDto) {
        return this.usersService.update(authUser.id, updateUserDto, authUser);
    }

    @RolesDecorator(...ADMIN_ROLES)
    @Patch(`${Methods.UPDATE}/:id`)
    @HttpCode(202)
    @ApiOperation({
        summary: 'Atualizar usuário (Admin)',
        description:
            'Atualiza os dados de um usuário existente. Apenas usuários com permissões de infraestrutura podem executar esta ação.',
    })
    @ApiParam({
        name: 'id',
        description: 'ID do usuário a ser atualizado',
        type: 'string',
        example: 'uuid-do-usuario',
    })
    @ApiBody({
        type: UpdateUserDto,
        description: 'Dados do usuário a serem atualizados',
        examples: {
            example1: {
                summary: 'Exemplo de atualização de usuário',
                value: {
                    name: 'João Silva Santos',
                },
            },
        },
    })
    @ApiResponse({
        status: 202,
        description: 'Usuário atualizado com sucesso',
    })
    @ApiResponse({
        status: 401,
        description: 'Token de autenticação inválido ou ausente',
    })
    @ApiResponse({
        status: 403,
        description: 'Usuário não possui permissão para executar esta ação',
    })
    @ApiResponse({
        status: 404,
        description: 'Usuário não encontrado',
    })
    @ApiResponse({
        status: 400,
        description: 'Dados de entrada inválidos',
    })
    update(
        @Param('id') id: string,
        @Body() updateUserDto: UpdateUserDto,
        @User() authUser: AuthUser,
    ) {
        return this.usersService.update(id, updateUserDto, authUser);
    }

    @Delete(`${Methods.DELETE}/:id`)
    @HttpCode(202)
    @ApiOperation({
        summary: 'Remover usuário',
        description:
            'Remove um usuário do sistema. Apenas usuários com permissões de infraestrutura podem executar esta ação.',
    })
    @ApiParam({
        name: 'id',
        description: 'ID do usuário a ser removido',
        type: 'string',
        example: 'uuid-do-usuario',
    })
    @ApiResponse({
        status: 202,
        description: 'Usuário removido com sucesso',
    })
    @ApiResponse({
        status: 401,
        description: 'Token de autenticação inválido ou ausente',
    })
    @ApiResponse({
        status: 403,
        description: 'Usuário não possui permissão para executar esta ação',
    })
    @ApiResponse({
        status: 404,
        description: 'Usuário não encontrado',
    })
    remove(@Param('id') id: string, @User() authUser: AuthUser) {
        const isSelf = id === authUser.id;
        const isAdmin = ADMIN_ROLES.includes(authUser.role);
        if (!isSelf && !isAdmin)
            throw new ForbiddenException(
                'Usuário não possui permissão para executar esta ação',
            );
        return this.usersService.remove(id);
    }
}

@ApiTags('User Unprotected Routes')
@Controller('/user')
export class UserControllerUnprotected {
    constructor(private readonly usersService: UserService) {}

    @Post(`/${Methods.CREATE}`)
    @HttpCode(201)
    @ApiOperation({
        summary: 'Criar novo usuário',
        description:
            'Cria um novo usuário no sistema. Esta é uma rota pública para registro de novos usuários.',
    })
    @ApiBody({
        type: CreateUserDto,
        description: 'Dados do usuário a ser criado',
        examples: {
            example1: {
                summary: 'Exemplo de criação de usuário',
                value: {
                    name: 'João Silva',
                    email: 'joao.silva@exemplo.com',
                    password: 'MinhaSenh@123',
                },
            },
        },
    })
    @ApiResponse({
        status: 201,
        description: 'Usuário criado com sucesso',
        schema: {
            type: 'object',
            properties: {
                id: { type: 'string', example: 'uuid-do-usuario' },
                name: { type: 'string', example: 'João Silva' },
                email: { type: 'string', example: 'joao.silva@exemplo.com' },
                created_at: { type: 'string', format: 'date-time' },
                updated_at: { type: 'string', format: 'date-time' },
            },
        },
    })
    @ApiResponse({
        status: 400,
        description: 'Dados de entrada inválidos',
        schema: {
            type: 'object',
            properties: {
                message: {
                    type: 'array',
                    items: { type: 'string' },
                    example: [
                        'email must be an email',
                        'password must match the required pattern',
                    ],
                },
                error: { type: 'string', example: 'Bad Request' },
            },
        },
    })
    @ApiResponse({
        status: 409,
        description: 'Email já está em uso por outro usuário',
    })
    create(@Body() createUserDto: CreateUserDto) {
        return this.usersService.create(createUserDto);
    }
}
