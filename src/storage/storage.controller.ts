import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { StorageService } from './storage.service';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from 'src/security/roles.guard';
import { RolesDecorator } from 'src/security/roles.decorator';
import { USER_ROLES } from 'src/enums/RoleGroups';

@ApiTags('Storage Routes')
@ApiBearerAuth()
@Controller('storage')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class StorageController {
    constructor(private readonly storageService: StorageService) {}

    @RolesDecorator(...USER_ROLES)
    @Get('cloudinary-signature')
    @ApiOperation({
        summary: 'Gerar assinatura do Cloudinary',
        description:
            'Gera uma assinatura segura para upload de arquivos no Cloudinary.',
    })
    @ApiQuery({
        name: 'id',
        description: 'Identificador único usado como public_id no Cloudinary',
        type: String,
        example: 'user_avatar_123',
    })
    @ApiQuery({
        name: 'uploadPreset',
        description: 'Upload preset configurado no Cloudinary',
        type: String,
        example: 'default_preset',
    })
    @ApiQuery({
        name: 'displayName',
        description: 'Nome de exibição personalizado para o arquivo',
        type: String,
        required: false,
        example: 'Avatar do João Silva',
    })
    async getCloudinarySignature(
        @Query('id') id: string,
        @Query('uploadPreset') uploadPreset: string,
        @Query('displayName') displayName?: string,
    ) {
        return this.storageService.generateCloudinarySignature(
            id,
            uploadPreset,
            displayName,
        );
    }
}
