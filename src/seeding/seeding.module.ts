import { Module } from '@nestjs/common';
import { SeedingService } from './seeding.service';
import { SeedingControllerProtected } from './seeding.controller';

@Module({
    controllers: [SeedingControllerProtected],
    providers: [SeedingService],
})
export class SeedingModule {}
