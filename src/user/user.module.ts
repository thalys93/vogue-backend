import { Module } from '@nestjs/common';
import {
    UserControllerUnprotected,
    UserControllerProtected,
} from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Role } from 'src/roles/entities/role.entity';
import { RolesModule } from 'src/roles/roles.module';
import { UserService } from './user.service';
import { MailModule } from 'src/mail/mail.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([User, Role]),
        RolesModule,
        MailModule,
    ],
    controllers: [UserControllerUnprotected, UserControllerProtected],
    providers: [UserService],
    exports: [UserService, TypeOrmModule.forFeature([User])],
})
export class UserModule {}
